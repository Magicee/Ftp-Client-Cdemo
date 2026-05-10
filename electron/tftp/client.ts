import * as dgram from 'dgram'
import * as fs from 'fs'
import { EventEmitter } from 'events'
import { Opcode, ErrorCode, ERROR_MESSAGES, MODE_OCTET, BACKOFF_MULTIPLIERS } from './constants'
import {
  encodeRRQ,
  encodeWRQ,
  encodeDATA,
  encodeACK,
  encodeERROR,
  decodePacket,
  parseOack
} from './packets'
import type {
  TransferConfig,
  TransferProgress,
  TftpPacket,
  TftpDataPacket,
  TftpAckPacket,
  TftpErrorPacket,
  TftpOackPacket
} from './types'

export declare interface TftpClient {
  on(event: 'progress', listener: (progress: TransferProgress) => void): this
  on(event: 'log', listener: (level: 'info' | 'warn' | 'error', message: string) => void): this
  on(event: 'complete', listener: () => void): this
  on(event: 'error', listener: (code: number, message: string) => void): this
}

export class TftpClient extends EventEmitter {
  private socket: dgram.Socket | null = null
  private serverAddress: string
  private serverPort: number
  private config: TransferConfig
  private abortController: AbortController | null = null
  private remoteTid: { address: string; port: number } | null = null
  private retryTimer: ReturnType<typeof setTimeout> | null = null
  private retryCount = 0

  constructor(config: TransferConfig) {
    super()
    this.config = config
    this.serverAddress = config.host
    this.serverPort = config.port
  }

  cancel(): void {
    this.abortController?.abort()
    this.clearRetryTimer()
    if (this.socket) {
      try {
        this.socket.close()
      } catch {
        // ignore close errors
      }
      this.socket = null
    }
  }

  async upload(filePath: string): Promise<void> {
    this.abortController = new AbortController()
    const signal = this.abortController.signal

    const stat = fs.statSync(filePath)
    if (!stat.isFile()) {
      this.emit('error', ErrorCode.ACCESS_VIOLATION, 'Path is not a file')
      return
    }

    const totalBytes = stat.size
    const filename = filePath.split(/[/\\]/).pop() || 'firmware.bin'
    const options: Record<string, string> = {
      blksize: String(this.config.blockSize),
      timeout: String(Math.round(this.config.timeoutMs / 1000)),
      tsize: String(totalBytes)
    }

    const fd = fs.openSync(filePath, 'r')
    let currentBlock = 0
    let bytesTransferred = 0
    const blockSize = this.config.blockSize
    const totalBlocks = Math.ceil(totalBytes / blockSize) || 1

    try {
      await this.createSocket()

      const wrq = encodeWRQ(filename, MODE_OCTET, options)
      this.emit('log', 'info', `发送 WRQ: ${filename} (${totalBytes} bytes, blksize=${blockSize})`)

      const ackOrOack = await this.sendAndWait(wrq, this.serverPort, signal)
      if (signal.aborted) {
        this.emit('log', 'warn', '传输已取消')
        return
      }

      if (!ackOrOack) {
        this.emit('error', ErrorCode.UNDEFINED, '未收到服务器响应')
        return
      }

      if (ackOrOack.opcode === Opcode.ERROR) {
        const err = ackOrOack as TftpErrorPacket
        this.emit('error', err.errorCode, err.errorMessage)
        return
      }

      if (ackOrOack.opcode === Opcode.OACK) {
        const oack = ackOrOack as TftpOackPacket
        this.negotiateOptions(oack.options)
        this.emit('log', 'info', `选项协商: blksize=${this.config.blockSize}`)
        currentBlock = 0
        const ack = encodeACK(0)
        await this.sendRaw(ack, signal)
      } else if (ackOrOack.opcode === Opcode.ACK) {
        const ack = ackOrOack as TftpAckPacket
        if (ack.blockNumber !== 0) {
          this.emit('error', ErrorCode.ILLEGAL_OPERATION, `期望 ACK(0)，收到 ACK(${ack.blockNumber})`)
          return
        }
        this.emit('log', 'info', '服务器不支持选项协商，使用默认值')
      }

      const effectiveBlockSize = this.config.blockSize
      currentBlock = 1

      while (true) {
        if (signal.aborted) {
          this.emit('log', 'warn', '传输已取消')
          return
        }

        const buf = Buffer.alloc(effectiveBlockSize)
        const bytesRead = fs.readSync(fd, buf, 0, effectiveBlockSize, null)
        const dataChunk = buf.subarray(0, bytesRead)

        const dataPkt = encodeDATA(currentBlock, dataChunk)
        this.emit('log', 'info', `发送 DATA(${currentBlock}) ${bytesRead} bytes`)

        const ack = await this.sendAndWait(dataPkt, 0, signal)
        if (signal.aborted) {
          this.emit('log', 'warn', '传输已取消')
          return
        }

        if (!ack) {
          this.emit('error', ErrorCode.UNDEFINED, `等待 ACK(${currentBlock}) 超时`)
          return
        }

        if (ack.opcode === Opcode.ERROR) {
          const err = ack as TftpErrorPacket
          this.emit('error', err.errorCode, err.errorMessage)
          return
        }

        if (ack.opcode !== Opcode.ACK) {
          this.emit('error', ErrorCode.ILLEGAL_OPERATION, '期望 ACK 包')
          return
        }

        const ackPkt = ack as TftpAckPacket
        if (ackPkt.blockNumber !== currentBlock) {
          this.emit('error', ErrorCode.ILLEGAL_OPERATION, `ACK 块号不匹配: 期望 ${currentBlock}, 收到 ${ackPkt.blockNumber}`)
          return
        }

        bytesTransferred += bytesRead
        this.emitProgress(bytesTransferred, totalBytes, currentBlock, totalBlocks)

        if (bytesRead < effectiveBlockSize) {
          this.emit('log', 'info', `上传完成: ${bytesTransferred} bytes`)
          this.emit('complete')
          return
        }

        currentBlock = (currentBlock + 1) & 0xffff
        if (currentBlock === 0) currentBlock = 1
      }
    } catch (err: unknown) {
      if (!signal.aborted) {
        const msg = err instanceof Error ? err.message : String(err)
        this.emit('error', ErrorCode.UNDEFINED, msg)
      }
    } finally {
      fs.closeSync(fd)
      this.closeSocket()
    }
  }

