interface ReviewDraft {
  title: string
  content?: string
}

type Summarize = (draft: ReviewDraft) => string

const summarize: Summarize = ({ title, content }) =>
  content ? `${title} — ${content}` : title

console.log(summarize({ title: '점심', content: '따뜻한 국수' }))
console.log(summarize({ title: '산책' }))
// summarize({ content: '제목 누락' })
// Partial은 작성 중인 폼에서 일부 입력만 보관할 때 쓸 수 있다.
const draft: Partial<ReviewDraft> = { content: '제목 작성 전' }
console.log(draft.content)
export {}
