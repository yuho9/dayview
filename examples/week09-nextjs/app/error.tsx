'use client'

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <section role="alert"><h1>기록을 불러오지 못했어요.</h1>
    <button className="pill" onClick={reset}>다시 시도</button>
  </section>
}
