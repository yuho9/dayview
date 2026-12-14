import { useQuery } from '@tanstack/react-query'
import { profileQuery } from '../../queries/profile'
import { logout } from '../../api/session'
import { useUiStore } from '../../stores/ui-store'
import { Link, useNavigate } from '@tanstack/react-router'
import { Icon } from '../ui/icon'

export function Header() {
  const me = useQuery(profileQuery())
  const reset = useUiStore(s => s.resetPreferences)
  const navigate = useNavigate()
  return <header className="mast">
    <form role="search" onSubmit={event => {
      event.preventDefault()
      const query = String(new FormData(event.currentTarget).get('keyword')).trim()
      void navigate({ to: '/search', search: { query } })
      event.currentTarget.reset()
    }}>
      <button aria-label="검색"><Icon name="search" size={22} /></button>
      <input type="search" name="keyword" aria-label="리뷰 검색" placeholder="리뷰를 검색해보세요."/>
    </form>
    <details onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false }}
      onKeyDown={e => { if (e.key === 'Escape') e.currentTarget.open = false }}>
      <summary aria-label="계정 메뉴"><img src="/avatar.svg" alt="" /><span>{me.data?.nickname}</span><b>⌄</b></summary>
      <div>
        <Link to="/mypage" onClick={e => { e.currentTarget.closest('details')!.open = false }}>마이페이지</Link>
        <button onClick={e => { reset(); e.currentTarget.closest('details')!.open = false }}>화면 설정 초기화</button>
        <button onClick={() => void logout()}>로그아웃</button>
      </div>
    </details>
  </header>
}
