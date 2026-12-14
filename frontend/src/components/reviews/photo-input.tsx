import { useState } from 'react'
import type { Review } from '../../types/review'
import { Photo } from './photo'

export function PhotoInput({ review, value, onChange }: {
  review?: Review; value: (File | string)[]; onChange: (next: (File | string)[]) => void
}) {
  const [error, setError] = useState('')
  function append(files: FileList | null) {
    if (!files?.length) return
    const additions = Array.from(files)
    if (value.length + files.length > 3) return setError('사진은 최대 3장까지 첨부할 수 있어요.')
    if (additions.some(f => !['image/jpeg', 'image/png', 'image/webp'].includes(f.type) ||
        !f.size || f.size > 5 * 1024 * 1024)) return setError('5MB 이하의 JPEG, PNG, WebP 사진을 선택해 주세요.')
    setError('')
    onChange([...value, ...additions])
  }
  return <div>
    <p>사진 (선택) · {value.length}/3</p>
    {value.length > 0 && <div className="previews">{value.map((source, i) =>
      <figure key={typeof source === 'string' ? source : i}>
        <Photo source={typeof source === 'string' ? { reviewId: review!.id, image: source, thumbnail: true } : source}
          alt={`첨부 사진 ${i+1}`} />
        <button type="button" aria-label={`사진 ${i+1} 제거`} onClick={() => {
          onChange(value.filter((_, j) => i !== j))
          setError('')
        }}>×</button>
      </figure>)}</div>}
    <label className="drop" onDragOver={e => e.preventDefault()} onDrop={e => {
      e.preventDefault()
      if (!e.currentTarget.querySelector('input')?.matches(':disabled')) append(e.dataTransfer.files)
    }}>
      <b>＋ 사진 선택 또는 여기로 끌어오기</b>
      JPEG · PNG · WebP / 한 장당 최대 5MB
      <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" multiple
        onChange={e => { append(e.target.files); e.target.value = '' }} />
    </label>
    {error && <p role="alert" className="text-red-800">{error}</p>}
  </div>
}
