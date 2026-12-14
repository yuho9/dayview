import { isRating } from './review'
import type { Rating } from '../types/review'

export interface ReviewSearch {
  query?: string
  rating?: Rating
  categoryId?: number
  page?: number
  from?: string
  to?: string
  visibility?: 'PRIVATE' | 'PUBLIC'
  emotionIds?: number[]
}

export function positiveId(value: unknown): number | undefined {
  if (typeof value === 'string' && /^[1-9]\d*$/.test(value)) value = Number(value)
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0 ? value : undefined
}

function date(value: unknown) {
  if (typeof value !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return
  const parsed = new Date(value)
  if (Number.isFinite(parsed.getTime()) && parsed.toISOString().startsWith(value)) return value
}

export function validateReviewSearch(raw: Record<string, unknown>): ReviewSearch {
  const ids = Array.isArray(raw.emotionIds) ? raw.emotionIds.map(positiveId).filter(id => id !== undefined) : []
  const rating = positiveId(raw.rating)
  return {
    query: typeof raw.query === 'string' || typeof raw.query === 'number' ? String(raw.query) : undefined,
    emotionIds: ids.length ? ids : undefined,
    from: date(raw.from),
    to: date(raw.to),
    visibility: raw.visibility === 'PRIVATE' || raw.visibility === 'PUBLIC' ? raw.visibility : undefined,
    rating: isRating(rating) ? rating : undefined,
    categoryId: positiveId(raw.categoryId),
    page: positiveId(raw.page),
  }
}
