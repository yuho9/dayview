import { sessionId } from '../stores/auth-store'
import { queryOptions, skipToken } from '@tanstack/react-query'
import { categoryCounts, getCalendar, getReview, getReviewPage, getSummary, pageSize } from '../api/reviews'
import type { ReviewSearch } from '../utils/review-search'

function normalize(search: ReviewSearch): ReviewSearch {
  const ids = [...new Set(search.emotionIds)].sort((a, b) => a - b)
  return {
    ...search,
    query: search.query?.trim() || undefined,
    emotionIds: ids.length ? ids : undefined,
    page: search.page ?? 1,
  }
}

export const reviewKeys = {
  list: (search: ReviewSearch) => [sessionId(), 'reviews', 'list', pageSize, normalize(search)] as const,
  detail: (id?: number) => [sessionId(), 'reviews', 'detail', id] as const,
  summary: () => [sessionId(), 'reviews', 'summary'] as const,
  calendar: (month: string) => [sessionId(), 'reviews', 'calendar', month] as const,
}

export const reviewQueries = {
  counts: (month?: string) => queryOptions({
    queryKey: [sessionId(), 'reviews', 'category-counts', month ?? 'all'],
    queryFn: ({ signal }) => categoryCounts(signal, month),
  }),
  list: (search: ReviewSearch, requireKeyword = false) => queryOptions({
    queryKey: reviewKeys.list(search),
    queryFn: ({ signal, queryKey }) => getReviewPage(signal, queryKey[4]),
    enabled: !requireKeyword || !!search.query?.trim(),
  }),
  detail: (id?: number) => queryOptions({
    queryKey: reviewKeys.detail(id),
    queryFn: id === undefined ? skipToken : ({ signal }) => getReview(id, signal),
    enabled: id !== undefined,
  }),
  summary: () => queryOptions({
    queryKey: reviewKeys.summary(),
    queryFn: ({ signal }) => getSummary(signal),
  }),
  calendar: (month: string) => queryOptions({
    queryKey: reviewKeys.calendar(month),
    queryFn: ({ signal }) => getCalendar(month, signal),
    enabled: /^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(month),
  }),
}
