import { useRef, useState } from 'react'
import { useDeleteReview } from '../queries/review-mutations'
import { sessionId } from '../stores/auth-store'
import { ApiError, requestMessage } from '../api/errors'
import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { reviewQueries } from '../queries/reviews'
import { useUiStore } from '../stores/ui-store'
import { ReviewCard } from '../components/reviews/review-card'
import { Loading, RefreshStatus } from '../components/ui/request-state'
import { positiveId } from '../utils/review-search'

export function ReviewDetailPage({ reviewId }: { reviewId: string }) {
  const id = positiveId(reviewId)
  return <section>
    <Link className="text-sm text-sage hover:underline" to="/reviews">← 리뷰 목록</Link>
    <Detail id={id} />
  </section>
}

function Detail({ id }: { id?: number }) {
  const compact = useUiStore(state => state.viewMode === 'compact')
  const result = useQuery(reviewQueries.detail(id))
  if (!id) return <h1>리뷰 번호가 올바르지 않아요.</h1>
  if (result.error instanceof ApiError && result.error.status === 404) {
    return <h1>리뷰를 찾을 수 없어요.</h1>
  }
  if (!result.data) return <Loading query={result} />
  return <>
    <RefreshStatus query={result} />
    <h1>리뷰 상세</h1>
    <ReviewCard review={result.data} compact={compact} detail />
    {result.data.visibility === 'PUBLIC' && result.data.shareSlug &&
      <ShareLink key={result.data.shareSlug} slug={result.data.shareSlug} />}
    <Actions key={id} id={id} />
  </>
}

function ShareLink({ slug }: { slug: string }) {
  const [message, setMessage] = useState('')
  const address = useRef<HTMLInputElement>(null)
  const url = new URL('/share/' + slug, window.location.origin).href
  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setMessage('공유 링크를 복사했어요.')
    } catch {
      address.current?.focus()
      address.current?.select()
      setMessage('자동 복사가 차단됐어요. 선택된 주소를 직접 복사해 주세요.')
    }
  }
  return <section className="mx-auto mt-6 max-w-3xl rounded-2xl bg-surface p-5">
    <a className="underline" href={url} target="_blank" rel="noreferrer">공개 페이지 열기 ↗</a>
    <div className="mt-3 flex flex-wrap gap-3">
      <input ref={address} readOnly aria-label="공유 주소" className="min-w-0 flex-1 rounded-lg bg-white p-2"
        value={url} onFocus={e => e.target.select()} />
      <button className="rounded-lg bg-ink px-3 py-2 text-white" onClick={copy}>링크 복사</button>
    </div>
    <p role="status">{message}</p>
  </section>
}

function Actions({ id }: { id: number }) {
  const [confirm, setConfirm] = useState(false)
  const deleting = useRef(false)
  const remove = useDeleteReview(id)
  const navigate = useNavigate()
  async function destroy() {
    if (deleting.current) return
    deleting.current = true
    const session = sessionId()
    try {
      await remove.mutateAsync()
      if (session === sessionId()) await navigate({ to: '/reviews', replace: true })
    } catch {
      // The mutation error is rendered beside the confirmation controls.
    } finally {
      deleting.current = false
    }
  }
  return <div className="mx-auto mt-5 flex max-w-3xl flex-wrap items-center justify-end gap-4">
    {remove.isError && <p role="alert">{requestMessage(remove.error)}</p>}
    {confirm ? <>
      <p>이 리뷰를 삭제할까요? 되돌릴 수 없어요.</p>
      <button disabled={remove.isPending} onClick={() => setConfirm(false)}>취소</button>
      <button className="rounded-xl bg-red-900 px-4 py-2 text-white" disabled={remove.isPending}
        onClick={() => void destroy()}>{remove.isPending ? '삭제 중…' : '삭제 확인'}</button>
    </> : <>
      <Link className="rounded-xl bg-surface px-4 py-2" to="/reviews/$reviewId/edit" params={{ reviewId: String(id) }}>수정</Link>
      <button className="text-red-900" onClick={() => setConfirm(true)}>삭제</button>
    </>}
  </div>
}
