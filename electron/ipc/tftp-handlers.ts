import { ipcMain, BrowserWindow } from 'electron'
import { IPC } from './channels'
import { TftpClient } from '../tftp/client'
import type { TransferConfig, TransferProgress } from '../tftp/types'

let activeClient: TftpClient | null = null

export function registerTftpHandlers(getWindow: () => BrowserWindow | null): void {
  ipcMain.handle(IPC.TFTP_UPLOAD, async (_event, config: TransferConfig, filePath: string) => {
    const win = getWindow()
    if (!win) throw new Error('No window')

    if (activeClient) {
      throw new Error('已有传输正在进行中')
    }

    activeClient = new TftpClient(config)

    activeClient.on('progress', (progress: TransferProgress) => {
      win.webContents.send(IPC.TFTP_PROGRESS, progress)
    })

    activeClient.on('log', (level: string, message: string) => {
      win.webContents.send(IPC.TFTP_LOG, { timestamp: Date.now(), level, message })
    })

    activeClient.on('complete', () => {
      win.webContents.send(IPC.TFTP_COMPLETE)
      activeClient = null
    })

    activeClient.on('error', (code: number, message: string) => {
      win.webContents.send(IPC.TFTP_ERROR, { code, message })
      activeClient = null
    })

    try {
      await activeClient.upload(filePath)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)
      win.webContents.send(IPC.TFTP_ERROR, { code: 0, message: msg })
      activeClient = null
    }
  })

  ipcMain.handle(IPC.TFTP_DOWNLOAD, async (_event, config: TransferConfig, remoteFile: string, savePath: string) => {
    const win = getWindow()
    if (!win) throw new Error('No window')

    if (activeClient) {
      throw new Error('已有传输正在进行中')
    }

    activeClient = new TftpClient(config)

    activeClient.on('progress', (progress: TransferProgress) => {
      win.webContents.send(IPC.TFTP_PROGRESS, progress)
    })

    activeClient.on('log', (level: string, message: string) => {
      win.webContents.send(IPC.TFTP_LOG, { timestamp: Date.now(), level, message })
    })

    activeClient.on('complete', () => {
      win.webContents.send(IPC.TFTP_COMPLETE)
      activeClient = null
    })

    activeClient.on('error', (code: number, message: string) => {
      win.webContents.send(IPC.TFTP_ERROR, { code, message })
      activeClient = null
    })

    try {
      await activeClient.download(remoteFile, savePath)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)
      win.webContents.send(IPC.TFTP_ERROR, { code: 0, message: msg })
      activeClient = null
    }
  })

  ipcMain.handle(IPC.TFTP_CANCEL, async () => {
    if (activeClient) {
      activeClient.cancel()
      activeClient = null
    }
  })
}
