import { notFound } from 'next/navigation'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: '공유 리뷰',
  robots: { index: false, follow: false },
}

type PublicReview = {
  title: string
  content: string | null
  rating: number
  category: string
  emotions: string[]
  experiencedDate: string
}

async function getReview(slug: string): Promise<PublicReview> {
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(slug)) notFound()
  const port = process.env.DAYVIEW_API_PORT ?? '8080'
  if (!/^\d{1,5}$/.test(port)) throw new Error('Invalid API port')
  const response = await fetch(`http://127.0.0.1:${port}/api/v1/public/reviews/${slug}`, {
    cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(8000),
  })
  if (response.status === 404) notFound()
  if (!response.ok) throw new Error('Public review unavailable')
  return (await response.json()).data
}

export default async function Share({ params }: { params: Promise<{ slug: string }> }) {
  const review = await getReview((await params).slug)
  return <article>
    <small>{review.experiencedDate}　 /　 {review.category}</small>
    <h1>{review.title}</h1>
    <span aria-label={review.rating + '점'}>{'★'.repeat(review.rating)}</span>
    {review.content && <p>{review.content}</p>}
    <ul>{review.emotions.map(tag => <li key={tag}>{tag}</li>)}</ul>
  </article>
}
