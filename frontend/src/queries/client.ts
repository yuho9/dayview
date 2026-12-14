import { QueryClient } from '@tanstack/react-query'
import { ApiError, RefreshError } from '../api/errors'

export const queryClient = new QueryClient({
  defaultOptions: {
    mutations: { retry: false, networkMode: 'always', gcTime: 0 },
    queries: {
      staleTime: 30_000,
      gcTime: 300_000,
      retry: (failures, error) => failures < 1 && error instanceof ApiError && !(error instanceof RefreshError)
        && (error.status === 0 || error.status >= 500),
      retryDelay: 1000,
    },
  },
})
