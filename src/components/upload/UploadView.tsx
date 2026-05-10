import { useState } from 'react'
import { Upload, File, HardDrive } from 'lucide-react'
import { useProfileStore } from '../../store/profile-store'
import { useTransfer } from '../../hooks/useTransfer'

export default function UploadView(): JSX.Element {
  const getActiveProfile = useProfileStore((s) => s.getActiveProfile)
  const { startUpload, status } = useTransfer()
  const [filePath, setFilePath] = useState<string | null>(null)
  const [fileSize, setFileSize] = useState<number>(0)
  const [blockSize, setBlockSize] = useState(512)
  const [timeout, setTimeout] = useState(3)
  const [maxRetries, setMaxRetries] = useState(5)
  const [error, setError] = useState<string | null>(null)

  const activeProfile = getActiveProfile()

  const handleSelectFile = async (): Promise<void> => {
    const path = await window.electronAPI.openFileDialog()
    if (path) {
      setFilePath(path)
      setError(null)
      const stat = await window.electronAPI.fileStat(path)
      if (stat && stat.isFile) {
        setFileSize(stat.size)
      }
    }
  }

  const handleStart = async (): Promise<void> => {
    setError(null)

    if (!filePath) {
      setError('请选择固件文件')
      return
    }
    if (!activeProfile) {
      setError('请在侧边栏选择目标设备')
      return
    }

    await startUpload(filePath, {
      host: activeProfile.host,
      port: activeProfile.port,
      blockSize,
      timeoutMs: timeout * 1000,
      maxRetries
    })
  }

  const isIdle = status === 'idle'
  const filename = filePath ? filePath.split(/[/\\]/).pop() : null

  return (
    <div className="p-6 max-w-lg mx-auto">
      <h2 className="text-lg font-semibold mb-6 flex items-center gap-2">
        <Upload size={20} className="text-accent-400" />
        上传固件
      </h2>

      {/* Target device */}
      <div className="mb-5 p-3 rounded-lg bg-surface-800/50 border border-surface-700">
        <div className="flex items-center gap-2 text-sm text-surface-400 mb-1">
          <HardDrive size={14} />
          目标设备
        </div>
        {activeProfile ? (
          <div className="text-surface-200 text-sm">
            <span className="font-medium">{activeProfile.name}</span>
            <span className="text-surface-500 ml-2">{activeProfile.host}:{activeProfile.port}</span>
          </div>
        ) : (
          <div className="text-yellow-400 text-sm">请在侧边栏选择目标设备</div>
        )}
      </div>

      {/* File selection */}
      <div className="mb-5">
        <label className="block text-sm text-surface-400 mb-1.5">固件文件</label>
        <button
          onClick={handleSelectFile}
          disabled={!isIdle}
          className="w-full flex items-center gap-3 p-4 rounded-lg border-2 border-dashed border-surface-600 hover:border-accent-400/50 hover:bg-surface-800/50 transition-colors disabled:opacity-50"
        >
          {filePath ? (
            <>
              <File size={20} className="text-accent-400 shrink-0" />
              <div className="text-left min-w-0">
                <div className="text-sm text-surface-200 truncate">{filename}</div>
                <div className="text-xs text-surface-500">{formatBytes(fileSize)}</div>
              </div>
            </>
          ) : (
            <>
              <Upload size={20} className="text-surface-500 shrink-0" />
              <div className="text-left">
                <div className="text-sm text-surface-400">点击选择固件文件</div>
                <div className="text-xs text-surface-600">支持 .bin .hex .fw .img .elf</div>
              </div>
            </>
          )}
        </button>
      </div>

      {/* Options */}
      <div className="mb-6 space-y-3">
        <div className="flex gap-3">
          <div className="flex-1">
            <label className="block text-xs text-surface-400 mb-1">块大小 (bytes)</label>
            <select
              value={blockSize}
              onChange={(e) => setBlockSize(Number(e.target.value))}
              disabled={!isIdle}
              className="w-full px-2.5 py-1.5 rounded bg-surface-800 border border-surface-700 text-sm focus:outline-none focus:border-accent-500 disabled:opacity-50"
            >
              <option value={512}>512</option>
              <option value={1024}>1024</option>
              <option value={1468}>1468 (Ethernet)</option>
              <option value={4096}>4096</option>
              <option value={8192}>8192</option>
            </select>
          </div>
          <div className="flex-1">
            <label className="block text-xs text-surface-400 mb-1">超时 (秒)</label>
            <select
              value={timeout}
              onChange={(e) => setTimeout(Number(e.target.value))}
              disabled={!isIdle}
              className="w-full px-2.5 py-1.5 rounded bg-surface-800 border border-surface-700 text-sm focus:outline-none focus:border-accent-500 disabled:opacity-50"
            >
              <option value={1}>1</option>
              <option value={3}>3</option>
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={30}>30</option>
            </select>
          </div>
          <div className="flex-1">
            <label className="block text-xs text-surface-400 mb-1">最大重试</label>
            <select
              value={maxRetries}
              onChange={(e) => setMaxRetries(Number(e.target.value))}
              disabled={!isIdle}
              className="w-full px-2.5 py-1.5 rounded bg-surface-800 border border-surface-700 text-sm focus:outline-none focus:border-accent-500 disabled:opacity-50"
            >
              <option value={1}>1</option>
              <option value={3}>3</option>
              <option value={5}>5</option>
              <option value={10}>10</option>
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-2.5 rounded bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
          {error}
        </div>
      )}

      <button
        onClick={handleStart}
        disabled={!isIdle}
        className="w-full py-2.5 rounded-lg bg-accent-500 hover:bg-accent-600 disabled:bg-surface-700 disabled:text-surface-500 text-white font-medium transition-colors"
      >
        <span className="flex items-center justify-center gap-2">
          <Upload size={16} />
          开始上传
        </span>
      </button>
    </div>
  )
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}
