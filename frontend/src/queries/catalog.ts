import { sessionId } from '../stores/auth-store'
import { queryOptions } from '@tanstack/react-query'
import { getCategories, getEmotions } from '../api/catalog'

export const catalogKeys = {
  categories: () => [sessionId(), 'catalog', 'categories'] as const,
  emotions: () => [sessionId(), 'catalog', 'emotions'] as const,
}

export const catalogQueries = {
  categories: () => queryOptions({
    queryKey: catalogKeys.categories(),
    queryFn: ({ signal }) => getCategories(signal),
    staleTime: 300_000,
  }),
  emotions: () => queryOptions({
    queryKey: catalogKeys.emotions(),
    queryFn: ({ signal }) => getEmotions(signal),
    staleTime: 300_000,
  }),
}
