import { Opcode, ErrorCode } from './constants'
import type {
  TftpPacket,
  TftpRrqPacket,
  TftpWrqPacket,
  TftpDataPacket,
  TftpAckPacket,
  TftpErrorPacket,
  TftpOackPacket
} from './types'

export function encodeRRQ(
  filename: string,
  mode: string,
  options?: Record<string, string>
): Buffer {
  const parts: Buffer[] = []
  parts.push(Buffer.from([0, Opcode.RRQ]))
  parts.push(Buffer.from(filename, 'ascii'))
  parts.push(Buffer.from([0]))
  parts.push(Buffer.from(mode, 'ascii'))
  parts.push(Buffer.from([0]))
  if (options) {
    for (const [key, value] of Object.entries(options)) {
      parts.push(Buffer.from(key, 'ascii'))
      parts.push(Buffer.from([0]))
      parts.push(Buffer.from(value, 'ascii'))
      parts.push(Buffer.from([0]))
    }
  }
  return Buffer.concat(parts)
}

export function encodeWRQ(
  filename: string,
  mode: string,
  options?: Record<string, string>
): Buffer {
  const parts: Buffer[] = []
  parts.push(Buffer.from([0, Opcode.WRQ]))
  parts.push(Buffer.from(filename, 'ascii'))
  parts.push(Buffer.from([0]))
  parts.push(Buffer.from(mode, 'ascii'))
  parts.push(Buffer.from([0]))
  if (options) {
    for (const [key, value] of Object.entries(options)) {
      parts.push(Buffer.from(key, 'ascii'))
      parts.push(Buffer.from([0]))
      parts.push(Buffer.from(value, 'ascii'))
      parts.push(Buffer.from([0]))
    }
  }
  return Buffer.concat(parts)
}

export function encodeDATA(blockNumber: number, data: Buffer): Buffer {
  const header = Buffer.alloc(4)
  header.writeUInt16BE(Opcode.DATA, 0)
  header.writeUInt16BE(blockNumber & 0xffff, 2)
  return Buffer.concat([header, data])
}

export function encodeACK(blockNumber: number): Buffer {
  const buf = Buffer.alloc(4)
  buf.writeUInt16BE(Opcode.ACK, 0)
  buf.writeUInt16BE(blockNumber & 0xffff, 2)
  return buf
}

export function encodeERROR(errorCode: ErrorCode, errorMessage: string): Buffer {
  const parts: Buffer[] = []
  const header = Buffer.alloc(4)
  header.writeUInt16BE(Opcode.ERROR, 0)
  header.writeUInt16BE(errorCode, 2)
  parts.push(header)
  parts.push(Buffer.from(errorMessage, 'ascii'))
  parts.push(Buffer.from([0]))
  return Buffer.concat(parts)
}

export function parseOack(buf: Buffer): Record<string, string> {
  const options: Record<string, string> = {}
  let pos = 2
  while (pos < buf.length) {
    let end = buf.indexOf(0, pos)
    if (end === -1) break
    const key = buf.toString('ascii', pos, end)
    pos = end + 1
    end = buf.indexOf(0, pos)
    if (end === -1) break
    const value = buf.toString('ascii', pos, end)
    pos = end + 1
    if (key && value) {
      options[key] = value
    }
  }
  return options
}

export function decodePacket(buf: Buffer): TftpPacket {
  if (buf.length < 2) {
    return {
      opcode: Opcode.ERROR,
      errorCode: ErrorCode.UNDEFINED,
      errorMessage: 'Packet too short'
    } as TftpErrorPacket
  }

  const opcode = buf.readUInt16BE(0) as Opcode

  switch (opcode) {
    case Opcode.RRQ: {
      const parts = parseRequestPacket(buf)
      return {
        opcode: Opcode.RRQ,
        filename: parts.filename,
        mode: parts.mode,
        options: parts.options
      } as TftpRrqPacket
    }
    case Opcode.WRQ: {
      const parts = parseRequestPacket(buf)
      return {
        opcode: Opcode.WRQ,
        filename: parts.filename,
        mode: parts.mode,
        options: parts.options
      } as TftpWrqPacket
    }
    case Opcode.DATA: {
      if (buf.length < 4) {
        return {
          opcode: Opcode.ERROR,
          errorCode: ErrorCode.UNDEFINED,
          errorMessage: 'DATA packet too short'
        } as TftpErrorPacket
      }
      const blockNumber = buf.readUInt16BE(2)
      const data = buf.subarray(4)
      return { opcode: Opcode.DATA, blockNumber, data } as TftpDataPacket
    }
    case Opcode.ACK: {
      if (buf.length < 4) {
        return {
          opcode: Opcode.ERROR,
          errorCode: ErrorCode.UNDEFINED,
          errorMessage: 'ACK packet too short'
        } as TftpErrorPacket
      }
      const blockNumber = buf.readUInt16BE(2)
      return { opcode: Opcode.ACK, blockNumber } as TftpAckPacket
    }
    case Opcode.ERROR: {
      if (buf.length < 4) {
        return {
          opcode: Opcode.ERROR,
          errorCode: ErrorCode.UNDEFINED,
          errorMessage: 'ERROR packet too short'
        } as TftpErrorPacket
      }
      const errorCode = buf.readUInt16BE(2) as ErrorCode
      let end = buf.indexOf(0, 4)
      if (end === -1) end = buf.length
      const errorMessage = buf.toString('ascii', 4, end)
      return { opcode: Opcode.ERROR, errorCode, errorMessage } as TftpErrorPacket
    }
    case Opcode.OACK: {
      const options = parseOack(buf)
      return { opcode: Opcode.OACK, options } as TftpOackPacket
    }
    default:
      return {
        opcode: Opcode.ERROR,
        errorCode: ErrorCode.ILLEGAL_OPERATION,
        errorMessage: `Unknown opcode: ${opcode}`
      } as TftpErrorPacket
  }
}

function parseRequestPacket(buf: Buffer): {
  filename: string
  mode: string
  options: Record<string, string>
} {
  let pos = 2
  const filenameEnd = buf.indexOf(0, pos)
  if (filenameEnd === -1) return { filename: '', mode: '', options: {} }
  const filename = buf.toString('ascii', pos, filenameEnd)
  pos = filenameEnd + 1

  const modeEnd = buf.indexOf(0, pos)
  if (modeEnd === -1) return { filename, mode: '', options: {} }
  const mode = buf.toString('ascii', pos, modeEnd)
  pos = modeEnd + 1

  const options: Record<string, string> = {}
  while (pos < buf.length) {
    const keyEnd = buf.indexOf(0, pos)
    if (keyEnd === -1) break
    const key = buf.toString('ascii', pos, keyEnd)
    pos = keyEnd + 1

    const valEnd = buf.indexOf(0, pos)
    if (valEnd === -1) break
    const value = buf.toString('ascii', pos, valEnd)
    pos = valEnd + 1

    if (key && value) {
      options[key] = value
    }
  }
  return { filename, mode, options }
}
