import Rating from './rating'

export const metadata = { title: '기록 연습' }

export default function NewPage() {
  return <section>
    <small>01　 /　 A MOMENT</small>
    <h1>오늘의 한 장면</h1>
    <p>이 순간에 별을 몇 개 주고 싶나요?</p>
    <Rating />
    <p>연습한 별점은 저장되지 않아요.</p>
  </section>
}
