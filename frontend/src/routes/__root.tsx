import { createRootRoute, Link } from '@tanstack/react-router'
import App from '../App'

export const Route = createRootRoute({
  component: App,
  notFoundComponent: () => <section><h1>페이지를 찾을 수 없어요.</h1><Link to="/home">홈으로</Link></section>,
})
