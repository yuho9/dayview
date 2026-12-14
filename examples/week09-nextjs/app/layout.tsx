import type { Metadata } from 'next'
import localFont from 'next/font/local'
import Link from 'next/link'
import './style.css'

const lora = localFont({
  src: '../node_modules/@fontsource/lora/files/lora-latin-600-normal.woff2',
  weight: '600', display: 'swap',
})

export const metadata: Metadata = {
  title: { default: 'dayview. 나의 하루를 리뷰하다.', template: '%s · dayview.' },
  description: '일상의 한 장면을 별점과 감정으로 기록하는 개인 다이어리',
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="ko"><body>
    <header>
      <Link className={lora.className} href="/">dayview.</Link>
      <nav aria-label="실습 메뉴">
        <Link href="/new">기록 연습</Link>
        <Link href="/demo/1">예시</Link>
        <Link href="/login">로그인 실습</Link>
      </nav>
    </header>
    <main>{children}</main>
    <footer>DAYVIEW　 /　 APP ROUTER LAB　 ·　 09</footer>
  </body></html>
}
