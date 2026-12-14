import { useMutation } from '@tanstack/react-query'
import { useRef } from 'react'
import { safeError } from '../api/errors'

// The mutation receives no variables and returns no user or credentials.
export function useCredentialMutation() {
  const pending = useRef<(() => Promise<void>) | null>(null)
  const mutation = useMutation({
    mutationFn: async () => {
      try {
        await pending.current?.()
      } catch (error) {
        throw safeError(error)
      } finally {
        pending.current = null
      }
    },
  })
  function run(task: () => Promise<void>) {
    if (pending.current) return
    pending.current = task
    return mutation.mutateAsync()
  }
  return { run, error: mutation.error, busy: mutation.isPending }
}
