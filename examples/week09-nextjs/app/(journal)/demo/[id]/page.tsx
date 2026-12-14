import Link from 'next/link'
import { notFound } from 'next/navigation'
import entries from './entries.json'

export const dynamic = 'force-dynamic'
export const metadata = { title: '예시 기록' }

export default async function Demo({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const entry = entries.find(item => String(item.id) === id)
  if (!entry) notFound()
  return <article>
    <small>EXAMPLE　 /　 0{entry.id}</small>
    <h1>{entry.title}</h1>
    <span aria-label={entry.rating + '점'}>{'★'.repeat(entry.rating)}</span>
    <p>{entry.text}</p>
    <p>서버에서 조회한 실습용 예시입니다.</p>
    <Link href={entry.id === 1 ? '/demo/2' : '/demo/1'}>다른 예시 보기 →</Link>
  </article>
}
