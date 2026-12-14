import { isHTTPError, isNetworkError, isTimeoutError } from 'ky'

type Problem = { code?: string; fields?: Record<string, string> }

// Never retain ky's Request, headers or response in Query/Mutation errors.
export class ApiError extends Error {
  readonly status: number
  readonly problem: Problem
  constructor(message: string, status = 0, problem: Problem = {}) {
    super(message)
    this.status = status
    this.problem = problem
  }
}

// A failed refresh requires an explicit retry instead of another query retry cycle.
export class RefreshError extends ApiError {}

export function safeError(error: unknown): ApiError {
  if (error instanceof ApiError) return error
  if (isHTTPError(error)) {
    const status = error.response.status
    const problem = (error.data as { error?: Problem } | undefined)?.error
    const message = status === 413 ? '사진 한 장당 5MB까지 첨부할 수 있어요.'
      : status === 503 ? '현재 사진 저장을 사용할 수 없어요.'
      : status === 403 ? '보안 검증에 실패했어요. 새로고침 후 다시 시도해 주세요.'
      : status === 401 ? '인증이 필요해요.' : `서버 요청에 실패했어요. (HTTP ${status})`
    return new ApiError(message, status, problem)
  }
  if (isTimeoutError(error)) return new ApiError('응답 시간이 초과됐어요.')
  if (error instanceof SyntaxError) return new ApiError('서버 응답 형식이 올바르지 않아요.', -1)
  if (isNetworkError(error) || error instanceof TypeError) return new ApiError('네트워크 연결을 확인해 주세요.')
  return new ApiError('요청을 완료하지 못했어요.', -1)
}

export function requestMessage(error: unknown) {
  return safeError(error).message
}
