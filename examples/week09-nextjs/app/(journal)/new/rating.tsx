'use client'

import { useState } from 'react'

export default function Rating() {
  const [score, setScore] = useState(0)
  return <div role="group" aria-label="별점">
    {[1, 2, 3, 4, 5].map(n =>
      <button key={n} aria-label={n + '점'} aria-pressed={score === n}
        onClick={() => setScore(n)}>{n <= score ? '★' : '☆'}</button>)}
    <output>{score ? score + '점' : '선택 전'}</output>
  </div>
}
