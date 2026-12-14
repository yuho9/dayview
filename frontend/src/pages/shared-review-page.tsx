import { Photo } from '../components/reviews/photo'
import { useQuery } from '@tanstack/react-query'
import { client } from '../api/transport'
import { safeError } from '../api/errors'
import { RatingDisplay } from '../components/reviews/rating-display'
import type { Rating } from '../types/review'

type SharedReview = {
  images?: string[]
  title: string
  content: string | null
  category: string
  emotions: string[]
  rating: Rating
  experiencedDate: string
}

export function SharedReviewPage({ slug }: { slug: string }) {
  const valid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(slug)
  const result = useQuery({
    queryKey: ['public-review', slug],
    enabled: valid,
    retry: false,
    gcTime: 0,
    staleTime: 0,
    queryFn: async ({ signal }) => {
      const response = await client.get('public/reviews/' + slug, {
        signal, credentials: 'omit', cache: 'no-store',
      }).json<{ data: SharedReview }>()
      return response.data
    },
  })
  const review = result.data
  const missing = !valid || (result.isError && safeError(result.error).status === 404)
  return <main className="mx-auto max-w-2xl px-5 py-12 sm:py-24">
    <title>공유 리뷰 · dayview.</title>
    <meta name="referrer" content="no-referrer" />
    <div className="brand mb-8"><img src="/dayview.svg" alt=""/>DAYVIEW</div>
    {missing ? <h1>공유 리뷰를 찾을 수 없어요.</h1>
      : result.isFetching ? <p role="status">리뷰를 불러오고 있어요…</p>
      : result.isError || !review ? <div role="alert">공유 리뷰를 불러오지 못했어요.
        <button className="ml-3 underline" onClick={() => void result.refetch()}>다시 시도</button>
      </div>
      : <article className="rounded-2xl border border-line bg-white p-6 wrap-anywhere sm:p-10">
        <p className="text-sm text-sage">{review.experiencedDate} · {review.category}</p>
        <h1>{review.title}</h1>
        <RatingDisplay title={review.title} rating={review.rating} />
        <div className="gallery">{review.images?.map(image => <Photo key={image} source={{slug,image}} alt="리뷰 사진"/>)}</div>
        {review.content && <p className="my-7 whitespace-pre-wrap leading-8">{review.content}</p>}
        <ul className="mt-5 flex flex-wrap gap-2">{review.emotions.map(name =>
          <li key={name} className="rounded-full bg-surface px-3 py-1 text-sm">{name}</li>)}</ul>
      </article>}
  </main>
}
