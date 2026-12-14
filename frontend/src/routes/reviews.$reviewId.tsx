import { createFileRoute } from '@tanstack/react-router'
import { ReviewDetailPage } from '../pages/review-detail-page'

export const Route = createFileRoute('/reviews/$reviewId')({
  component: function Detail() {
    return <ReviewDetailPage reviewId={Route.useParams().reviewId} />
  },
})
