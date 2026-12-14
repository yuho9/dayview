import { createFileRoute } from '@tanstack/react-router'
import { ReviewListPage } from '../pages/review-list-page'
import { validateReviewSearch } from '../utils/review-search'

export const Route = createFileRoute('/reviews/')({
  validateSearch: validateReviewSearch,
  component: function Reviews() {
    return <ReviewListPage path="/reviews" search={Route.useSearch()} />
  },
})
