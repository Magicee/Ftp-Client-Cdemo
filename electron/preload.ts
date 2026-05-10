import { contextBridge, ipcRenderer } from 'electron'
import { IPC } from './ipc/channels'
import type { ConnectionProfile } from './store/profile-store'
import type { TransferConfig, TransferProgress } from './tftp/types'

type LogCallback = (entry: { timestamp: number; level: string; message: string }) => void
type ProgressCallback = (progress: TransferProgress) => void
type CompleteCallback = () => void
type ErrorCallback = (error: { code: number; message: string }) => void

contextBridge.exposeInMainWorld('electronAPI', {
  // TFTP
  startUpload: (config: TransferConfig, filePath: string) =>
    ipcRenderer.invoke(IPC.TFTP_UPLOAD, config, filePath),
  startDownload: (config: TransferConfig, remoteFile: string, savePath: string) =>
    ipcRenderer.invoke(IPC.TFTP_DOWNLOAD, config, remoteFile, savePath),
  cancelTransfer: () => ipcRenderer.invoke(IPC.TFTP_CANCEL),

  // TFTP event listeners
  onProgress: (cb: ProgressCallback) => {
    const handler = (_event: Electron.IpcRendererEvent, progress: TransferProgress): void => cb(progress)
    ipcRenderer.on(IPC.TFTP_PROGRESS, handler)
    return () => ipcRenderer.removeListener(IPC.TFTP_PROGRESS, handler)
  },
  onComplete: (cb: CompleteCallback) => {
    const handler = (): void => cb()
    ipcRenderer.on(IPC.TFTP_COMPLETE, handler)
    return () => ipcRenderer.removeListener(IPC.TFTP_COMPLETE, handler)
  },
  onError: (cb: ErrorCallback) => {
    const handler = (_event: Electron.IpcRendererEvent, error: { code: number; message: string }): void => cb(error)
    ipcRenderer.on(IPC.TFTP_ERROR, handler)
    return () => ipcRenderer.removeListener(IPC.TFTP_ERROR, handler)
  },
  onLog: (cb: LogCallback) => {
    const handler = (_event: Electron.IpcRendererEvent, entry: { timestamp: number; level: string; message: string }): void => cb(entry)
    ipcRenderer.on(IPC.TFTP_LOG, handler)
    return () => ipcRenderer.removeListener(IPC.TFTP_LOG, handler)
  },

  // Profiles
  listProfiles: (): Promise<ConnectionProfile[]> => ipcRenderer.invoke(IPC.PROFILE_LIST),
  getProfile: (id: string): Promise<ConnectionProfile | null> => ipcRenderer.invoke(IPC.PROFILE_GET, id),
  createProfile: (data: Omit<ConnectionProfile, 'id' | 'createdAt' | 'updatedAt'>): Promise<ConnectionProfile> =>
    ipcRenderer.invoke(IPC.PROFILE_CREATE, data),
  updateProfile: (id: string, data: Partial<Omit<ConnectionProfile, 'id' | 'createdAt'>>): Promise<ConnectionProfile | null> =>
    ipcRenderer.invoke(IPC.PROFILE_UPDATE, id, data),
  deleteProfile: (id: string): Promise<boolean> => ipcRenderer.invoke(IPC.PROFILE_DELETE, id),

  // Dialogs
  openFileDialog: (): Promise<string | null> => ipcRenderer.invoke(IPC.DIALOG_OPEN_FILE),
  saveFileDialog: (defaultName?: string): Promise<string | null> => ipcRenderer.invoke(IPC.DIALOG_SAVE_FILE, defaultName),
  fileStat: (filePath: string): Promise<{ size: number; isFile: boolean } | null> => ipcRenderer.invoke(IPC.DIALOG_FILE_STAT, filePath),

  // Window
  minimizeWindow: () => ipcRenderer.send(IPC.WINDOW_MINIMIZE),
  maximizeWindow: () => ipcRenderer.send(IPC.WINDOW_MAXIMIZE),
  closeWindow: () => ipcRenderer.send(IPC.WINDOW_CLOSE)
})
