import { isHTTPError } from 'ky'
import { sessionId } from '../stores/auth-store'
import { credentials, expire, refresh } from './session'
import { client } from './transport'
import { ApiError, safeError } from './errors'
import type { ApiResponse } from '../types/api'

export { requestMessage } from './errors'

type Options = {
  method?: 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  signal?: AbortSignal
  json?: unknown
  body?: FormData
  accept?: string
  searchParams?: Record<string, string | number>
}

export async function protectedRequest(path: string, options: Options = {}) {
  const { accept = 'application/json', ...request } = options
  const session = sessionId()
  const initial = credentials()
  const signal = options.signal ? AbortSignal.any([initial.signal, options.signal]) : initial.signal
  async function send() {
    signal.throwIfAborted()
    const { token } = credentials()
    if (!token || session !== sessionId()) throw new ApiError('로그인이 필요해요.', 401)
    return client(path, { ...request, signal, headers: { Accept: accept, Authorization: 'Bearer ' + token } })
  }
  try {
    try {
      return await send()
    } catch (error) {
      // The security filter rejected the request before dispatch. Never replay ambiguous failures.
      if (!isHTTPError(error) || error.response.status !== 401 || signal.aborted) throw error
      if (initial.token === credentials().token) await refresh(session)
      try {
        return await send()
      } catch (retryError) {
        if (isHTTPError(retryError) && retryError.response.status === 401) expire(session)
        throw retryError
      }
    }
  } catch (error) {
    throw safeError(error)
  }
}

export async function getData<T>(
  path: string,
  signal: AbortSignal,
  valid: (value: unknown) => value is T,
  searchParams?: Record<string, string | number>,
): Promise<T> {
  const response = await protectedRequest(path, { signal, searchParams })
  const payload: ApiResponse<unknown> = await response.json()
  if (!valid(payload?.data)) throw new SyntaxError('Unexpected DAYVIEW response')
  return payload.data
}
