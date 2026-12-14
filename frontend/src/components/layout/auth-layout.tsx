import { Link, Outlet } from '@tanstack/react-router'

export function AuthLayout() {
  return <main className="auth-shell">
    <header>
      <Link className="brand" to="/home"><img src="/dayview.svg" alt="" /> DAYVIEW</Link>
      <p>나의 하루를 리뷰하다.</p>
      <img src="/daisy.svg" alt="" />
      <img src="/clover.svg" alt="" />
    </header>
    <section><Outlet /></section>
  </main>
}
