import { useEffect, useRef } from 'react'
import { useTransferStore } from '../store/transfer-store'
import type { TransferProgress } from '../../electron/tftp/types'

export function useTransfer() {
  const store = useTransferStore()
  const cleanupRef = useRef<(() => void)[]>([])

  useEffect(() => {
    const unsubProgress = window.electronAPI.onProgress((progress: TransferProgress) => {
      store.updateProgress(
        progress.bytesTransferred,
        progress.totalBytes,
        progress.currentBlock,
        progress.totalBlocks
      )
    })

    const unsubComplete = window.electronAPI.onComplete(() => {
      store.complete()
    })

    const unsubError = window.electronAPI.onError((error: { code: number; message: string }) => {
      store.fail(error.code, error.message)
    })

    const unsubLog = window.electronAPI.onLog((entry) => {
      store.addLog(entry)
    })

    cleanupRef.current = [unsubProgress, unsubComplete, unsubError, unsubLog]

    return () => {
      cleanupRef.current.forEach((fn) => fn())
    }
  }, [])

  const startUpload = async (filePath: string, config: {
    host: string
    port: number
    blockSize: number
    timeoutMs: number
    maxRetries: number
  }): Promise<void> => {
    const filename = filePath.split(/[/\\]/).pop() || 'unknown'
    store.startTransfer('upload', filename, config.host, config.port)

    try {
      await window.electronAPI.startUpload(config, filePath)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)
      store.fail(0, msg)
    }
  }

  const startDownload = async (remoteFile: string, savePath: string, config: {
    host: string
    port: number
    blockSize: number
    timeoutMs: number
    maxRetries: number
  }): Promise<void> => {
    store.startTransfer('download', remoteFile, config.host, config.port)

    try {
      await window.electronAPI.startDownload(config, remoteFile, savePath)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)
      store.fail(0, msg)
    }
  }

  const cancelTransfer = async (): Promise<void> => {
    await window.electronAPI.cancelTransfer()
    store.cancel()
  }

  return {
    ...store,
    startUpload,
    startDownload,
    cancelTransfer
  }
}
