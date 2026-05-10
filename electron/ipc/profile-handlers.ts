import { ipcMain, dialog } from 'electron'
import * as fs from 'fs'
import { IPC } from './channels'
import * as profileStore from '../store/profile-store'
import type { ConnectionProfile } from '../store/profile-store'

export function registerProfileHandlers(): void {
  ipcMain.handle(IPC.PROFILE_LIST, async () => {
    return profileStore.listProfiles()
  })

  ipcMain.handle(IPC.PROFILE_GET, async (_event, id: string) => {
    return profileStore.getProfile(id)
  })

  ipcMain.handle(IPC.PROFILE_CREATE, async (_event, data: Omit<ConnectionProfile, 'id' | 'createdAt' | 'updatedAt'>) => {
    return profileStore.createProfile(data)
  })

  ipcMain.handle(IPC.PROFILE_UPDATE, async (_event, id: string, data: Partial<Omit<ConnectionProfile, 'id' | 'createdAt'>>) => {
    return profileStore.updateProfile(id, data)
  })

  ipcMain.handle(IPC.PROFILE_DELETE, async (_event, id: string) => {
    return profileStore.deleteProfile(id)
  })

  ipcMain.handle(IPC.DIALOG_OPEN_FILE, async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters: [
        { name: '固件文件', extensions: ['bin', 'hex', 'fw', 'img', 'elf', '*'] }
      ]
    })
    if (result.canceled) return null
    return result.filePaths[0] || null
  })

  ipcMain.handle(IPC.DIALOG_SAVE_FILE, async (_event, defaultName?: string) => {
    const result = await dialog.showSaveDialog({
      defaultPath: defaultName,
      filters: [
        { name: '固件文件', extensions: ['bin', 'hex', 'fw', 'img', 'elf', '*'] }
      ]
    })
    if (result.canceled) return null
    return result.filePath || null
  })

  ipcMain.handle(IPC.DIALOG_FILE_STAT, async (_event, filePath: string) => {
    try {
      const stat = fs.statSync(filePath)
      return { size: stat.size, isFile: stat.isFile() }
    } catch {
      return null
    }
  })
}
