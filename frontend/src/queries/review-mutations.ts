import { useMutation } from '@tanstack/react-query'
import { deleteReview, saveReview } from '../api/reviews'
import { sessionId } from '../stores/auth-store'
import type { SaveInput } from '../api/reviews'
import { queryClient } from './client'
import { reviewKeys } from './reviews'

function checkSession(session: number) {
  if (session !== sessionId()) throw new DOMException('Session changed', 'AbortError')
}

function invalidateCollections(session: number) {
  return queryClient.invalidateQueries({
    queryKey: [session, 'reviews'],
    predicate: query => query.queryKey[2] !== 'detail',
  })
}

export function useSaveReview(id?: number) {
  const session = sessionId()
  return useMutation({
    gcTime: 0,
    mutationFn: (input: SaveInput) => {
      checkSession(session)
      return saveReview(input, id)
    },
    onSuccess: async review => {
      if (session !== sessionId()) return
      const queryKey = reviewKeys.detail(review.id)
      await queryClient.cancelQueries({ queryKey })
      if (session !== sessionId()) return
      queryClient.setQueryData(queryKey, review)
      await invalidateCollections(session)
    },
  })
}

export function useDeleteReview(id: number) {
  const session = sessionId()
  return useMutation({
    mutationFn: () => {
      checkSession(session)
      return deleteReview(id)
    },
    onSuccess: async () => {
      if (session !== sessionId()) return
      queryClient.removeQueries({ queryKey: reviewKeys.detail(id), exact: true })
      await invalidateCollections(session)
    },
  })
}
