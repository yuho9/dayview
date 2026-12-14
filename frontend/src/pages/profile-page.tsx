import { useRef, useState, type FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { profileQuery, useRename } from '../queries/profile'
import { Loading } from '../components/ui/request-state'
import { ApiError, requestMessage } from '../api/errors'
import { sessionId } from '../stores/auth-store'
import { nicknameError } from '../utils/signup'

export function ProfilePage() {
  const me = useQuery(profileQuery())
  if (!me.data) return <Loading query={me} />
  return <section className="mx-auto max-w-xl">
    <div className="profile"><img src="/avatar.svg" alt="" /><h1>{me.data.nickname}님의 내 정보</h1></div>
    <dl className="my-6 divide-y divide-line rounded-2xl border border-line bg-paper px-6">
      {Object.entries({ 이메일: me.data.email, 닉네임: me.data.nickname, 가입일: me.data.createdAt.slice(0, 10) })
        .map(([field, value]) => <div key={field} className="flex justify-between gap-4 py-5">
          <dt className="shrink-0 font-bold">{field}</dt><dd>{value}</dd></div>)}
    </dl>
    <Link to="/mypage/edit" className="inline-block rounded-xl bg-surface px-5 py-3">닉네임 수정</Link>
  </section>
}

export function EditProfilePage() {
  const me = useQuery(profileQuery())
  const rename = useRename()
  const saving = useRef(false)
  const navigate = useNavigate()
  const [draft, setDraft] = useState<string>()
  const [message, setMessage] = useState('')
  if (!me.data) return <Loading query={me} />
  const nickname = draft ?? me.data.nickname
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (saving.current) return
    const invalid = nicknameError(nickname)
    if (invalid) return setMessage(invalid)
    saving.current = true
    const session = sessionId()
    try {
      await rename.mutateAsync(nickname)
      if (session === sessionId()) await navigate({ to: '/mypage' })
    } catch (error) {
      setMessage(error instanceof ApiError && error.status === 409 ? '이미 사용 중인 닉네임이에요.'
        : error instanceof ApiError && error.problem.fields?.nickname || requestMessage(error))
    } finally {
      saving.current = false
    }
  }
  return <section className="mx-auto max-w-xl">
    <h1>내 정보 수정</h1>
    <form onSubmit={submit}>
      <fieldset disabled={rename.isPending} className="my-6 grid min-w-0 gap-5 rounded-2xl border border-line bg-paper p-6">
        <label>닉네임<input name="nickname" value={nickname} onChange={e => setDraft(e.target.value)}
          className="mt-2 block min-h-11 w-full rounded-xl border border-line bg-ivory px-3" /></label>
        {message && <p role="alert">{message}</p>}
        <button type="submit" className="min-h-12 rounded-xl bg-ink font-bold text-white">{rename.isPending ? '저장 중…' : '저장'}</button>
      </fieldset>
    </form>
    <Link to="/mypage" className="underline">내 정보로 돌아가기</Link>
  </section>
}