  async download(remoteFile: string, savePath: string): Promise<void> {
    this.abortController = new AbortController()
    const signal = this.abortController.signal

    const options: Record<string, string> = {
      blksize: String(this.config.blockSize),
      timeout: String(Math.round(this.config.timeoutMs / 1000))
    }

    const fd = fs.openSync(savePath, 'w')
    let expectedBlock = 1

    try {
      await this.createSocket()

      const rrq = encodeRRQ(remoteFile, MODE_OCTET, options)
      this.emit('log', 'info', `发送 RRQ: ${remoteFile} (blksize=${this.config.blockSize})`)

      let firstResponse: TftpPacket | null = null

      for (let attempt = 0; attempt <= this.config.maxRetries; attempt++) {
        this.emit('log', 'info', `发送 RRQ (尝试 ${attempt + 1})`)
        await this.sendRaw(rrq, signal)

        firstResponse = await this.waitForPacket(signal)
        if (firstResponse || signal.aborted) break
      }

      if (signal.aborted) {
        this.emit('log', 'warn', '传输已取消')
        return
      }

      if (!firstResponse) {
        this.emit('error', ErrorCode.UNDEFINED, '未收到服务器响应')
        return
      }

      if (firstResponse.opcode === Opcode.ERROR) {
        const err = firstResponse as TftpErrorPacket
        this.emit('error', err.errorCode, err.errorMessage)
        return
      }

      let bytesTransferred = 0
      let totalBytes = 0
      let totalBlocks = 0

      if (firstResponse.opcode === Opcode.OACK) {
        const oack = firstResponse as TftpOackPacket
        this.negotiateOptions(oack.options)
        this.emit('log', 'info', `选项协商: blksize=${this.config.blockSize}`)
        if (oack.options.tsize) {
          totalBytes = parseInt(oack.options.tsize, 10)
          totalBlocks = Math.ceil(totalBytes / this.config.blockSize) || 1
        }
        expectedBlock = 1
        const ack = encodeACK(0)
        await this.sendRaw(ack, signal)
      } else if (firstResponse.opcode === Opcode.DATA) {
        const data = firstResponse as TftpDataPacket
        if (data.blockNumber === 1) {
          this.emit('log', 'info', '服务器不支持选项协商，使用默认值')
          fs.writeSync(fd, data.data)
          bytesTransferred += data.data.length
          const ack = encodeACK(1)
          await this.sendRaw(ack, signal)
          expectedBlock = 2
          if (data.data.length < this.config.blockSize) {
            this.emit('log', 'info', `下载完成: ${bytesTransferred} bytes`)
            this.emitProgress(bytesTransferred, bytesTransferred, 1, 1)
            this.emit('complete')
            return
          }
        } else {
          this.emit('error', ErrorCode.ILLEGAL_OPERATION, `期望 DATA(1) 或 OACK，收到 DATA(${data.blockNumber})`)
          return
        }
      }

      this.emitProgress(bytesTransferred, totalBytes, expectedBlock - 1, totalBlocks)

      while (true) {
        if (signal.aborted) {
          this.emit('log', 'warn', '传输已取消')
          return
        }

        const pkt = await this.waitForPacket(signal)
        if (!pkt) {
          this.emit('error', ErrorCode.UNDEFINED, `等待 DATA(${expectedBlock}) 超时`)
          return
        }

        if (pkt.opcode === Opcode.ERROR) {
          const err = pkt as TftpErrorPacket
          this.emit('error', err.errorCode, err.errorMessage)
          return
        }

        if (pkt.opcode !== Opcode.DATA) {
          this.emit('error', ErrorCode.ILLEGAL_OPERATION, '期望 DATA 包')
          return
        }

        const dataPkt = pkt as TftpDataPacket

        if (dataPkt.blockNumber < expectedBlock) {
          this.emit('log', 'warn', `重复 DATA(${dataPkt.blockNumber})，重发 ACK(${dataPkt.blockNumber})`)
          const ack = encodeACK(dataPkt.blockNumber)
          await this.sendRaw(ack, signal)
          continue
        }

        if (dataPkt.blockNumber > expectedBlock) {
          this.emit('error', ErrorCode.ILLEGAL_OPERATION,
            `块号跳变: 期望 ${expectedBlock}, 收到 ${dataPkt.blockNumber}`)
          return
        }

        fs.writeSync(fd, dataPkt.data)
        bytesTransferred += dataPkt.data.length

        const ack = encodeACK(expectedBlock)
        await this.sendRaw(ack, signal)

        this.emitProgress(bytesTransferred, totalBytes, expectedBlock, totalBlocks)

        if (dataPkt.data.length < this.config.blockSize) {
          this.emit('log', 'info', `下载完成: ${bytesTransferred} bytes`)
          this.emit('complete')
          return
        }

        expectedBlock = (expectedBlock + 1) & 0xffff
        if (expectedBlock === 0) expectedBlock = 1
      }
    } catch (err: unknown) {
      if (!signal.aborted) {
        const msg = err instanceof Error ? err.message : String(err)
        this.emit('error', ErrorCode.UNDEFINED, msg)
      }
    } finally {
      fs.closeSync(fd)
      this.closeSocket()
    }
  }

