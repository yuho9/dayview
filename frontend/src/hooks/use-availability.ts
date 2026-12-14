import { useEffect, useRef, useState } from 'react'
import { checkAvailability, type IdentityField } from '../api/auth'
import { requestMessage } from '../api/client'

type Status = 'idle' | 'checking' | 'available' | 'duplicate' | 'failed'

export function useAvailability(field: IdentityField) {
  const active = useRef<AbortController | null>(null)
  const [status, setStatus] = useState<Status>('idle')
  const [failure, setFailure] = useState('')
  useEffect(() => () => active.current?.abort(), [])

  function reset() {
    active.current?.abort()
    setStatus('idle')
  }

  async function check(value: string) {
    active.current?.abort()
    const controller = new AbortController()
    active.current = controller
    setStatus('checking')
    try {
      const available = await checkAvailability(field, value, controller.signal)
      if (!controller.signal.aborted) setStatus(available ? 'available' : 'duplicate')
    } catch (error) {
      if (controller.signal.aborted) return
      setFailure(requestMessage(error))
      setStatus('failed')
    }
  }

  const messages = {
    idle: '', checking: '확인 중…', available: '사용할 수 있어요.',
    duplicate: '이미 사용 중이에요.', failed: failure,
  }
  return { status, message: messages[status], reset, check }
}
