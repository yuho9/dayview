import type { Rating, Review, Visibility } from '../types/review'

// API 연동 전 Mock 리뷰 목록용 함수다. 필터는 서버 접근 권한 검사를 대신할 수 없다.
export function formatRating(rating: Rating): string {
  return `${rating}/5`
}

export function isRating(value: unknown): value is Rating {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5
}

export function findReviewById(reviews: readonly Review[], id: number): Review | undefined {
  return reviews.find(review => review.id === id)
}

export interface ReviewFilters {
  keyword?: string
  rating?: Rating
  categoryId?: number
  emotionIds?: readonly number[]
  visibility?: Visibility
}

// 서로 다른 조건은 AND, 선택한 감정끼리는 OR다. 빈 선택은 제한하지 않는다.
export function filterReviews(reviews: readonly Review[], filters: ReviewFilters = {}): Review[] {
  const { rating, categoryId, emotionIds, visibility } = filters
  const keyword = filters.keyword?.trim().toLowerCase()
  return reviews.filter(review => {
    if (rating !== undefined && review.rating !== rating) return false
    if (categoryId !== undefined && review.category.id !== categoryId) return false
    if (visibility !== undefined && review.visibility !== visibility) return false
    if (emotionIds?.length && !review.emotions.some(tag => emotionIds.includes(tag.id))) return false
    return !keyword || review.title.toLowerCase().includes(keyword)
      || (review.content ?? '').toLowerCase().includes(keyword)
  })
}

export function calculateAverageRating(reviews: readonly Review[]): number | null {
  if (!reviews.length) return null
  return reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
}

export function groupReviewsByDate(reviews: readonly Review[]): Record<string, Review[]> {
  const groups: Record<string, Review[]> = {}
  for (const review of reviews) {
    const date = review.experiencedDate
    groups[date] ??= []
    groups[date].push(review)
  }
  return groups
}

// YYYY-MM-DD, HH:mm 기준 최신순. 같은 날 시간 미입력은 마지막에 둔다.
export function sortReviewsByDate(reviews: readonly Review[]): Review[] {
  return reviews.toSorted((a, b) =>
    b.experiencedDate.localeCompare(a.experiencedDate)
    || (b.experiencedTime ?? '').localeCompare(a.experiencedTime ?? '')
    || b.id - a.id
  )
}
