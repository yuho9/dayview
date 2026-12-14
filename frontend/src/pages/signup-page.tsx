import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from '@tanstack/react-router'
import { ApiError } from '../api/errors'
import { useCredentialMutation } from '../hooks/use-credential-mutation'
import { signUp } from '../api/auth'
import { requestMessage } from '../api/client'
import { useAvailability } from '../hooks/use-availability'
import { normalize, validate, type Errors, type Field, type SignupForm } from '../utils/signup'

const labels = { email: '이메일', nickname: '닉네임', password: '비밀번호', passwordConfirm: '비밀번호 확인' }
const hints = {
  email: '예시  name@example.com', nickname: '1~30자',
  password: '영문 대소문자, 숫자, 특수문자 포함 8자 이상 · UTF-8 최대 72바이트',
  passwordConfirm: '같은 비밀번호를 한 번 더 입력해 주세요.',
}
const fields = Object.keys(labels) as Field[]
const empty = { email: '', nickname: '', password: '', passwordConfirm: '' }

export function SignupPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState<SignupForm>(empty)
  const [errors, setErrors] = useState<Errors>({})
  const [notice, setNotice] = useState('')
  const [visible, setVisible] = useState(false)
  const { busy: submitting, run } = useCredentialMutation()
  const returnTo = useLocation({ select: location => location.state.returnTo })
  const active = useRef<AbortController | null>(null)
  useEffect(() => () => active.current?.abort(), [])
  const checks = { email: useAvailability('email'), nickname: useAvailability('nickname') }
  const checking = Object.values(checks).some(check => check.status === 'checking')

  function change(field: Field, value: string) {
    if (field === 'email' || field === 'nickname') checks[field].reset()
    const next = { ...form, [field]: value }
    setForm(next)
    setNotice('')
    setErrors(previous => {
      const updated = { ...previous, [field]: undefined }
      if (field === 'password' && next.passwordConfirm) updated.passwordConfirm = validate(next).passwordConfirm
      return updated
    })
  }

  function checkField(field: 'email' | 'nickname') {
    const message = validate(form)[field]
    setErrors(previous => ({ ...previous, [field]: message }))
    if (!message) void checks[field].check(normalize(form)[field])
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (active.current || checking) return
    const invalid = validate(form)
    for (const key of ['email', 'nickname'] as const) {
      if (!invalid[key] && checks[key].status !== 'available') {
        invalid[key] = checks[key].status === 'duplicate' ? '이미 사용 중이에요.' : '중복 확인을 해 주세요.'
      }
    }
    setNotice('')
    setErrors(invalid)
    const first = fields.find(field => invalid[field])
    if (first) {
      document.getElementById(first)?.focus()
      return
    }

    const controller = new AbortController()
    active.current = controller
    try {
      await run(() => signUp(normalize(form), controller.signal))
      if (controller.signal.aborted) return
      setForm(empty)
      await navigate({ to: '/login', replace: true, state: { signupComplete: true, returnTo } })
    } catch (error) {
      if (controller.signal.aborted) return
      if (error instanceof ApiError) {
        const problem = error.problem
        if (error.status === 409) {
          const key = problem?.code === 'DUPLICATE_EMAIL' ? 'email'
            : problem?.code === 'DUPLICATE_NICKNAME' ? 'nickname' : undefined
          if (key) {
            checks[key].reset()
            setErrors({ [key]: '이미 사용 중이에요. 다른 값을 입력해 주세요.' })
            return
          }
        }
        if (error.status === 400) {
          const messages: Errors = {}
          for (const field of fields) {
            const message = problem?.fields?.[field]
            if (typeof message === 'string') messages[field] = message
          }
          setErrors(messages)
          setNotice('입력한 정보를 확인해 주세요.')
          return
        }
      }
      setNotice(requestMessage(error))
    } finally {
      active.current = null
    }
  }

  return <>
    <h1 className="mt-0 text-3xl">회원가입</h1>
    <p className="mb-6 text-sm">이메일과 닉네임은 각각 중복 확인이 필요해요.</p>
    <form noValidate onSubmit={submit} aria-busy={submitting}>
      <fieldset disabled={submitting} className="grid min-w-0 gap-4">
        {fields.map(field => {
          const identity = field === 'email' || field === 'nickname'
          const check = identity ? checks[field] : undefined
          const invalid = !!errors[field] || check?.status === 'duplicate'
          return <div key={field} className="min-w-0 text-sm">
            <label className="font-bold" htmlFor={field}>{labels[field]}</label>
            <div className="mt-1 flex gap-2">
              <input id={field} name={field} value={form[field]} required
                type={identity || visible ? 'text' : 'password'}
                inputMode={field === 'email' ? 'email' : 'text'}
                autoComplete={identity ? field : 'new-password'}
                autoCapitalize="none" spellCheck={false}
                aria-invalid={invalid} aria-describedby={field + '-info'}
                className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-ivory px-3 aria-invalid:border-red-800"
                onChange={e => change(field, e.target.value)}
                onBlur={() => setErrors(old => ({ ...old, [field]: old[field] || validate(form)[field] }))} />
              {identity && <button type="button" aria-label={labels[field] + ' 중복 확인'}
                className="rounded-xl bg-surface px-3 font-bold disabled:opacity-60"
                disabled={check?.status === 'checking'} onClick={() => checkField(field)}>중복 확인</button>}
              {field === 'password' && <button type="button" aria-pressed={visible}
                className="rounded-xl bg-surface px-3" onClick={() => setVisible(!visible)}>
                {visible ? '숨기기' : '표시'}</button>}
            </div>
            <div id={field + '-info'} className="mt-1 text-xs leading-relaxed">
              <p>{hints[field]}</p>
              <p aria-live="polite" className={invalid || check?.status === 'failed' ? 'text-red-800' : 'font-bold'}>
                {errors[field] || check?.message}
              </p>
            </div>
          </div>
        })}
        {notice && <p role="alert" className="text-sm text-red-800">{notice}</p>}
        <button type="submit" disabled={submitting || checking}
          className="min-h-12 rounded-xl bg-ink font-bold text-white hover:bg-sage disabled:opacity-60">
          {submitting ? '가입 처리 중…' : '회원가입'}</button>
      </fieldset>
    </form>
    <p className="mt-5 text-center text-sm">이미 계정이 있나요? <Link to="/login" state={{ returnTo }} className="font-bold underline">로그인</Link></p>
  </>
}
