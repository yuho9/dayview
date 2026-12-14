import { Outlet } from '@tanstack/react-router'
import { Sidebar } from './sidebar'
import { Header } from './header'
import { useUiStore } from '../../stores/ui-store'

export default function Dashboard() {
  const collapsed = useUiStore(state => state.sidebarCollapsed)
  return <div className={collapsed ? 'side:pl-20' : 'side:pl-[244px]'}>
    <Sidebar />
    <main className="mx-auto w-[92%] max-w-[1240px] pb-15">
      <Header />
      <Outlet />
    </main>
  </div>
}
