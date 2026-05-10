import Store from 'electron-store'
import { v4 as uuidv4 } from 'uuid'

export interface ConnectionProfile {
  id: string
  name: string
  host: string
  port: number
  blockSize: number
  timeoutMs: number
  maxRetries: number
  defaultLocalDir: string
  createdAt: string
  updatedAt: string
}

const schema = {
  profiles: {
    type: 'array',
    items: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        name: { type: 'string' },
        host: { type: 'string' },
        port: { type: 'number', default: 69 },
        blockSize: { type: 'number', default: 512 },
        timeoutMs: { type: 'number', default: 3000 },
        maxRetries: { type: 'number', default: 5 },
        defaultLocalDir: { type: 'string', default: '' },
        createdAt: { type: 'string' },
        updatedAt: { type: 'string' }
      }
    },
    default: []
  }
}

const store = new Store({ schema, name: 'connection-profiles' })

export function listProfiles(): ConnectionProfile[] {
  return (store.get('profiles', []) as ConnectionProfile[]) || []
}

export function getProfile(id: string): ConnectionProfile | null {
  const profiles = listProfiles()
  return profiles.find((p) => p.id === id) || null
}

export function createProfile(data: Omit<ConnectionProfile, 'id' | 'createdAt' | 'updatedAt'>): ConnectionProfile {
  const profiles = listProfiles()
  const now = new Date().toISOString()
  const profile: ConnectionProfile = {
    ...data,
    id: uuidv4(),
    createdAt: now,
    updatedAt: now
  }
  profiles.push(profile)
  store.set('profiles', profiles)
  return profile
}

export function updateProfile(id: string, data: Partial<Omit<ConnectionProfile, 'id' | 'createdAt'>>): ConnectionProfile | null {
  const profiles = listProfiles()
  const idx = profiles.findIndex((p) => p.id === id)
  if (idx === -1) return null
  profiles[idx] = {
    ...profiles[idx],
    ...data,
    id: profiles[idx].id,
    createdAt: profiles[idx].createdAt,
    updatedAt: new Date().toISOString()
  }
  store.set('profiles', profiles)
  return profiles[idx]
}

export function deleteProfile(id: string): boolean {
  const profiles = listProfiles()
  const filtered = profiles.filter((p) => p.id !== id)
  if (filtered.length === profiles.length) return false
  store.set('profiles', filtered)
  return true
}
