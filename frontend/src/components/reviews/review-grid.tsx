import type { Review } from '../../types/review'
import { ReviewCard } from './review-card'
import { useUiStore } from '../../stores/ui-store'

export function ReviewGrid({ reviews }: { reviews: Review[] }) {
  const compact = useUiStore(state => state.viewMode === 'compact')
  return <div className={compact
    ? 'grid grid-cols-1 gap-2.5'
    : 'grid grid-cols-1 gap-3 phone:grid-cols-2 phone:gap-[18px] wide:grid-cols-3'}>
    {reviews.map(review => <ReviewCard key={review.id} review={review} compact={compact} />)}
  </div>
}
