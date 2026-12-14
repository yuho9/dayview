import { createFileRoute } from '@tanstack/react-router'
import { ReviewListPage } from '../pages/review-list-page'
import { validateReviewSearch } from '../utils/review-search'

export const Route = createFileRoute('/search')({
  validateSearch: validateReviewSearch,
  component: function Search() {
    return <ReviewListPage path="/search" search={Route.useSearch()} />
  },
})
