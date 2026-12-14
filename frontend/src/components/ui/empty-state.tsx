export function EmptyState({ onReset }: { onReset: () => void }) {
  return <section className="blank"><img src="/empty.svg" alt=""/>
    <h2>조건에 맞는 리뷰가 없어요.</h2>
    <button className="mt-5 underline" onClick={onReset}>검색 조건 초기화</button>
  </section>
}
