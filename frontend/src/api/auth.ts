import { client } from './transport'
import type { User } from '../types/user'
import type { ApiResponse } from '../types/api'

export type IdentityField = 'email' | 'nickname'
export type SignUpRequest = Pick<User, IdentityField> & { password: string }

export async function checkAvailability(field: IdentityField, value: string, signal: AbortSignal) {
  const result = await client.get(`auth/check-${field}`, { signal, searchParams: { [field]: value } })
    .json<ApiResponse<{ available: boolean }>>()
  if (typeof result?.data?.available !== 'boolean') throw new SyntaxError()
  return result.data.available
}

export async function signUp({ email, nickname, password }: SignUpRequest, signal: AbortSignal) {
  const response = await client.post('auth/signup', { json: { email, nickname, password }, signal })
  const { data }: ApiResponse<User> = await response.json()
  if (response.status !== 201 || !Number.isSafeInteger(data?.id) || typeof data.email !== 'string'
    || typeof data.nickname !== 'string' || typeof data.createdAt !== 'string') {
    throw new SyntaxError('Unexpected signup response')
  }
}
