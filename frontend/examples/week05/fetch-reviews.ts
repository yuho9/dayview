// PowerShell: node examples/week05/fetch-reviews.ts
// Use a local Vite proxy so this exercise doesn't need database credentials.
const port = Number(process.env.DAYVIEW_PREVIEW_PORT ?? 5173)
const url = `http://127.0.0.1:${port}/api/v1/reviews?page=0&size=6`

async function fetchReviews(): Promise<{ items: unknown[]; totalElements: number }> {
  const response = await fetch(url, { signal: AbortSignal.timeout(8000) })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const payload: unknown = await response.json()
  if (!payload || typeof payload !== 'object' || !('data' in payload)) throw new Error('data 누락')
  const page = payload.data
  if (!page || typeof page !== 'object' || !('items' in page) || !Array.isArray(page.items)
    || !('totalElements' in page) || typeof page.totalElements !== 'number') {
    throw new Error('목록 응답 형식 오류')
  }
  return { items: page.items, totalElements: page.totalElements }
}

fetchReviews()
  .then(page => console.log('현재 페이지 / 전체 건수', page.items.length, page.totalElements))
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : '요청 실패')
    process.exitCode = 1
  })
