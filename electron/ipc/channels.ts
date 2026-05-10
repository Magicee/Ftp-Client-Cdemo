export const IPC = {
  // TFTP Transfer
  TFTP_UPLOAD: 'tftp:upload',
  TFTP_DOWNLOAD: 'tftp:download',
  TFTP_CANCEL: 'tftp:cancel',

  // TFTP Events (main -> renderer)
  TFTP_PROGRESS: 'tftp:progress',
  TFTP_COMPLETE: 'tftp:complete',
  TFTP_ERROR: 'tftp:error',
  TFTP_LOG: 'tftp:log',

  // Profile CRUD
  PROFILE_LIST: 'profile:list',
  PROFILE_GET: 'profile:get',
  PROFILE_CREATE: 'profile:create',
  PROFILE_UPDATE: 'profile:update',
  PROFILE_DELETE: 'profile:delete',

  // File Dialogs
  DIALOG_OPEN_FILE: 'dialog:openFile',
  DIALOG_SAVE_FILE: 'dialog:saveFile',
  DIALOG_FILE_STAT: 'dialog:fileStat',

  // Window
  WINDOW_MINIMIZE: 'window:minimize',
  WINDOW_MAXIMIZE: 'window:maximize',
  WINDOW_CLOSE: 'window:close'
} as const
