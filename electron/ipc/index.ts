import { BrowserWindow } from 'electron'
import { registerTftpHandlers } from './tftp-handlers'
import { registerProfileHandlers } from './profile-handlers'

export function registerAllHandlers(getWindow: () => BrowserWindow | null): void {
  registerTftpHandlers(getWindow)
  registerProfileHandlers()
}
