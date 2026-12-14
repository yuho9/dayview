import type { Rating } from '../../types/review'
import { formatRating } from '../../utils/review'
import { Icon } from '../ui/icon'

export function RatingDisplay({ rating, title }: { rating: Rating; title: string }) {
  return <div className="flex gap-[3px] text-[#e2e0d5] [&_svg]:fill-current [&_svg]:stroke-1"
    role="img" aria-label={title + ' 별점 ' + formatRating(rating)}>
    {[1, 2, 3, 4, 5].map(value =>
      <span key={value} className={value <= rating ? 'text-gold' : ''}>
        <Icon name="star" size={17} />
      </span>)}
  </div>
}
