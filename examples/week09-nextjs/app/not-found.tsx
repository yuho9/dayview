import Link from 'next/link'

export default function Missing() {
  return <section><small>404</small><h1>기록을 찾을 수 없어요.</h1>
    <p>주소가 잘못됐거나 공유가 종료됐을 수 있어요.</p>
    <Link href="/">처음으로 →</Link>
  </section>
}