  private async createSocket(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.socket = dgram.createSocket('udp4')
      this.socket.on('error', (err) => {
        this.emit('error', ErrorCode.UNDEFINED, `Socket 错误: ${err.message}`)
      })
      this.socket.bind(0, () => {
        resolve()
      })
    })
  }

  private closeSocket(): void {
    if (this.socket) {
      try {
        this.socket.close()
      } catch {
        // ignore
      }
      this.socket = null
    }
    this.remoteTid = null
  }

  private async sendRaw(data: Buffer, signal: AbortSignal): Promise<void> {
    if (!this.socket) return
    const targetPort = this.remoteTid ? this.remoteTid.port : this.serverPort
    const targetAddress = this.remoteTid ? this.remoteTid.address : this.serverAddress

    return new Promise((resolve) => {
      if (signal.aborted) {
        resolve()
        return
      }
      this.socket!.send(data, 0, data.length, targetPort, targetAddress, () => {
        resolve()
      })
    })
  }

  private async waitForPacket(signal: AbortSignal): Promise<TftpPacket | null> {
    if (!this.socket) return null

    const baseTimeout = this.config.timeoutMs

    for (let attempt = 0; attempt <= this.config.maxRetries; attempt++) {
      if (signal.aborted) return null

      const timeout = baseTimeout * BACKOFF_MULTIPLIERS[Math.min(attempt, BACKOFF_MULTIPLIERS.length - 1)]

      const result = await new Promise<TftpPacket | null>((resolve) => {
        const timeoutId = setTimeout(() => resolve(null), timeout)
        const onAbort = (): void => {
          clearTimeout(timeoutId)
          this.socket?.removeListener('message', onMessage)
          resolve(null)
        }
        signal.addEventListener('abort', onAbort, { once: true })

        const onMessage = (msg: Buffer, rinfo: dgram.RemoteInfo): void => {
          clearTimeout(timeoutId)
          signal.removeEventListener('abort', onAbort)
          if (!this.remoteTid) {
            this.remoteTid = { address: rinfo.address, port: rinfo.port }
          }
          const pkt = decodePacket(msg)
          resolve(pkt)
        }

        this.socket!.once('message', onMessage)
      })

      if (result) return result
      if (signal.aborted) return null
      this.emit('log', 'warn', `超时重试 ${attempt + 1}/${this.config.maxRetries + 1}`)
    }

    return null
  }

  private async sendAndWait(
    data: Buffer,
    sendPort: number,
    signal: AbortSignal
  ): Promise<TftpPacket | null> {
    if (!this.socket) return null

    for (let attempt = 0; attempt <= this.config.maxRetries; attempt++) {
      if (signal.aborted) return null

      await this.sendRaw(data, signal)
      if (signal.aborted) return null

      const baseTimeout = this.config.timeoutMs
      const timeout = baseTimeout * BACKOFF_MULTIPLIERS[Math.min(attempt, BACKOFF_MULTIPLIERS.length - 1)]

      const result = await new Promise<TftpPacket | null>((resolve) => {
        const timeoutId = setTimeout(() => resolve(null), timeout)
        const onAbort = (): void => {
          clearTimeout(timeoutId)
          this.socket?.removeListener('message', onMessage)
          resolve(null)
        }
        signal.addEventListener('abort', onAbort, { once: true })

        const onMessage = (msg: Buffer, rinfo: dgram.RemoteInfo): void => {
          clearTimeout(timeoutId)
          signal.removeEventListener('abort', onAbort)
          if (!this.remoteTid) {
            this.remoteTid = { address: rinfo.address, port: rinfo.port }
          }
          const pkt = decodePacket(msg)
          resolve(pkt)
        }

        this.socket!.once('message', onMessage)
      })

      if (result) return result
      if (signal.aborted) return null
      this.retryCount = attempt + 1
      this.emit('log', 'warn', `超时重试 ${attempt + 1}/${this.config.maxRetries + 1}`)
    }

    return null
  }

  private negotiateOptions(options: Record<string, string>): void {
    if (options.blksize) {
      const serverBlksize = parseInt(options.blksize, 10)
      if (serverBlksize > 0 && serverBlksize < this.config.blockSize) {
        this.config.blockSize = serverBlksize
      }
    }
    if (options.timeout) {
      const serverTimeout = parseInt(options.timeout, 10)
      if (serverTimeout > 0) {
        this.config.timeoutMs = serverTimeout * 1000
      }
    }
  }

  private emitProgress(
    bytesTransferred: number,
    totalBytes: number,
    currentBlock: number,
    totalBlocks: number
  ): void {
    this.emit('progress', {
      bytesTransferred,
      totalBytes,
      currentBlock,
      totalBlocks
    })
  }

  private clearRetryTimer(): void {
    if (this.retryTimer) {
      clearTimeout(this.retryTimer)
      this.retryTimer = null
    }
  }
}
