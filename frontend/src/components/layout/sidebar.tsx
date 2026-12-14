import { Link } from '@tanstack/react-router'
import { useUiStore } from '../../stores/ui-store'
import { Icon } from '../ui/icon'

const menu = [
  ['/home', 'home', '홈'],
  ['/reviews', 'book', '리뷰'],
  ['/calendar', 'calendar', '캘린더'],
  ['/timeline', 'timeline', '타임라인'],
  ['/search', 'search', '검색'],
] as const

export function Sidebar() {
  const collapsed = useUiStore(s => s.sidebarCollapsed)
  const toggle = useUiStore(s => s.toggleSidebar)
  return <aside className={'rail' + (collapsed ? ' mini' : '')}>
    <Link to="/home" className="brand" aria-label="DAYVIEW 홈">
      <img src="/dayview.svg" alt="" /><span>DAYVIEW</span>
    </Link>
    <nav aria-label="메인" id="main-nav">
      {menu.map(([to, icon, label]) =>
        <Link key={to} to={to} title={label} aria-label={label} activeOptions={{ includeSearch: false }}>
          <Icon name={icon} size={24} /><span>{label}</span>
        </Link>)}
    </nav>
    <footer>
      <Link to="/mypage" title="마이페이지" aria-label="마이페이지">
        <i><Icon name="user" size={22}/></i><span>마이페이지</span>
      </Link>
      <button aria-label={collapsed ? '사이드바 펼치기' : '사이드바 접기'} onClick={toggle}
        aria-controls="main-nav" aria-expanded={!collapsed}><Icon name="panel"/><span>사이드바 접기</span></button>
    </footer>
  </aside>
}
