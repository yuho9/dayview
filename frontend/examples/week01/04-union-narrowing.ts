type Visibility = 'PRIVATE' | 'PUBLIC'
type Share =
  | { visibility: 'PRIVATE' }
  | { visibility: 'PUBLIC'; shareSlug: string }

function isVisibility(value: unknown): value is Visibility {
  return typeof value === 'string' && (value === 'PRIVATE' || value === 'PUBLIC')
}

function describeShare(review: Share): string {
  if (review.visibility === 'PUBLIC') return `공유 경로: /share/${review.shareSlug}`
  // return review.shareSlug // 비공개 분기에는 해당 속성이 없다.
  return '나만 보기'
}

console.log(['PRIVATE', 'PUBLIC', 1].filter(isVisibility))
console.log(describeShare({ visibility: 'PRIVATE' }))
console.log(describeShare({ visibility: 'PUBLIC', shareSlug: 'sample' }))
export {}
