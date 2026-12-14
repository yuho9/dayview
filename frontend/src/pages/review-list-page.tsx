import { ReviewCard } from '../components/reviews/review-card'
import { useQuery } from '@tanstack/react-query'
import { Link, Navigate, useNavigate } from '@tanstack/react-router'
import { catalogQueries } from '../queries/catalog'
import { reviewQueries } from '../queries/reviews'
import type { ReviewSearch } from '../utils/review-search'
import { ReviewGrid } from '../components/reviews/review-grid'
import { ReviewFilters } from '../components/reviews/review-filters'
import { Pagination } from '../components/ui/pagination'
import { EmptyState } from '../components/ui/empty-state'
import { Loading, RefreshStatus } from '../components/ui/request-state'

type Props = { path: '/reviews' | '/search' | '/timeline'; search: ReviewSearch }

export function ReviewListPage({ path, search }: Props) {
  const navigate = useNavigate()
  const result = useQuery(catalogQueries.categories())
  const page = search.page ?? 1

  function changeFilters(next: ReviewSearch) {
    void navigate({
      to: path,
      search: { ...next, page: undefined },
      replace: next.query !== search.query && page === 1 && !!search.query,
      resetScroll: false,
    })
  }

  if (!result.data) return <Loading query={result} />
  if (page > 2147483647) return <Navigate to={path} replace search={{ ...search, page: undefined }} />
  if (search.categoryId && !result.data.some(c => c.id === search.categoryId)) {
    return <Navigate to={path} replace search={{ ...search, categoryId: undefined, page: undefined }} />
  }


  return <section>
    <div className="flex items-center justify-between gap-2">
      <h1>{path === '/search' ? '리뷰 검색' : path === '/timeline' ? '타임라인' : '나의 리뷰'}</h1>
      <Link to="/reviews/new" className="rounded-xl bg-ink px-4 py-3 text-sm text-white">리뷰 작성</Link>
    </div>
    <RefreshStatus query={result} />
    <ReviewFilters filters={{ keyword: search.query, rating: search.rating, categoryId: search.categoryId }}
      categories={result.data} onChange={next => changeFilters({ ...search, query: next.keyword || undefined,
        categoryId: next.categoryId, rating: next.rating })} />
    <ExtraFilters search={search} change={changeFilters} />
    <Results path={path} search={search} onReset={() => changeFilters({})} />
  </section>
}

function ExtraFilters({ search, change }: { search: ReviewSearch; change: (next: ReviewSearch) => void }) {
  const result = useQuery(catalogQueries.emotions())
  const ids = search.emotionIds ?? []
  return <details className="mb-4 text-sm text-muted">
    <summary className="cursor-pointer">감정 · 경험 날짜 · 공개 범위
      {(ids.length || search.from || search.to || search.visibility) ? ' (적용 중)' : ''}
    </summary>
    <div className="my-3 flex flex-wrap gap-3">
      {result.data && <RefreshStatus query={result} />}
      {!result.data ? <Loading query={result} /> : result.data.map(tag =>
          <label key={tag.id}><input type="checkbox" checked={ids.includes(tag.id)}
            onChange={e => {
              const next = e.target.checked ? [...ids, tag.id] : ids.filter(id => id !== tag.id)
              change({ ...search, emotionIds: next.length ? next : undefined })
            }} /> {tag.name}</label>)}
    </div>
    <div className="flex flex-wrap gap-3">
      <label>시작 <input type="date" value={search.from ?? ''} max={search.to}
        onChange={e => change({ ...search, from: e.target.value || undefined })} /></label>
      <label>종료 <input type="date" value={search.to ?? ''} min={search.from}
        onChange={e => change({ ...search, to: e.target.value || undefined })} /></label>
      <select aria-label="공개 범위" value={search.visibility ?? ''} onChange={e => {
        const v = e.target.value
        change({ ...search, visibility: v === 'PUBLIC' || v === 'PRIVATE' ? v : undefined })
      }}>
        <option value="">전체 공개 범위</option><option value="PUBLIC">공개</option>
        <option value="PRIVATE">비공개</option>
      </select>
      <button onClick={() => change({})}>조건 초기화</button>
    </div>
  </details>
}

function Results({ path, search, onReset }: Props & { onReset: () => void }) {
  const navigate = useNavigate()
  const page = search.page ?? 1
  const result = useQuery(reviewQueries.list(search, path === '/search'))
  if (!result.isEnabled) return <p role="status" className="text-muted">검색어를 입력해 주세요.</p>
  if (!result.data) return <Loading query={result} />

  const { items, totalElements: count, totalPages: total } = result.data
  if (page > Math.max(1, total)) {
    return <Navigate to={path} replace search={{ ...search, page: total || undefined }} />
  }
  return <>
    <RefreshStatus query={result} />
    <div className="mb-[15px] text-sm text-muted" aria-live="polite">총 {count}개 · 최신순</div>
    {items.length ? path === '/timeline'
      ? <ol className="timeline">{items.map(item =>
        <li key={item.id}><time className="text-sm">{item.experiencedDate} {item.experiencedTime}</time>
          <ReviewCard review={item} compact /></li>)}</ol>
      : <ReviewGrid reviews={items} /> : <EmptyState onReset={onReset} />}
    <Pagination page={page} total={total}
      onChange={n => void navigate({ to: path, search: { ...search, page: n } })} />
  </>
}
