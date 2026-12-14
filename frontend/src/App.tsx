import { lazy, Suspense, useEffect } from 'react'
import { useAuthStore } from './stores/auth-store'
import { restore, logout } from './api/session'
import { Navigate, useRouter } from '@tanstack/react-router'
import { AuthLayout } from './components/layout/auth-layout'
import { Outlet, useLocation } from '@tanstack/react-router'

const Dashboard = lazy(() => import('./components/layout/dashboard'))

export default function App() {
  const location = useLocation()
  const { session, status, message, preserveDestination } = useAuthStore()
  const entry = /^\/(login|signup)\/?$/.test(location.pathname)
  const sharing = /^\/share\/[^/]+\/?$/.test(location.pathname)
  useEffect(() => {
    if (!sharing && status === 'initializing') void restore()
  }, [sharing, status])
  if (sharing) return <Outlet />
  if (status === 'initializing' || status === 'loggingOut') {
    return <main className="p-12 text-center" role="status">
      {status === 'loggingOut' ? '로그아웃 중…' : '로그인 상태를 확인하고 있어요…'}
    </main>
  }
  if (status === 'restoreFailed' || status === 'logoutFailed') {
    const leaving = status === 'logoutFailed'
    return <main className="mx-auto max-w-md p-8">
      <h1>{leaving ? '서버 로그아웃 실패' : '로그인 상태 확인 실패'}</h1>
      <p role="alert">{message}</p>
      {leaving && <p>이 화면의 개인 정보는 지웠지만 서버 세션이 남아 있을 수 있어요.</p>}
      <button className="mt-4 rounded-xl bg-ink p-3 text-white"
        onClick={() => void (leaving ? logout() : restore())}>다시 시도</button>
    </main>
  }
  if (status === 'anonymous') {
    return entry ? <AuthLayout /> : <Navigate to="/login" replace state={{ returnTo: preserveDestination ? location.href : undefined }} />
  }
  if (entry) {
    const target = location.state.returnTo
    const safe = typeof target === 'string'
      && /^\/(?:home|reviews(?:\/(?:new|[1-9]\d*(?:\/edit)?))?|search|calendar|timeline|mypage(?:\/edit)?)\/?(?:\?[^#]*)?$/.test(target)
    return safe ? <ReturnTo href={target} /> : <Navigate to="/home" replace />
  }
  return <Suspense fallback={<p role="status">화면을 준비하고 있어요…</p>}>
    <Dashboard key={session} />
  </Suspense>
}

function ReturnTo({ href }: { href: string }) {
  const router = useRouter()
  useEffect(() => { router.history.replace(href) }, [router, href])
  return null
}
