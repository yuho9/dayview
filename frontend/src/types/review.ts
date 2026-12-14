import type { Category } from './category'
import type { Emotion } from './emotion'

export type Rating = 1 | 2 | 3 | 4 | 5
export type Visibility = 'PRIVATE' | 'PUBLIC'

export interface Review {
  id: number
  title: string
  content: string | null
  rating: Rating
  category: Category
  emotions: Emotion[]
  experiencedDate: string
  experiencedTime: string | null
  visibility: Visibility
  images?: string[]
  shareSlug: string | null
  createdAt: string
  updatedAt: string
}

// 실제 저장 시 서버에서도 입력값과 작성·수정 권한을 검증해야 한다.
export interface CreateReviewRequest {
  title: string
  content?: string | null
  rating: Rating
  categoryId: number
  emotionIds: number[]
  experiencedDate: string
  experiencedTime?: string | null
  visibility?: Visibility
}

// PUT 전체 수정: 본문과 시간이 없으면 null, 감정이 없으면 []를 전달한다.
export interface UpdateReviewRequest {
  title: string
  content: string | null
  rating: Rating
  categoryId: number
  emotionIds: number[]
  experiencedDate: string
  experiencedTime: string | null
  visibility: Visibility
}

export function createReviewPayload(input: CreateReviewRequest) {
  const { title, content, rating, categoryId, emotionIds, experiencedDate, experiencedTime } = input
  return {
    title, content, rating, categoryId, emotionIds, experiencedDate, experiencedTime,
    visibility: input.visibility ?? 'PRIVATE',
  }
}
