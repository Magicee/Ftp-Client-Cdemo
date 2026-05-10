import { useState, useEffect } from 'react'
import { useProfileStore } from './store/profile-store'
import { useTransferStore } from './store/transfer-store'
import TitleBar from './components/layout/TitleBar'
import Sidebar from './components/layout/Sidebar'
import UploadView from './components/upload/UploadView'
import DownloadView from './components/download/DownloadView'
import TransferView from './components/transfer/TransferView'

type View = 'upload' | 'download'

export default function App(): JSX.Element {
  const [activeView, setActiveView] = useState<View>('upload')
  const loadProfiles = useProfileStore((s) => s.loadProfiles)
  const transferStatus = useTransferStore((s) => s.status)

  useEffect(() => {
    loadProfiles()
  }, [])

  const isTransferring = transferStatus === 'connecting' || transferStatus === 'transferring'

  return (
    <div className="flex flex-col h-screen bg-surface-900 text-surface-100 overflow-hidden">
      <TitleBar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar activeView={activeView} onViewChange={setActiveView} disabled={isTransferring} />
        <main className="flex-1 overflow-auto">
          {isTransferring ? (
            <TransferView />
          ) : activeView === 'upload' ? (
            <UploadView />
          ) : (
            <DownloadView />
          )}
        </main>
      </div>
    </div>
  )
}
