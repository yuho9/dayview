export function Pagination({ page, total, onChange }: {
  page: number
  total: number
  onChange: (page: number) => void
}) {
  if (total < 2) return null
  const start = Math.max(1, Math.min(page - 2, total - 4))
  return <nav className="mt-7 flex justify-center gap-1 phone:gap-2.5 text-sm [&_button]:min-w-8 [&_button]:rounded-lg [&_button]:p-2 [&_button:disabled]:text-muted" aria-label="페이지 이동">
    <button disabled={page === 1} onClick={() => onChange(page - 1)}>이전</button>
    {Array.from({ length: Math.min(5, total) }, (_, i) => i + start).map(n =>
      <button className="aria-[current=page]:bg-sage aria-[current=page]:text-white" key={n} aria-current={page === n ? 'page' : undefined} onClick={() => onChange(n)}>{n}</button>)}
    <button disabled={page === total} onClick={() => onChange(page + 1)}>다음</button>
  </nav>
}
