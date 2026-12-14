import { useEffect, useState } from 'react'
import { protectedRequest } from '../../api/client'
import { client } from '../../api/transport'

type Source = { reviewId: number; image: string; thumbnail?: boolean } | { slug: string; image: string } | File

export function Photo({ source, alt }: { source: Source; alt: string }) {
  const file = source instanceof File ? source : null
  const shared = 'slug' in source
  const path = shared ? 'public/reviews/' + source.slug + '/images/' + source.image
    : 'reviewId' in source ? 'reviews/' + source.reviewId + '/images/' + source.image +
      (source.thumbnail ? '?thumbnail=true' : '') : ''
  const [result, setResult] = useState<{ key: File | string; url?: string }>()
  useEffect(() => {
    const signal = new AbortController()
    let url: string | undefined
    async function load() {
      try {
        const options = { signal: signal.signal }
        const blob = file ?? await (shared
          ? client.get(path, { ...options, headers: { Accept: 'image/jpeg' }, credentials: 'omit', cache: 'no-store' })
          : protectedRequest(path, { ...options, accept: 'image/jpeg' })).then(r => r.blob())
        if (signal.signal.aborted) return
        if (!blob?.size) throw new Error('Empty image')
        url = URL.createObjectURL(blob)
        setResult({ key: file ?? path, url })
      } catch {
        if (!signal.signal.aborted) setResult({ key: file ?? path })
      }
    }
    void load()
    return () => {
      signal.abort()
      if (url) URL.revokeObjectURL(url)
    }
  }, [path, shared, file])
  if (!result || result.key !== (file ?? path)) return <span className="image-loading" aria-label="사진 로딩 중" />
  return result.url ? <img src={result.url} alt={alt} /> : <small>사진을 불러오지 못했어요.</small>
}
