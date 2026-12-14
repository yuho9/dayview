// function label(score) { return score.toFixed(1) } // 암시적 any
// function missing(score: number): string { if (score > 0) return '평가됨' }

function averageLabel(score: number | null): string {
  // return score.toFixed(1) // null일 수 있다.
  if (score === null) return '리뷰 없음'
  return `평균 ${score.toFixed(1)}점`
}

console.log(averageLabel(null), averageLabel(4.25))
export {}
