import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { reviewQueries } from '../../queries/reviews'
import { Loading, RefreshStatus } from '../ui/request-state'
import { Icon } from '../ui/icon'

import { currentMonth, monthKey, pad } from '../../utils/month'

const icons = { 음식: 'fork', 물건: 'bag', 장소: 'pin', 문화: 'book', 활동: 'timeline',
  사람: 'user', 감정: 'heart', 순간: 'sun', 기타: 'star' } as const

export function MonthRecords({ small = false }: { small?: boolean }) {
  const [month, setMonth] = useState(currentMonth)
  const result = useQuery(reviewQueries.calendar(month))
  const categories = useQuery(reviewQueries.counts(month))
  const first = new Date(month + '-01T00:00:00')
  const year = first.getFullYear(), index = first.getMonth()
  const days = new Date(year, index + 1, 0).getDate()
  const total = categories.data?.reduce((sum, c) => sum + c.count, 0) ?? 0
  const move = (delta: number) => setMonth(monthKey(new Date(year, index + delta, 1)))
  const today = currentMonth() + '-' + pad(new Date().getDate())
  return <div className={small ? 'months' : 'months full'}>
    <section className="month">
      <img src="/dayview.svg" alt="" />
      <div className="month-head">
        <button disabled={month === '1000-01'} onClick={() => move(-1)} aria-label="이전 달">‹</button>
        <label>{year}년 {index+1}월<input type="month" aria-label="기록 월" min="1000-01" max="9999-12"
          value={month} onChange={e => { if (e.target.value && e.target.validity.valid) setMonth(e.target.value) }} /></label>
        <button disabled={month === '9999-12'} onClick={() => move(1)} aria-label="다음 달">›</button>
      </div>
      {!result.data ? <Loading query={result}/> : <>
        <RefreshStatus query={result}/>
        <div className="days">
          {[...'일월화수목금토'].map(day => <small key={day}>{day}</small>)}
          {Array.from({length: days}, (_, i) => {
            const date = month + '-' + pad(i+1)
            const count = result.data.find(d => d.date === date)?.count
            return <div key={date} style={{gridColumnStart: i ? undefined : first.getDay()+1}}
              className={(first.getDay()+i)%7 === 0 ? 'sunday' : ''}>
              {count ? <Link to="/reviews" search={{from:date,to:date}} aria-current={today === date ? 'date' : undefined}
                aria-label={date + ' · ' + count + '개'}>{i+1}<em>{small ? '' : count + '개'}</em></Link>
                : <span aria-current={today === date ? 'date' : undefined}>{i+1}</span>}
            </div>
          })}
        </div>
      </>}
    </section>
    <section className="breakdown">
      <img src="/clover.svg" alt=""/>
      <h2>{month === currentMonth() ? '이번 달' : index+1+'월'} 기록 {categories.data && <small>총 {total}개</small>}</h2>
      {!categories.data ? <Loading query={categories}/> : total ? categories.data.map(category =>
        <Link key={category.id} to="/reviews" search={{categoryId:category.id, from:month+'-01',to:month+'-'+days}}>
          <Icon name={icons[category.name as keyof typeof icons] ?? 'star'} size={19}/>
          <span>{category.name}</span><b>{category.count}개</b>
          <i><span style={{ width: (100*category.count/total)+'%' }}/></i>
        </Link>) : <p>이 달에는 기록이 없어요.</p>}
    </section>
  </div>
}
