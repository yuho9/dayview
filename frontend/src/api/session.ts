import { client } from './transport'
import { ApiError, RefreshError, safeError } from './errors'
import { queryClient } from '../queries/client'
import { sessionId, useAuthStore } from '../stores/auth-store'

let access = ''
let lifetime = new AbortController()
let flight: { session: number; promise: Promise<void> } | undefined
const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('dayview-session')

export function credentials() {
  return { token: access, signal: lifetime.signal }
}

function reset(status: 'anonymous' | 'loggingOut', preserveDestination = true) {
  access = ''
  lifetime.abort()
  lifetime = new AbortController()
  useAuthStore.setState({ session: sessionId() + 1, status, preserveDestination, message: '' })
  queryClient.clear()
}

if (channel) channel.onmessage = () => reset('anonymous', false)

// Serialize cookie rotation and logout across tabs when Web Locks is available.
function exclusive(task: () => Promise<void>) {
  return navigator.locks ? navigator.locks.request('dayview-auth', task) : task()
}

async function cookiePost(path: 'login' | 'refresh' | 'logout', json?: { email: string; password: string }) {
  const csrf = await client.get('auth/csrf').json<{ data: { csrfToken: string } }>()
  if (!csrf?.data?.csrfToken) throw new SyntaxError()
  return client.post('auth/' + path, { json, headers: { 'X-XSRF-TOKEN': csrf.data.csrfToken } })
}

async function accept(response: Response, session: number) {
  const { data } = await response.json() as {
    data?: { accessToken: unknown; tokenType: string; expiresIn: number }
  }
  if (!data || !Number.isSafeInteger(data.expiresIn) || data.expiresIn < 1 || data.tokenType !== 'Bearer' || typeof data.accessToken !== 'string' || !data.accessToken) {
    throw new SyntaxError()
  }
  if (session !== sessionId()) return
  access = data.accessToken
  useAuthStore.setState({ status: 'authenticated', preserveDestination: true, message: '' })
}

export async function login(email: string, password: string) {
  const session = sessionId()
  await exclusive(async () => {
    if (session !== sessionId()) return
    try {
      await accept(await cookiePost('login', { email, password }), session)
      if (session === sessionId()) channel?.postMessage('account-change')
    } catch (error) {
      throw safeError(error)
    }
  })
}

export function refresh(session: number) {
  if (flight?.session === session) return flight.promise
  const promise = exclusive(async () => {
    if (session !== sessionId()) return
    try {
      await accept(await cookiePost('refresh'), session)
    } catch (error) {
      const failure = safeError(error)
      if (session === sessionId() && failure.status === 401) reset('anonymous')
      throw new RefreshError(failure.message, failure.status)
    }
  }).finally(() => {
    if (flight?.promise === promise) flight = undefined
  })
  flight = { session, promise }
  return promise
}

export async function restore() {
  const session = sessionId()
  useAuthStore.setState({ status: 'initializing' })
  try {
    await refresh(session)
  } catch (error) {
    if (sessionId() === session) useAuthStore.setState({ status: 'restoreFailed', message: safeError(error).message })
  }
}

export async function logout() {
  const pending = flight?.promise
  reset('loggingOut', false)
  const session = sessionId()
  channel?.postMessage('logout')
  try {
    // Let any Set-Cookie from an in-flight rotation arrive before revoking it.
    await pending?.catch(() => undefined)
    await exclusive(async () => {
      if (session !== sessionId()) return
      const response = await cookiePost('logout')
      if (response.status !== 204) throw new ApiError('로그아웃 응답을 확인할 수 없어요.')
    })
    if (session === sessionId()) useAuthStore.setState({ status: 'anonymous' })
  } catch (error) {
    if (session === sessionId()) useAuthStore.setState({ status: 'logoutFailed', message: safeError(error).message })
  }
}

export function expire(session: number) {
  if (session === sessionId()) reset('anonymous')
}
