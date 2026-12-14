# WEEK 04 · 브라우저 저장소 실습

DAYVIEW를 연 뒤 개발자 도구 콘솔에서 **예제 전용 키**만 사용한다. 같은 출처는 프로토콜, 호스트, 포트가 모두 같은 주소다.

## 1. 쓰기와 읽기

```js
{
  const key = 'dayview-week04-demo'
  const settings = { viewMode: 'compact', sidebarCollapsed: false }
  const encoded = JSON.stringify(settings)
  localStorage.setItem(key, encoded)
  sessionStorage.setItem(key, encoded)
  const raw = localStorage.getItem(key)
  console.log(typeof raw, raw === null ? null : JSON.parse(raw).viewMode)
}
```

예상 출력은 string과 compact다. 저장소에는 문자열이 들어간다. 키가 없으면 getItem은 null을 반환한다. 잘못된 JSON은 파싱 시 예외가 발생하며, 파싱에 성공해도 필드 타입은 별도로 확인해야 한다.

## 2. 수명과 공유 범위

아래 코드를 원래 탭에서 새로고침한 뒤 실행한다. 이어서 같은 주소를 새 탭의 주소창에 직접 입력하고 다시 실행한다.

```js
for (const store of [localStorage, sessionStorage]) {
  console.log(store.getItem('dayview-week04-demo'))
}
```

- 같은 탭의 새로고침에서는 두 값이 유지된다.
- 같은 출처의 독립적인 새 탭에서는 localStorage만 공유한다. 탭 복제 등으로 기존 세션이 복사되는 경우가 있으므로 주소창을 사용한다.
- 일반 프로필의 localStorage는 브라우저 재실행 후에도 유지될 수 있다. sessionStorage는 탭의 페이지 세션에 속한다. 세션 복원이나 브라우저의 데이터 삭제 정책에 따라 결과가 달라질 수 있다.

## 3. 정리

원래 탭에서 실습 키만 지운다.

```js
localStorage.removeItem('dayview-week04-demo')
sessionStorage.removeItem('dayview-week04-demo')
```

실제 서비스는 dayview-ui-store에 viewMode와 sidebarCollapsed만 저장한다. 헤더의 화면 설정 초기화로 해당 키를 제거한다. 검색·페이지는 URL에 남고, 별점 변경은 메모리에만 남는다. 저장소가 차단되면 현재 화면에서만 설정을 변경할 수 있다.
