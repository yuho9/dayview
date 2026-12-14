import { create } from 'zustand'

type AuthState = {
  status: 'initializing' | 'authenticated' | 'anonymous' | 'restoreFailed' | 'loggingOut' | 'logoutFailed'
  session: number
  preserveDestination: boolean
  message: string
}

// No persist or devtools middleware. Credentials stay outside the observable state.
export const useAuthStore = create<AuthState>(() => ({
  status: 'initializing', session: 0, preserveDestination: true, message: '',
}))

export const sessionId = () => useAuthStore.getState().session
