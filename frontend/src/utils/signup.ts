import type { SignUpRequest } from '../api/auth'

export type SignupForm = SignUpRequest & { passwordConfirm: string }
export type Field = keyof SignupForm
export type Errors = Partial<Record<Field, string>>

// Match Java String.strip(), including its treatment of non-breaking spaces.
function strip(value: string) {
  const space = (c: string) => /[\t-\r\p{Z}]/u.test(c) && !/[\u00a0\u2007\u202f]/u.test(c)
    || (c.charCodeAt(0) >= 28 && c.charCodeAt(0) <= 31)
  let start = 0
  let end = value.length
  while (start < end && space(value[start])) start++
  while (end > start && space(value[end - 1])) end--
  return value.slice(start, end)
}

export function normalizeEmail(email: string) {
  const address = strip(email)
  const domain = address.lastIndexOf('@') + 1
  return address.slice(0, domain) + address.slice(domain).toLowerCase()
}

export function normalize({ email, nickname, password }: SignupForm): SignUpRequest {
  return { email: normalizeEmail(email), nickname: strip(nickname), password }
}

export function nicknameError(input: string) {
  const nickname = strip(input)
  if (!nickname || [...nickname].length > 30 || /\p{Cc}/u.test(nickname)) {
    return '닉네임은 제어 문자 없이 1~30자로 입력해 주세요.'
  }
}

export function validateCredentials(email: string, password: string): Errors {
  const errors: Errors = {}
  const local = email.slice(0, email.lastIndexOf('@'))
  if (email.length > 254 || local.length > 64 || !/^[^\s@]+@[^\s@]+$/.test(email)
    || email.includes('..') || email.startsWith('.') || email.endsWith('.') || /\.@|@\./.test(email)) {
    errors.email = '올바른 이메일을 254자 이내로 입력해 주세요.'
  }
  if (new TextEncoder().encode(password).length > 72) {
    errors.password = '비밀번호는 UTF-8 기준 72바이트 이하여야 해요.'
  } else if ([...password].length < 8 || !/[A-Z]/.test(password) || !/[a-z]/.test(password)
    || !/[0-9]/.test(password) || !/[\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]/.test(password) || /[\p{Cc}\p{Cs}]/u.test(password)) {
    errors.password = '영문 대소문자, 숫자, 특수문자를 모두 포함해 8자 이상 입력해 주세요.'
  }
  return errors
}

export function validate(form: SignupForm): Errors {
  const { email, nickname, password } = normalize(form)
  const errors = validateCredentials(email, password)
  const invalidNickname = nicknameError(nickname)
  if (invalidNickname) errors.nickname = invalidNickname
  if (!form.passwordConfirm || password !== form.passwordConfirm) {
    errors.passwordConfirm = '비밀번호가 일치하지 않아요.'
  }
  return errors
}
