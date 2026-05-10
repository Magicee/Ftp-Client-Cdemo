export const DEFAULT_PORT = 69
export const DEFAULT_BLOCK_SIZE = 512
export const DEFAULT_TIMEOUT_MS = 3000
export const DEFAULT_MAX_RETRIES = 5
export const MAX_BLOCK_NUMBER = 65535

export enum Opcode {
  RRQ = 1,
  WRQ = 2,
  DATA = 3,
  ACK = 4,
  ERROR = 5,
  OACK = 6
}

export enum ErrorCode {
  UNDEFINED = 0,
  FILE_NOT_FOUND = 1,
  ACCESS_VIOLATION = 2,
  DISK_FULL = 3,
  ILLEGAL_OPERATION = 4,
  UNKNOWN_TID = 5,
  FILE_EXISTS = 6,
  NO_SUCH_USER = 7
}

export const ERROR_MESSAGES: Record<number, string> = {
  [ErrorCode.UNDEFINED]: 'Undefined error',
  [ErrorCode.FILE_NOT_FOUND]: 'File not found',
  [ErrorCode.ACCESS_VIOLATION]: 'Access violation',
  [ErrorCode.DISK_FULL]: 'Disk full or allocation exceeded',
  [ErrorCode.ILLEGAL_OPERATION]: 'Illegal TFTP operation',
  [ErrorCode.UNKNOWN_TID]: 'Unknown transfer ID',
  [ErrorCode.FILE_EXISTS]: 'File already exists',
  [ErrorCode.NO_SUCH_USER]: 'No such user'
}

export const MODE_OCTET = 'octet'

export const BACKOFF_MULTIPLIERS = [1, 1.5, 2, 3, 5]
