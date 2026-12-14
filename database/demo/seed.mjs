import fs from 'node:fs'
import assert from 'node:assert/strict'

export const email = 'daisy@portfolio.invalid'
const entries = JSON.parse(
  fs.readFileSync(new URL('./entries.json', import.meta.url), 'utf8'),
)
const pad = (n) => String(n).padStart(2, '0')
export function photo(name) {
  return new Blob(
    [fs.readFileSync(new URL('./images/' + name + '.webp', import.meta.url))],
    { type: 'image/webp' },
  )
}

// Only invoked by the disposable MySQL runner. Never update or delete an existing record.
export async function seedPortfolio(base, jwt) {
  const headers = { Authorization: 'Bearer ' + jwt }
  const get = async (path) => {
    const r = await fetch(base + path, { headers })
    assert.equal(r.status, 200)
    return (await r.json()).data
  }
  assert.equal((await get('users/me')).email, email)
  const categories = await get('categories')
  const emotions = await get('emotions')
  const existing = await get('reviews?size=100')
  const seen = new Set(existing.items.map((r) => r.title))
  const now = new Date(Date.now() + 9 * 3600000)
  const year = now.getUTCFullYear(),
    month = now.getUTCMonth(),
    day = now.getUTCDate()
  const monthKey = year + '-' + pad(month + 1)
  for (const [i, entry] of entries.entries()) {
    if (seen.has(entry.title)) continue
    const date = i < 8 ? Math.max(1, day - i * 2) : -(i - 8) * 3
    const review = {
      title: entry.title,
      content: entry.content,
      rating: entry.rating,
      visibility: entry.visibility,
      categoryId: categories.find((c) => c.name === entry.category).id,
      emotionIds: entry.emotions.map(
        (name) => emotions.find((e) => e.name === name).id,
      ),
      experiencedDate: new Date(Date.UTC(year, month, date))
        .toISOString()
        .slice(0, 10),
      experiencedTime: pad(21 - (i % 12)) + ':' + pad((i * 17 + 5) % 60),
    }
    const json = JSON.stringify(review)
    let body = json
    if (entry.image) {
      body = new FormData()
      body.set('review', new Blob([json], { type: 'application/json' }))
      body.append('files', photo(entry.image), entry.image + '.webp')
    }
    const response = await fetch(
      base + (entry.image ? 'reviews/illustrated' : 'reviews'),
      {
        method: 'POST',
        headers: entry.image
          ? headers
          : { ...headers, 'Content-Type': 'application/json' },
        body,
      },
    )
    assert.equal(
      response.status,
      201,
      'seed row ' + i + ' status ' + response.status,
    )
  }
  const all = await get('reviews?size=100')
  assert.equal(all.totalElements, 42)
  assert.equal(all.items.filter((r) => r.images?.length).length, 12)
  assert.equal((await get('reviews/summary')).totalCount, 42)
  assert.equal((await get('reviews?keyword=클로버')).totalElements, 2)
  for (const endpoint of ['calendar', 'category-counts']) {
    const data = await get('reviews/' + endpoint + '?month=' + monthKey)
    assert.equal(
      data.reduce((n, item) => n + item.count, 0),
      8,
    )
  }
  console.log('portfolio: 42 reviews, 12 images, 8 this month')
}
