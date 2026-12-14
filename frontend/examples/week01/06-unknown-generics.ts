function readTitle(value: unknown): string {
  // any라면 value.trim()을 허용해 숫자 입력 시 런타임에 실패한다.
  // return value.trim() // unknown은 먼저 타입을 확인해야 한다.
  return typeof value === 'string' ? value.trim() : '제목 없음'
}

function findById<T extends { id: number }>(items: T[], id: number): T | undefined {
  return items.find(item => item.id === id)
}

const review = findById([{ id: 1, title: ' 산책 ' }], 1)
console.log(readTitle(review?.title), readTitle(42))
console.log(findById([{ id: 2, name: '행복' }], 2)?.name)
// findById([{ title: 'ID 없음' }], 1)
export {}
