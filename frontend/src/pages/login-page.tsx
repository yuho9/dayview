import { useState, type FormEvent } from 'react'
import { Link, useLocation } from '@tanstack/react-router'
import { login } from '../api/session'
import { ApiError, requestMessage } from '../api/errors'
import { useCredentialMutation } from '../hooks/use-credential-mutation'
import { normalizeEmail, validateCredentials } from '../utils/signup'

declare module '@tanstack/react-router' {
  interface HistoryState {
    signupComplete?: boolean
    returnTo?: string
  }
}

export function LoginPage() {
  const { signupComplete, returnTo } = useLocation({ select: location => location.state })
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [notice, setNotice] = useState('')
  const { run, busy } = useCredentialMutation()

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    const address = normalizeEmail(email)
    const invalid = validateCredentials(address, password)
    if (invalid.email || invalid.password) {
      setNotice(invalid.email || invalid.password || '')
      return
    }
    setNotice('')
    try {
      await run(() => login(address, password))
    } catch (error) {
      setNotice(error instanceof ApiError && error.status === 401
        ? '이메일 또는 비밀번호를 확인해 주세요.' : requestMessage(error))
    }
  }

  return <>
    <h1 className="mt-0 text-3xl">로그인</h1>
    {signupComplete && <p role="status" className="my-5 rounded-xl bg-surface p-4">회원가입이 완료됐어요. 로그인해 주세요.</p>}
    <form onSubmit={submit}>
      <fieldset disabled={busy} className="my-7 grid min-w-0 gap-5 text-sm">
        <label>이메일<input name="email" inputMode="email" autoComplete="username" value={email} required
          onChange={e => setEmail(e.target.value)} className="mt-2 block min-h-11 w-full rounded-xl border border-line bg-ivory px-3" /></label>
        <label>비밀번호<input name="password" type="password" autoComplete="current-password" value={password} required
          onChange={e => setPassword(e.target.value)} className="mt-2 block min-h-11 w-full rounded-xl border border-line bg-ivory px-3" /></label>
        {notice && <p role="alert" className="text-red-800">{notice}</p>}
        <button type="submit" className="min-h-12 rounded-xl bg-ink font-bold text-white disabled:opacity-60">{busy ? '확인 중…' : '로그인'}</button>
      </fieldset>
    </form>
    <Link to="/signup" state={{ returnTo }} className="text-sm underline">회원가입</Link>
  </>
}
