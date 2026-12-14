import type { ReviewSearch } from '../utils/review-search'
import type { PageResponse } from '../types/api'
import type { Review, UpdateReviewRequest } from '../types/review'
import { isRating } from '../utils/review'
import { isNamed } from './catalog'
import { protectedRequest, getData } from './client'

export const pageSize = 6

function nullableText(value: unknown) {
  return value === null || typeof value === 'string'
}

function isReview(value: unknown): value is Review {
  if (!value || typeof value !== 'object') return false
  const r = value as Partial<Review>
  return Number.isSafeInteger(r.id) && typeof r.title === 'string' && nullableText(r.content)
    && isRating(r.rating) && isNamed(r.category) && Array.isArray(r.emotions) && r.emotions.every(isNamed)
    && typeof r.experiencedDate === 'string' && nullableText(r.experiencedTime)
    && (r.visibility === 'PRIVATE' || r.visibility === 'PUBLIC') && nullableText(r.shareSlug)
    && typeof r.createdAt === 'string' && typeof r.updatedAt === 'string'
}

function isPage(value: unknown): value is PageResponse<Review> {
  if (!value || typeof value !== 'object') return false
  const p = value as Partial<PageResponse<Review>>
  return Array.isArray(p.items) && p.items.every(isReview)
    && [p.page, p.size, p.totalElements, p.totalPages].every(n => Number.isSafeInteger(n) && Number(n) >= 0)
}

export function getReview(id: number, signal: AbortSignal) {
  return getData(`reviews/${id}`, signal, isReview)
}

// UI page numbers start at one. Convert at the HTTP boundary only.
export async function getReviewPage(signal: AbortSignal, search: ReviewSearch = {}) {
  const { page = 1, query, emotionIds, ...filters } = search
  const size = pageSize
  const params: Record<string, string | number> = { page: page - 1, size }
  for (const [name, value] of Object.entries(filters)) {
    if (value !== undefined) params[name] = value
  }
  if (query?.trim()) params.keyword = query.trim()
  if (emotionIds?.length) params.emotionIds = emotionIds.join(',')
  const result = await getData('reviews', signal, isPage, params)
  if (result.page !== (page - 1) || result.size !== size
    || result.totalPages !== Math.ceil(result.totalElements / size)
    || result.items.length !== Math.max(0, Math.min(size, result.totalElements - (page - 1) * size))) {
    throw new SyntaxError('Invalid pagination')
  }
  return result
}

type Summary = { totalCount: number; averageRating: number | null }

function isSummary(value: unknown): value is Summary {
  if (!value || typeof value !== 'object') return false
  const { totalCount, averageRating } = value as Partial<Summary>
  return typeof totalCount === 'number' && Number.isSafeInteger(totalCount) && totalCount >= 0
    && (totalCount === 0 ? averageRating === null
      : typeof averageRating === 'number' && averageRating >= 1 && averageRating <= 5)
}

export function getSummary(signal: AbortSignal) {
  return getData('reviews/summary', signal, isSummary)
}

type DayCount = { date: string; count: number }

export function getCalendar(month: string, signal: AbortSignal) {
  return getData('reviews/calendar', signal, (value): value is DayCount[] =>
    Array.isArray(value) && value.every(day =>
      typeof day?.date === 'string' && day.date.startsWith(month + '-')
      && Number.isSafeInteger(day.count) && day.count > 0), { month })
}

export type SaveInput = UpdateReviewRequest & { attachments?: { keep: string[]; files: File[] } }

export async function saveReview({ attachments, ...input }: SaveInput, id?: number) {
  if (attachments) {
    const form = new FormData()
    const json = (data: unknown) => new Blob([JSON.stringify(data)], { type: 'application/json' })
    form.set('review', json(input))
    if (id) form.set('keep', json(attachments.keep))
    attachments.files.forEach(file => form.append('files', file))
    const response = await protectedRequest(id ? `reviews/${id}/illustrated` : 'reviews/illustrated',
      { method: id ? 'PUT' : 'POST', body: form })
    const { data } = await response.json<{ data: unknown }>()
    if (!isReview(data)) throw new SyntaxError()
    return data
  }
  const response = await protectedRequest(id ? `reviews/${id}` : 'reviews', {
    method: id ? 'PUT' : 'POST', json: input,
  })
  const { data } = await response.json<{ data: unknown }>()
  if (!isReview(data)) throw new SyntaxError()
  return data
}

export async function deleteReview(id: number) {
  const response = await protectedRequest(`reviews/${id}`, { method: 'DELETE' })
  if (response.status !== 204) throw new SyntaxError()
}

type CategoryCount = { id: number; name: string; count: number }
export function categoryCounts(signal: AbortSignal, month?: string) {
  return getData('reviews/category-counts', signal, (rows): rows is CategoryCount[] =>
    Array.isArray(rows) && rows.every(r => Number.isSafeInteger(r?.id) && typeof r.name === 'string'
      && Number.isSafeInteger(r.count) && r.count > 0), month ? { month } : undefined)
}
