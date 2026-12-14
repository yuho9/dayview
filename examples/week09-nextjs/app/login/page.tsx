import LoginForm from './login-form'

export const metadata = { title: '로그인 실습', robots: { index: false } }

export default function Login() {
  return <section><small>FORM PRACTICE</small><h1>로그인 실습</h1>
    <p>실제 로그인은 진행하지 않아요. 가상의 이메일과 연습용 값만 입력해 주세요.</p>
    <LoginForm />
  </section>
}
