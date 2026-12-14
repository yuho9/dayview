import { create } from 'zustand'
import { createJSONStorage, persist, type PersistStorage } from 'zustand/middleware'

type Preferences = {
  viewMode: 'card' | 'compact'
  sidebarCollapsed: boolean
}

type UiStore = Preferences & {
  setViewMode: (mode: Preferences['viewMode']) => void
  toggleSidebar: () => void
  resetPreferences: () => void
}

const key = 'dayview-ui-store'
const defaults: Preferences = { viewMode: 'card', sidebarCollapsed: false }

// Access to window.localStorage itself can throw in restricted browser contexts.
const json = createJSONStorage<Preferences>(() => window.localStorage)
const storage: PersistStorage<Preferences> = {
  getItem(name) {
    try {
      return json?.getItem(name) ?? null
    } catch {
      // Invalid JSON or blocked reads must not stop the app from rendering.
      return null
    }
  },
  setItem(name, value) {
    try {
      json?.setItem(name, value)
    } catch {
      // Quota exceeded or storage blocked: retain this session's in-memory state.
    }
  },
  removeItem(name) {
    try {
      json?.removeItem(name)
    } catch {
      // Reset still applies in memory when removal is unavailable.
    }
  },
}

function readPreferences(value: unknown): Preferences {
  if (!value || typeof value !== 'object') return defaults
  return {
    viewMode: 'viewMode' in value && value.viewMode === 'compact' ? 'compact' : 'card',
    sidebarCollapsed: 'sidebarCollapsed' in value && value.sidebarCollapsed === true,
  }
}

export const useUiStore = create<UiStore>()(
  persist(
    set => ({
      ...defaults,
      setViewMode: viewMode => set({ viewMode }),
      toggleSidebar: () => set(state => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      resetPreferences: () => {
        set(defaults)
        storage.removeItem(key)
      },
    }),
    {
      name: key,
      storage,
      partialize: ({ viewMode, sidebarCollapsed }) => ({ viewMode, sidebarCollapsed }),
      merge: (saved, current) => ({ ...current, ...readPreferences(saved) }),
      migrate: () => defaults,
    },
  ),
)
