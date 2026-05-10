import type { ConnectionProfile } from '../../electron/store/profile-store'
import type { TransferConfig, TransferProgress } from '../../electron/tftp/types'

interface ElectronAPI {
  startUpload: (config: TransferConfig, filePath: string) => Promise<void>
  startDownload: (config: TransferConfig, remoteFile: string, savePath: string) => Promise<void>
  cancelTransfer: () => Promise<void>

  onProgress: (cb: (progress: TransferProgress) => void) => () => void
  onComplete: (cb: () => void) => () => void
  onError: (cb: (error: { code: number; message: string }) => void) => () => void
  onLog: (cb: (entry: { timestamp: number; level: string; message: string }) => void) => () => void

  listProfiles: () => Promise<ConnectionProfile[]>
  getProfile: (id: string) => Promise<ConnectionProfile | null>
  createProfile: (data: Omit<ConnectionProfile, 'id' | 'createdAt' | 'updatedAt'>) => Promise<ConnectionProfile>
  updateProfile: (id: string, data: Partial<Omit<ConnectionProfile, 'id' | 'createdAt'>>) => Promise<ConnectionProfile | null>
  deleteProfile: (id: string) => Promise<boolean>

  openFileDialog: () => Promise<string | null>
  saveFileDialog: (defaultName?: string) => Promise<string | null>
  fileStat: (filePath: string) => Promise<{ size: number; isFile: boolean } | null>

  minimizeWindow: () => void
  maximizeWindow: () => void
  closeWindow: () => void
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}
