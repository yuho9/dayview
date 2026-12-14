import { createFileRoute } from '@tanstack/react-router'
import { ReviewEditor } from '../pages/review-editor'

export const Route = createFileRoute('/reviews/new')({ component: ReviewEditor })
