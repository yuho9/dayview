import { PhotoInput } from '../components/reviews/photo-input'
import { useRef, useState, type FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { ApiError, requestMessage } from '../api/errors'
import { Loading } from '../components/ui/request-state'
import { catalogQueries } from '../queries/catalog'
import { reviewQueries } from '../queries/reviews'
import { useSaveReview } from '../queries/review-mutations'
import { sessionId } from '../stores/auth-store'
import type { Review } from '../types/review'
import { isRating } from '../utils/review'
import { positiveId } from '../utils/review-search'

export function EditReviewPage({ reviewId }: { reviewId: string }) {
  const id = positiveId(reviewId)
  const result = useQuery(reviewQueries.detail(id))
  if (!id || result.error instanceof ApiError && result.error.status === 404) return <h1>리뷰를 찾을 수 없어요.</h1>
  if (!result.data) return <Loading query={result} />
  return <ReviewEditor key={id} review={result.data} />
}

const field = 'mt-2 block w-full min-w-0 rounded-xl border border-line bg-ivory p-3'
const names: Record<string, string> = {
  images: '사진', title: '제목', content: '내용', categoryId: '카테고리', rating: '별점', emotionIds: '감정',
  experiencedDate: '경험 날짜', experiencedTime: '경험 시간', visibility: '공개 범위',
}

export function ReviewEditor({ review }: { review?: Review }) {
  const navigate = useNavigate()
  const categories = useQuery(catalogQueries.categories())
  const emotions = useQuery(catalogQueries.emotions())
  const save = useSaveReview(review?.id)
  const busy = useRef(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [ratingValue, setRatingValue] = useState(review?.rating ?? 0)
  const [visibility, setVisibility] = useState(review?.visibility ?? 'PRIVATE')
  const [photos, setPhotos] = useState<(string | File)[]>(review?.images ?? [])
  const [tags, setTags] = useState(review?.emotions.map(e => e.id) ?? [])
  if (!categories.data) return <Loading query={categories} />
  if (!emotions.data) return <Loading query={emotions} />

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy.current) return
    const values = new FormData(event.currentTarget)
    const value = (key: string) => String(values.get(key) ?? '')
    const title = value('title').trim()
    const content = value('content') || null
    const rating = Number(value('rating'))
    const categoryId = Number(value('categoryId'))
    const experiencedDate = value('experiencedDate')
    const experiencedTime = value('experiencedTime') || null
    const invalid: Record<string, string> = {}
    if (!title || [...title].length > 50) invalid.title = '1~50자로 입력해 주세요.'
    if (content && [...content].length > 1000) invalid.content = '1000자 이하로 입력해 주세요.'
    if (!categoryId) invalid.categoryId = '하나를 선택해 주세요.'
    if (!isRating(rating)) invalid.rating = '1~5점 중 선택해 주세요.'
    if (!experiencedDate) invalid.experiencedDate = '날짜를 선택해 주세요.'
    setErrors(invalid)
    if (Object.keys(invalid).length || !isRating(rating)) return
    const session = sessionId()
    busy.current = true
    try {
      const keep = photos.filter(p => typeof p === 'string')
      const files = photos.filter(p => typeof p !== 'string')
      const attachments = files.length || keep.length !== (review?.images?.length ?? 0) ? {keep, files} : undefined
      const data = await save.mutateAsync({ title, content, rating, categoryId, emotionIds: tags,
        experiencedDate, experiencedTime, visibility, attachments })
      if (session === sessionId()) await navigate({ to: '/reviews/$reviewId', params: { reviewId: String(data.id) }, replace: true })
    } catch (error) {
      const fields = error instanceof ApiError ? error.problem.fields : undefined
      const uncertain = error instanceof ApiError && (error.status === 0 || error.status >= 500)
      const message = uncertain ? requestMessage(error) + ' 다시 저장하기 전에 목록을 확인해 주세요.' : requestMessage(error)
      setErrors(fields && Object.keys(fields).length ? fields : { form: message })
    } finally {
      busy.current = false
    }
  }

  return <section className="mx-auto max-w-2xl">
    <h1>{review ? '리뷰 수정' : '리뷰 작성'}</h1>
    <form onSubmit={submit}>
      <fieldset disabled={save.isPending} className="mt-6 grid w-full min-w-0 grid-cols-1 gap-5 rounded-2xl border border-line bg-paper p-4 text-sm phone:p-8">
        <label>제목<input name="title" defaultValue={review?.title} className={field} placeholder="오늘 기억하고 싶은 순간" /></label>
        <label>내용 (선택)<textarea name="content" rows={4} defaultValue={review?.content ?? ''} className={field} /></label>
        <PhotoInput review={review} value={photos} onChange={setPhotos}/>
        <div className="grid grid-cols-1 gap-4 phone:grid-cols-2">
          <fieldset><legend>별점</legend>
            <div className="mt-2 flex min-h-11 gap-1">
              {[1,2,3,4,5].map(n => <label key={n} className="cursor-pointer rounded-lg px-1 text-3xl has-focus-visible:outline">
                <input className="sr-only" type="radio" name="rating" aria-label={n+'점'} value={n}
                  checked={ratingValue === n} onChange={() => setRatingValue(n)}/>
                <span aria-hidden="true" className={ratingValue >= n ? 'text-gold' : 'text-[#bfc5b7]'}>{ratingValue >= n ? '★' : '☆'}</span>
              </label>)}
            </div>
          </fieldset>
          <label>카테고리<select name="categoryId" defaultValue={review?.category.id ?? ''} className={field}>
            <option value="">선택</option>{categories.data.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select></label>
        </div>
        <fieldset className="flex min-w-0 flex-wrap gap-2">
          <legend className="mb-2">감정 태그 (복수 선택)</legend>
          {emotions.data.map(t => <button key={t.id} type="button" aria-pressed={tags.includes(t.id)}
            className="rounded-full border border-line px-3 py-2 aria-pressed:bg-ink aria-pressed:text-white"
            onClick={() => setTags(old => old.includes(t.id) ? old.filter(id => id !== t.id) : [...old, t.id])}>{t.name}</button>)}
        </fieldset>
        <div className="grid grid-cols-1 gap-4 phone:grid-cols-2">
          <label>경험 날짜<input type="date" name="experiencedDate" min="1000-01-01" max="9999-12-31" defaultValue={review?.experiencedDate} className={field} /></label>
          <label>경험 시간 (선택)<input type="time" name="experiencedTime" defaultValue={review?.experiencedTime ?? ''} className={field} /></label>
        </div>
        <label>공개 범위
          <select className={field} name="visibility" value={visibility} aria-describedby="visibility-note"
            onChange={e => setVisibility(e.target.value === 'PUBLIC' ? 'PUBLIC' : 'PRIVATE')}>
            <option value="PRIVATE">비공개</option>
            <option value="PUBLIC">공개</option>
          </select>
        </label>
        <p id="visibility-note" className="text-sm text-sage">{visibility === 'PUBLIC'
          ? '링크를 받은 누구나 사진과 글을 로그인 없이 보고 전달할 수 있어요. 개인정보가 없는지 확인해 주세요.'
          : review?.visibility === 'PUBLIC' ? '저장하면 기존 링크가 만료돼요. 다시 공개하면 새 링크가 생겨요.' : '나만 볼 수 있어요.'}</p>
        {Object.keys(errors).length > 0 && <ul role="alert" className="text-red-800">
          {Object.entries(errors).map(([key, message]) => <li key={key}>{names[key]} {message}</li>)}
        </ul>}
        <div className="flex items-center justify-end gap-5">
          <Link to="/reviews">취소</Link>
          <button type="submit" className="rounded-xl bg-ink px-6 py-3 text-white">{save.isPending ? '저장 중…' : '저장'}</button>
        </div>
      </fieldset>
    </form>
  </section>
}
