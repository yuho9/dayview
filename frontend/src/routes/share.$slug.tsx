import { createFileRoute } from '@tanstack/react-router'
import { SharedReviewPage } from '../pages/shared-review-page'

export const Route = createFileRoute('/share/$slug')({
  component: function ShareRoute() {
    return <SharedReviewPage slug={Route.useParams().slug} />
  },
})
