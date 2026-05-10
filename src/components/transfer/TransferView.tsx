import { ArrowLeft, XCircle, RotateCcw } from 'lucide-react'
import { useTransferStore } from '../../store/transfer-store'
import { useTransfer } from '../../hooks/useTransfer'

export default function TransferView(): JSX.Element {
  const store = useTransferStore()
  const { cancelTransfer, reset } = useTransfer()

  const progress = store.totalBytes > 0
    ? Math.round((store.bytesTransferred / store.totalBytes) * 100)
    : 0

  const elapsed = store.startTime ? Date.now() - store.startTime : 0
  const speed = elapsed > 0 ? Math.round((store.bytesTransferred / (elapsed / 1000)) * 100) / 100 : 0

  return (
    <div className="p-6 max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={reset}
          className="p-1.5 rounded hover:bg-surface-800 text-surface-400 hover:text-surface-200 transition-colors"
          aria-label="返回"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h2 className="text-lg font-semibold">
            {store.direction === 'upload' ? '固件上传' : '固件下载'}
          </h2>
          <p className="text-sm text-surface-400">
            {store.filename} &middot; {store.remoteHost}:{store.remotePort}
          </p>
        </div>
      </div>

      {/* Progress bar */}
      <div className="mb-6">
        <div className="flex justify-between text-sm mb-2">
          <span className="text-surface-400">
            {statusLabel(store.status)}
          </span>
          <span className="text-surface-300 font-mono">{progress}%</span>
        </div>
        <div className="w-full h-3 rounded-full bg-surface-800 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              store.status === 'complete'
                ? 'bg-green-500'
                : store.status === 'error'
                  ? 'bg-red-500'
                  : 'bg-accent-500'
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3 mb-6">
        <StatCard label="已传输" value={formatBytes(store.bytesTransferred)} />
        <StatCard label="总大小" value={store.totalBytes > 0 ? formatBytes(store.totalBytes) : '计算中...'} />
        <StatCard label="速度" value={speed > 0 ? formatBytes(speed) + '/s' : '...'} />
        <StatCard label="块" value={`${store.currentBlock}/${store.totalBlocks || '?'}`} />
      </div>

      {/* Action buttons */}
      <div className="flex gap-3 mb-6">
        {(store.status === 'connecting' || store.status === 'transferring') && (
          <button
            onClick={cancelTransfer}
            className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 transition-colors font-medium"
          >
            <XCircle size={16} />
            取消传输
          </button>
        )}
        {(store.status === 'complete' || store.status === 'error' || store.status === 'cancelled') && (
          <button
            onClick={reset}
            className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg bg-accent-500 hover:bg-accent-600 text-white font-medium transition-colors"
          >
            <RotateCcw size={16} />
            返回
          </button>
        )}
      </div>

      {/* Error message */}
      {store.error && (
        <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30">
          <div className="text-red-400 text-sm font-medium">传输错误</div>
          <div className="text-red-300/80 text-sm mt-0.5">{store.error.message}</div>
        </div>
      )}

      {/* Transfer log */}
      <div>
        <h3 className="text-sm font-medium text-surface-400 mb-2">传输日志</h3>
        <div className="h-48 overflow-y-auto rounded-lg bg-surface-950 border border-surface-800 p-3 font-mono text-xs leading-relaxed">
          {store.logs.length === 0 ? (
            <div className="text-surface-600 text-center py-8">等待传输开始...</div>
          ) : (
            store.logs.map((entry, i) => (
              <div key={i} className={`${
                entry.level === 'error' ? 'text-red-400' :
                entry.level === 'warn' ? 'text-yellow-400' : 'text-surface-400'
              }`}>
                <span className="text-surface-600 mr-2">
                  {new Date(entry.timestamp).toLocaleTimeString()}
                </span>
                {entry.message}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

function StatCard({ label, value }: { label: string; value: string }): JSX.Element {
  return (
    <div className="p-2.5 rounded-lg bg-surface-800/50 border border-surface-700">
      <div className="text-xs text-surface-500 mb-0.5">{label}</div>
      <div className="text-sm font-mono text-surface-200 truncate">{value}</div>
    </div>
  )
}

function statusLabel(status: string): string {
  switch (status) {
    case 'connecting': return '正在连接...'
    case 'transferring': return '传输中'
    case 'complete': return '传输完成'
    case 'error': return '传输失败'
    case 'cancelled': return '已取消'
    default: return '准备中...'
  }
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}
