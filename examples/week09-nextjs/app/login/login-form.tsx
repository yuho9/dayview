'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export default function LoginForm() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [done, setDone] = useState(false)
  return <form autoComplete="off" onSubmit={e => {
    e.preventDefault()
    e.currentTarget.reset()
    setEmail('')
    setDone(true)
  }}>
    <label>예시 이메일<input type="email" required placeholder="demo@example.invalid"
      value={email} onChange={e => { setEmail(e.target.value); setDone(false) }} /></label>
    <label>연습용 비밀번호<input type="password" required minLength={8} autoComplete="off"
      placeholder="8자 이상" onChange={() => setDone(false)} /></label>
    <button className="pill">입력 확인</button>
    {done && <p role="status">입력 형식만 확인했어요. 전송하거나 저장하지 않았어요.</p>}
    <button type="button" onClick={() => router.push('/')}>소개로 돌아가기</button>
  </form>
}
