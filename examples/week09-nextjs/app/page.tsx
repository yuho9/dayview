import Image from 'next/image'
import Link from 'next/link'

export default function Home() {
  return <section className="hero">
    <small>THE DAILY JOURNAL</small>
    <h1>나의 하루를<br />리뷰하다<span>.</span></h1>
    <p>오늘 기억하고 싶은 순간이 있나요?<br />별점과 감정으로 나만의 기록을 남겨 보세요.</p>
    <Link className="pill" href="/new">별점 매겨 보기　→</Link>
    <Image src="/hills.svg" alt="" width={780} height={310} preload unoptimized />
  </section>
}
