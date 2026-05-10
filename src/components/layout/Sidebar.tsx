import { Upload, Download, Plus, Trash2, Edit3, Check, ChevronDown } from 'lucide-react'
import { useState, useEffect, useRef } from 'react'
import { useProfileStore } from '../../store/profile-store'
import ProfileEditDialog from '../profiles/ProfileEditDialog'

interface SidebarProps {
  activeView: 'upload' | 'download'
  onViewChange: (view: 'upload' | 'download') => void
  disabled: boolean
}

export default function Sidebar({ activeView, onViewChange, disabled }: SidebarProps): JSX.Element {
  const { profiles, activeProfileId, selectProfile, deleteProfile, loadProfiles } = useProfileStore()
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [editingProfile, setEditingProfile] = useState<string | null>(null)
  const [showNewDialog, setShowNewDialog] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const activeProfile = profiles.find((p) => p.id === activeProfileId)

  useEffect(() => {
    loadProfiles()
  }, [])

  useEffect(() => {
    function handleClick(e: MouseEvent): void {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  return (
    <aside className="w-56 bg-surface-950 border-r border-surface-800 flex flex-col shrink-0">
      {/* Profile selector */}
      <div className="p-3 border-b border-surface-800">
        <label className="text-xs text-surface-400 mb-1.5 block">当前设备</label>
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            disabled={disabled}
            className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-surface-800 hover:bg-surface-700 text-sm transition-colors disabled:opacity-50"
          >
            <span className="truncate">
              {activeProfile ? activeProfile.name : '未选择设备'}
            </span>
            <ChevronDown size={14} className="shrink-0 text-surface-400" />
          </button>
          {dropdownOpen && (
            <div className="absolute top-full mt-1 left-0 right-0 bg-surface-800 border border-surface-700 rounded shadow-lg z-50 max-h-48 overflow-y-auto">
              {profiles.length === 0 ? (
                <div className="px-3 py-2 text-xs text-surface-500">暂无设备配置</div>
              ) : (
                profiles.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      selectProfile(p.id)
                      setDropdownOpen(false)
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 hover:bg-surface-700 text-sm text-left"
                  >
                    {p.id === activeProfileId && <Check size={12} className="text-accent-400" />}
                    <span className={p.id === activeProfileId ? 'text-accent-400' : ''}>
                      {p.name}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="p-2 flex flex-col gap-1">
        <button
          onClick={() => onViewChange('upload')}
          disabled={disabled}
          className={`flex items-center gap-2.5 px-3 py-2 rounded text-sm font-medium transition-colors ${
            activeView === 'upload'
              ? 'bg-accent-500/20 text-accent-400'
              : 'text-surface-400 hover:bg-surface-800 hover:text-surface-200'
          } disabled:opacity-50`}
        >
          <Upload size={18} />
          上传固件
        </button>
        <button
          onClick={() => onViewChange('download')}
          disabled={disabled}
          className={`flex items-center gap-2.5 px-3 py-2 rounded text-sm font-medium transition-colors ${
            activeView === 'download'
              ? 'bg-accent-500/20 text-accent-400'
              : 'text-surface-400 hover:bg-surface-800 hover:text-surface-200'
          } disabled:opacity-50`}
        >
          <Download size={18} />
          下载固件
        </button>
      </nav>

      {/* Profile list */}
      <div className="flex-1 overflow-y-auto p-2">
        <div className="flex items-center justify-between px-1 mb-1.5">
          <span className="text-xs text-surface-500 font-medium">设备列表</span>
          <button
            onClick={() => setShowNewDialog(true)}
            disabled={disabled}
            className="p-1 rounded hover:bg-surface-800 text-surface-400 hover:text-surface-200 transition-colors disabled:opacity-50"
            aria-label="添加设备"
          >
            <Plus size={14} />
          </button>
        </div>

        {profiles.length === 0 ? (
          <p className="text-xs text-surface-600 px-1 py-4 text-center">
            暂无设备配置，点击 + 添加
          </p>
        ) : (
          profiles.map((p) => (
            <div
              key={p.id}
              onClick={() => selectProfile(p.id)}
              className={`group flex items-center justify-between px-2 py-1.5 rounded cursor-pointer text-sm mb-0.5 transition-colors ${
                p.id === activeProfileId
                  ? 'bg-accent-500/10 border border-accent-500/30'
                  : 'hover:bg-surface-800 border border-transparent'
              }`}
            >
              <div className="min-w-0">
                <div className="truncate text-surface-300 text-xs">{p.name}</div>
                <div className="text-surface-500 text-[10px]">{p.host}:{p.port}</div>
              </div>
              <div className="hidden group-hover:flex items-center gap-0.5">
                <button
                  onClick={(e) => { e.stopPropagation(); setEditingProfile(p.id) }}
                  className="p-1 rounded hover:bg-surface-700 text-surface-400 hover:text-surface-200"
                  aria-label="编辑"
                >
                  <Edit3 size={11} />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); deleteProfile(p.id) }}
                  className="p-1 rounded hover:bg-red-500/20 text-surface-400 hover:text-red-400"
                  aria-label="删除"
                >
                  <Trash2 size={11} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {showNewDialog && (
        <ProfileEditDialog
          onClose={() => setShowNewDialog(false)}
          onSave={async (data) => {
            await useProfileStore.getState().createProfile(data)
            setShowNewDialog(false)
          }}
        />
      )}
      {editingProfile && (
        <ProfileEditDialog
          profile={profiles.find((p) => p.id === editingProfile)}
          onClose={() => setEditingProfile(null)}
          onSave={async (data) => {
            await useProfileStore.getState().updateProfile(editingProfile, data)
            setEditingProfile(null)
          }}
        />
      )}
    </aside>
  )
}
