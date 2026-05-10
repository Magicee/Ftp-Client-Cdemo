import { useState } from 'react'
import { X } from 'lucide-react'
import type { ConnectionProfile } from '../../../electron/store/profile-store'

interface ProfileEditDialogProps {
  profile?: ConnectionProfile
  onClose: () => void
  onSave: (data: Omit<ConnectionProfile, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>
}

export default function ProfileEditDialog({ profile, onClose, onSave }: ProfileEditDialogProps): JSX.Element {
  const [name, setName] = useState(profile?.name || '')
  const [host, setHost] = useState(profile?.host || '')
  const [port, setPort] = useState(profile?.port ?? 69)
  const [blockSize, setBlockSize] = useState(profile?.blockSize ?? 512)
  const [timeoutMs, setTimeoutMs] = useState(profile?.timeoutMs ?? 3000)
  const [maxRetries, setMaxRetries] = useState(profile?.maxRetries ?? 5)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    setError(null)

    if (!name.trim()) {
      setError('请输入设备名称')
      return
    }
    if (!host.trim()) {
      setError('请输入 IP 地址')
      return
    }
    if (port < 1 || port > 65535) {
      setError('端口号范围: 1-65535')
      return
    }

    setSaving(true)
    try {
      await onSave({
        name: name.trim(),
        host: host.trim(),
        port,
        blockSize,
        timeoutMs,
        maxRetries,
        defaultLocalDir: ''
      })
      onClose()
    } catch (err) {
      setError(String(err))
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[100]">
      <div className="bg-surface-900 border border-surface-700 rounded-xl w-96 shadow-2xl">
        <div className="flex items-center justify-between px-4 py-3 border-b border-surface-800">
          <h3 className="text-sm font-semibold">
            {profile ? '编辑设备' : '添加设备'}
          </h3>
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-surface-800 text-surface-400 hover:text-surface-200"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3">
          <div>
            <label className="block text-xs text-surface-400 mb-1">设备名称</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="例如: 生产环境交换机"
              className="w-full px-2.5 py-1.5 rounded bg-surface-800 border border-surface-700 text-sm placeholder:text-surface-600 focus:outline-none focus:border-accent-500"
              autoFocus
            />
          </div>

          <div className="flex gap-3">
            <div className="flex-1">
              <label className="block text-xs text-surface-400 mb-1">IP 地址</label>
              <input
                type="text"
                value={host}
                onChange={(e) => setHost(e.target.value)}
                placeholder="192.168.1.100"
                className="w-full px-2.5 py-1.5 rounded bg-surface-800 border border-surface-700 text-sm placeholder:text-surface-600 focus:outline-none focus:border-accent-500"
              />
            </div>
            <div className="w-20">
              <label className="block text-xs text-surface-400 mb-1">端口</label>
              <input
                type="number"
                value={port}
                onChange={(e) => setPort(Number(e.target.value))}
                min={1}
                max={65535}
                className="w-full px-2.5 py-1.5 rounded bg-surface-800 border border-surface-700 text-sm focus:outline-none focus:border-accent-500"
              />
            </div>
          </div>

          <div className="flex gap-3">
            <div className="flex-1">
              <label className="block text-xs text-surface-400 mb-1">块大小</label>
              <select
                value={blockSize}
                onChange={(e) => setBlockSize(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 rounded bg-surface-800 border border-surface-700 text-sm focus:outline-none focus:border-accent-500"
              >
                <option value={512}>512</option>
                <option value={1024}>1024</option>
                <option value={1468}>1468</option>
                <option value={4096}>4096</option>
                <option value={8192}>8192</option>
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-xs text-surface-400 mb-1">超时 (ms)</label>
              <input
                type="number"
                value={timeoutMs}
                onChange={(e) => setTimeoutMs(Number(e.target.value))}
                min={500}
                max={60000}
                step={500}
                className="w-full px-2.5 py-1.5 rounded bg-surface-800 border border-surface-700 text-sm focus:outline-none focus:border-accent-500"
              />
            </div>
            <div className="flex-1">
              <label className="block text-xs text-surface-400 mb-1">最大重试</label>
              <input
                type="number"
                value={maxRetries}
                onChange={(e) => setMaxRetries(Number(e.target.value))}
                min={1}
                max={20}
                className="w-full px-2.5 py-1.5 rounded bg-surface-800 border border-surface-700 text-sm focus:outline-none focus:border-accent-500"
              />
            </div>
          </div>

          {error && (
            <div className="p-2 rounded bg-red-500/10 border border-red-500/30 text-red-400 text-xs">
              {error}
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2 rounded-lg bg-surface-800 hover:bg-surface-700 text-surface-300 text-sm font-medium transition-colors"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-2 rounded-lg bg-accent-500 hover:bg-accent-600 disabled:bg-surface-700 disabled:text-surface-500 text-white text-sm font-medium transition-colors"
            >
              {saving ? '保存中...' : profile ? '保存' : '添加'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
