import { Minus, Square, X } from 'lucide-react'

export default function TitleBar(): JSX.Element {
  return (
    <header className="titlebar-drag flex items-center justify-between h-10 bg-surface-950 border-b border-surface-800 select-none">
      <div className="flex items-center gap-2 pl-3">
        <div className="w-3 h-3 rounded-full bg-accent-500" />
        <span className="text-sm font-medium text-surface-300">TFTP 固件传输客户端</span>
      </div>
      <div className="flex titlebar-no-drag">
        <button
          onClick={() => window.electronAPI.minimizeWindow()}
          className="h-10 w-10 flex items-center justify-center hover:bg-surface-700 text-surface-400 hover:text-surface-100 transition-colors"
          aria-label="最小化"
        >
          <Minus size={16} />
        </button>
        <button
          onClick={() => window.electronAPI.maximizeWindow()}
          className="h-10 w-10 flex items-center justify-center hover:bg-surface-700 text-surface-400 hover:text-surface-100 transition-colors"
          aria-label="最大化"
        >
          <Square size={14} />
        </button>
        <button
          onClick={() => window.electronAPI.closeWindow()}
          className="h-10 w-10 flex items-center justify-center hover:bg-red-600 text-surface-400 hover:text-white transition-colors"
          aria-label="关闭"
        >
          <X size={16} />
        </button>
      </div>
    </header>
  )
}
