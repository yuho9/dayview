import type { UseQueryResult } from '@tanstack/react-query'
import { requestMessage } from '../../api/client'

export function Loading({ query }: { query: UseQueryResult }) {
  if (query.isError) return <RequestError error={query.error} retry={() => void query.refetch()} />
  if (query.isPending && !query.isLoading) return <p role="status">연결을 기다리고 있어요.</p>
  return <p role="status" className="loading py-10 text-center text-muted">기록을 불러오는 중이에요…</p>
}

export function RequestError({ error, retry }: { error: unknown; retry: () => void }) {
  return <div role="alert" className="my-6 rounded-2xl border border-line bg-paper p-6 text-center">
    <img src="/clover.svg" alt="" className="mx-auto mb-3 w-9"/><p>{requestMessage(error)}</p>
    <button className="mt-3 rounded-lg bg-sage px-4 py-2 text-sm text-white" onClick={retry}>다시 시도</button>
  </div>
}

export function RefreshStatus({ query }: { query: UseQueryResult }) {
  if (query.isFetching) return <p role="status" className="text-sm text-muted">최신 기록을 확인하고 있어요…</p>
  if (query.isRefetchError) return <RequestError error={query.error} retry={() => void query.refetch()} />
  return null
}
