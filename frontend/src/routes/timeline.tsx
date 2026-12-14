import { createFileRoute } from '@tanstack/react-router'
import { ReviewListPage } from '../pages/review-list-page'
import { validateReviewSearch } from '../utils/review-search'

export const Route = createFileRoute('/timeline')({
  validateSearch: validateReviewSearch,
  component: function Timeline() {
    return <ReviewListPage path="/timeline" search={Route.useSearch()} />
  },
})
