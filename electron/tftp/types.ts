import { Opcode, ErrorCode } from './constants'

export interface TftpRrqPacket {
  opcode: Opcode.RRQ
  filename: string
  mode: string
  options: Record<string, string>
}

export interface TftpWrqPacket {
  opcode: Opcode.WRQ
  filename: string
  mode: string
  options: Record<string, string>
}

export interface TftpDataPacket {
  opcode: Opcode.DATA
  blockNumber: number
  data: Buffer
}

export interface TftpAckPacket {
  opcode: Opcode.ACK
  blockNumber: number
}

export interface TftpErrorPacket {
  opcode: Opcode.ERROR
  errorCode: ErrorCode
  errorMessage: string
}

export interface TftpOackPacket {
  opcode: Opcode.OACK
  options: Record<string, string>
}

export type TftpPacket =
  | TftpRrqPacket
  | TftpWrqPacket
  | TftpDataPacket
  | TftpAckPacket
  | TftpErrorPacket
  | TftpOackPacket

export interface TransferConfig {
  host: string
  port: number
  blockSize: number
  timeoutMs: number
  maxRetries: number
}

export interface TransferProgress {
  bytesTransferred: number
  totalBytes: number
  currentBlock: number
  totalBlocks: number
}

export type TransferDirection = 'upload' | 'download'

export type TransferStatus = 'idle' | 'connecting' | 'transferring' | 'complete' | 'error' | 'cancelled'

export interface LogEntry {
  timestamp: number
  level: 'info' | 'warn' | 'error'
  message: string
}
