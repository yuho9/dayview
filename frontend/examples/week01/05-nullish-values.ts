interface Draft {
  content?: string | null
}

function preview(draft: Draft): void {
  const text = draft.content?.trim()
  // 빈 문자열은 falsy지만 null이나 undefined는 아니다.
  console.log('?? 결과:', text ?? '미입력', 'truthy 검사:', text ? '있음' : '없음')
}

preview({})
preview({ content: null })
preview({ content: '  ' })
preview({ content: '  저녁 산책  ' })
// const title: string = null
export {}
