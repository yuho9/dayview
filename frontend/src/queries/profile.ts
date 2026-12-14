import { queryOptions, useMutation } from '@tanstack/react-query'
import { getData, protectedRequest } from '../api/client'
import { sessionId } from '../stores/auth-store'
import type { User } from '../types/user'
import { queryClient } from './client'

function isUser(value: unknown): value is User {
  const user = value as Partial<User> | null
  return !!user && Number.isSafeInteger(user.id) && typeof user.nickname === 'string'
    && typeof user.email === 'string' && typeof user.createdAt === 'string'
}

export const profileQuery = () => queryOptions({
  queryKey: [sessionId(), 'me'] as const,
  queryFn: ({ signal }) => getData('users/me', signal, isUser),
})

export function useRename() {
  const queryKey = profileQuery().queryKey
  return useMutation({
    mutationFn: async (nickname: string) => {
      if (sessionId() !== queryKey[0]) throw new DOMException('Session changed', 'AbortError')
      const response = await protectedRequest('users/me', { method: 'PATCH', json: { nickname } })
      const { data } = await response.json<{ data: unknown }>()
      if (!isUser(data)) throw new SyntaxError()
      return data
    },
    onSuccess: async data => {
      await queryClient.cancelQueries({ queryKey })
      if (queryKey[0] === sessionId()) queryClient.setQueryData(queryKey, data)
    },
  })
}
