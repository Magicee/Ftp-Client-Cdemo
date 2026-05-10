import { create } from 'zustand'

export type TransferDirection = 'upload' | 'download'
export type TransferStatus = 'idle' | 'connecting' | 'transferring' | 'complete' | 'error' | 'cancelled'

interface LogEntry {
  timestamp: number
  level: 'info' | 'warn' | 'error'
  message: string
}

interface TransferStore {
  status: TransferStatus
  direction: TransferDirection | null
  filename: string
  remoteHost: string
  remotePort: number
  bytesTransferred: number
  totalBytes: number
  currentBlock: number
  totalBlocks: number
  startTime: number | null
  logs: LogEntry[]
  error: { code: number; message: string } | null

  startTransfer: (direction: TransferDirection, filename: string, host: string, port: number) => void
  updateProgress: (bytesTransferred: number, totalBytes: number, currentBlock: number, totalBlocks: number) => void
  addLog: (entry: LogEntry) => void
  complete: () => void
  fail: (code: number, message: string) => void
  cancel: () => void
  reset: () => void
}

const MAX_LOG_ENTRIES = 1000

export const useTransferStore = create<TransferStore>((set) => ({
  status: 'idle',
  direction: null,
  filename: '',
  remoteHost: '',
  remotePort: 69,
  bytesTransferred: 0,
  totalBytes: 0,
  currentBlock: 0,
  totalBlocks: 0,
  startTime: null,
  logs: [],
  error: null,

  startTransfer: (direction, filename, host, port) => {
    set({
      status: 'connecting',
      direction,
      filename,
      remoteHost: host,
      remotePort: port,
      bytesTransferred: 0,
      totalBytes: 0,
      currentBlock: 0,
      totalBlocks: 0,
      startTime: Date.now(),
      logs: [],
      error: null
    })
  },

  updateProgress: (bytesTransferred, totalBytes, currentBlock, totalBlocks) => {
    set((state) => ({
      status: 'transferring',
      bytesTransferred,
      totalBytes: totalBytes || state.totalBytes,
      currentBlock,
      totalBlocks: totalBlocks || state.totalBlocks
    }))
  },

  addLog: (entry) => {
    set((state) => ({
      logs: [...state.logs.slice(-MAX_LOG_ENTRIES + 1), entry]
    }))
  },

  complete: () => {
    set({ status: 'complete' })
  },

  fail: (code, message) => {
    set({ status: 'error', error: { code, message } })
  },

  cancel: () => {
    set({ status: 'cancelled' })
  },

  reset: () => {
    set({
      status: 'idle',
      direction: null,
      filename: '',
      remoteHost: '',
      remotePort: 69,
      bytesTransferred: 0,
      totalBytes: 0,
      currentBlock: 0,
      totalBlocks: 0,
      startTime: null,
      logs: [],
      error: null
    })
  }
}))
