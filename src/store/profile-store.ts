import { create } from 'zustand'
import type { ConnectionProfile } from '../../electron/store/profile-store'

interface ProfileStore {
  profiles: ConnectionProfile[]
  activeProfileId: string | null
  loading: boolean
  error: string | null

  loadProfiles: () => Promise<void>
  selectProfile: (id: string) => void
  createProfile: (data: Omit<ConnectionProfile, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>
  updateProfile: (id: string, data: Partial<Omit<ConnectionProfile, 'id' | 'createdAt'>>) => Promise<void>
  deleteProfile: (id: string) => Promise<void>
  getActiveProfile: () => ConnectionProfile | undefined
}

export const useProfileStore = create<ProfileStore>((set, get) => ({
  profiles: [],
  activeProfileId: null,
  loading: false,
  error: null,

  loadProfiles: async () => {
    set({ loading: true, error: null })
    try {
      const profiles = await window.electronAPI.listProfiles()
      set({ profiles, loading: false })
    } catch (err) {
      set({ error: String(err), loading: false })
    }
  },

  selectProfile: (id: string) => {
    set({ activeProfileId: id })
  },

  createProfile: async (data) => {
    const profile = await window.electronAPI.createProfile(data)
    const profiles = [...get().profiles, profile]
    set({ profiles, activeProfileId: profile.id })
  },

  updateProfile: async (id, data) => {
    const updated = await window.electronAPI.updateProfile(id, data)
    if (updated) {
      const profiles = get().profiles.map((p) => (p.id === id ? updated : p))
      set({ profiles })
    }
  },

  deleteProfile: async (id) => {
    await window.electronAPI.deleteProfile(id)
    const profiles = get().profiles.filter((p) => p.id !== id)
    const activeProfileId = get().activeProfileId === id ? null : get().activeProfileId
    set({ profiles, activeProfileId })
  },

  getActiveProfile: () => {
    const { profiles, activeProfileId } = get()
    return profiles.find((p) => p.id === activeProfileId)
  }
}))
