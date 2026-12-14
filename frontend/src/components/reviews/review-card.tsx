import { Link } from '@tanstack/react-router'
import type { Review } from '../../types/review'
import { Icon } from '../ui/icon'
import { Photo } from './photo'

export function ReviewCard({ review, detail, horizontal, compact }: {
  review: Review; detail?: boolean; horizontal?: boolean; compact?: boolean
}) {
  const shared = review.visibility === 'PUBLIC'
  const layout = detail ? 'detail' : horizontal ? 'horizontal' : compact ? 'dense' : 'tile'
  const params = { reviewId: String(review.id) }
  const images = review.images ?? []
  return <article className={'entry ' + layout}>
    {detail ? <div className="gallery">{images.map(image =>
      <Photo key={image} source={{ reviewId:review.id, image }} alt={review.title + ' 사진'}/>)}</div>
      : !!images.length && <Link aria-label={review.title + ' 상세'} className="thumb" to="/reviews/$reviewId" params={params}>
        <Photo source={{ reviewId:review.id, image:images[0], thumbnail:true }} alt="" />
      </Link>}
    <div className="entry-info">
      <div className="entry-head">
        <span>{review.category.name}</span>
        <small><Icon name={shared ? 'globe' : 'lock'} size={15}/>{shared ? '공개' : '비공개'}</small>
      </div>
      <h3>{detail ? review.title :
        <Link to="/reviews/$reviewId" params={params}>{review.title}</Link>}</h3>
      <div className="score"><Icon name="star" size={19}/><b>{review.rating.toFixed(1)}</b>
        <time dateTime={review.experiencedDate}>{review.experiencedDate.replaceAll('-', '. ')}
          {detail && ' · ' + (review.experiencedTime ?? '시간 미입력')}</time>
      </div>
      {review.content && <p>{review.content}</p>}
      <div className="tags">{review.emotions.map(tag => <span key={tag.id}>#{tag.name}</span>)}</div>
    </div>
  </article>
}
