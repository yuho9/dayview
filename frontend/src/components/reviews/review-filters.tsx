import { useUiStore } from '../../stores/ui-store'
import { Icon } from '../ui/icon'
import { isRating, type ReviewFilters as Filters } from '../../utils/review'
import type { Category } from '../../types/category'

export function ReviewFilters({ filters, categories, onChange }: {
  filters: Filters
  categories: Category[]
  onChange: (next: Filters) => void
}) {
  const viewMode = useUiStore(state => state.viewMode)
  const setViewMode = useUiStore(state => state.setViewMode)
  const field = 'min-h-11 rounded-[10px] border border-line bg-paper px-1 phone:px-3 max-row:flex-1'
  return <div className="mt-7 mb-[22px] flex gap-1.5 text-[13px] phone:gap-2.5 phone:text-sm max-row:flex-wrap">
    <label className="flex min-h-11 min-w-0 items-center gap-2 rounded-[10px] border border-line bg-paper px-3 max-row:basis-full row:flex-1"><Icon name="search" />
      <input className="w-full min-w-0" type="search" aria-label="제목 또는 본문 검색" placeholder="제목 또는 본문 검색"
        value={filters.keyword ?? ''} onChange={e => onChange({ ...filters, keyword: e.target.value })} />
    </label>
    <select className={field} aria-label="별점" value={filters.rating ?? ''} onChange={e => {
      const rating = Number(e.target.value)
      onChange({ ...filters, rating: isRating(rating) ? rating : undefined })
    }}>
      <option value="">전체 별점</option>
      {[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n}점</option>)}
    </select>
    <select className={field} aria-label="카테고리" value={filters.categoryId ?? ''}
      onChange={e => onChange({ ...filters, categoryId: Number(e.target.value) || undefined })}>
      <option value="">전체 카테고리</option>
      {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
    </select>
    <div className="flex gap-0.5 rounded-[10px] border border-line bg-paper p-1">
      {(['card', 'compact'] as const).map(mode =>
        <button className="rounded-lg p-1.5 aria-pressed:bg-surface phone:p-2" key={mode} aria-pressed={viewMode === mode} aria-label={mode === 'card' ? '카드형' : '간결형'}
          onClick={() => setViewMode(mode)}><Icon name={mode === 'card' ? 'cards' : 'compact'} /></button>)}
    </div>
  </div>
}
