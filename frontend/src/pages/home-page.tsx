import { Link } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { currentMonth } from '../utils/month'
import { MonthRecords } from '../components/reviews/month-records'
import { reviewQueries } from '../queries/reviews'
import { profileQuery } from '../queries/profile'
import { Loading, RefreshStatus } from '../components/ui/request-state'
import { Icon } from '../components/ui/icon'
import { ReviewCard } from '../components/reviews/review-card'

export function HomePage() {
  const me = useQuery(profileQuery())
  const summary = useQuery(reviewQueries.summary())
  const recent = useQuery(reviewQueries.list({}))
  const monthly = useQuery(reviewQueries.counts(currentMonth()))
  const all = useQuery(reviewQueries.counts())
  if (!me.data) return <Loading query={me} />
  if (!summary.data) return <Loading query={summary} />
  if (!monthly.data) return <Loading query={monthly} />
  if (!all.data) return <Loading query={all} />
  const stats = [
    ['book','전체 리뷰',summary.data.totalCount,'개'],
    ['calendar','이번 달 리뷰',monthly.data.reduce((sum,item) => sum + item.count,0),'개'],
    ['star','평균 평점',summary.data.averageRating?.toFixed(1) ?? '—',' / 5'],
    ['heart','가장 많은 카테고리',all.data[0]?.name ?? '—',''],
  ] as const
  return <div className="home">
    <RefreshStatus query={summary} />
    <h1>좋은 하루예요, {me.data.nickname}님! <span className="sprout"><img src="/clover.svg" alt=""/></span></h1>
    <p>오늘의 작은 순간도 특별한 기록이 될 거예요.</p>
    <div className="metrics">{stats.map(([icon, label, value, unit]) =>
      <div key={label}><i><Icon name={icon} size={34}/></i>
        <div><p>{label}</p><strong>{value}</strong>{unit}</div>
      </div>)}</div>
    <div className="home-body">
      <section className="recent">
        <div className="tabs"><h2>최근 리뷰</h2>
          <Link to="/reviews" search={{visibility:'PUBLIC'}}>공개 리뷰</Link>
          <Link to="/reviews">전체 리뷰</Link>
        </div>
        {recent.data && <RefreshStatus query={recent} />}
        {!recent.data ? <Loading query={recent}/> : recent.data.items.length
          ? recent.data.items.slice(0,4).map(review => <ReviewCard key={review.id} review={review} horizontal />)
          : <div className="blank"><img src="/empty.svg" alt=""/><h2>아직 기록한 리뷰가 없어요.</h2>
              <p>오늘의 첫 장면을 기록해 보세요.</p></div>}
      </section>
      <div className="home-tools">
        <MonthRecords small/>
        <Link to="/reviews/new" className="compose"><Icon name="pencil" size={27}/>새 리뷰 작성하기</Link>
      </div>
    </div>
  </div>
}
