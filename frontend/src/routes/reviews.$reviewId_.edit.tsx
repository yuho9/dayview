import { createFileRoute } from '@tanstack/react-router'
import { EditReviewPage } from '../pages/review-editor'

export const Route = createFileRoute('/reviews/$reviewId_/edit')({
  component: function Edit() {
    return <EditReviewPage reviewId={Route.useParams().reviewId} />
  },
})
