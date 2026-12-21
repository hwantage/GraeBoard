# MD 문서 토글 기본 접힘과 상태 저장 계획

새 토글은 **접힌 상태**로 만든다. 편집자가 화살표로 바꾼 상태를 Markdown 원문에 저장한다. 같은 문서를 다시 열면 다른 기기와 다른 팀원에게도 마지막으로 저장한 상태가 보인다.

| 동작                  | 저장할 시작 태그 | 다시 열었을 때 |
| --------------------- | ---------------- | -------------- |
| 새로 만들기 또는 접기 | `<details>`      | 접힘           |
| 펼치기                | `<details open>` | 펼침           |

[HTML 표준](https://html.spec.whatwg.org/multipage/interactive-elements.html#the-details-element)과 [GitHub Markdown](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/organizing-information-with-collapsed-sections)은 `open`의 유무로 두 상태를 구분한다. `<details close>`는 현재 리치 편집기가 지원하지 않는다. [Tiptap](https://tiptap.dev/docs/editor/extensions/nodes/details#persist)도 `persist` 옵션을 켜면 문서에 상태를 저장한다. [BlockNote](https://github.com/TypeCellOS/BlockNote/blob/main/packages/core/src/blocks/ToggleWrapper/createToggleFrame.ts)는 블록 ID별로 브라우저에 기억한다. 그래보드는 기존 원문 형식을 그대로 쓸 수 있어 별도 ID나 저장소가 필요 없다.

## 구현 순서

1. [DocumentToggle.ts](../../src/documents/editor/DocumentToggle.ts)의 `toggleSchema` 기본값과 `setToggleCommand`의 생성 값을 `open: false`로 맞춘다. 슬래시 메뉴, 툴바, 블록 전환에 함께 적용한다. 기존 문서는 `parseOpen`이 읽은 값을 유지하므로 `<details open>`은 직접 접을 때까지 펼쳐진다. 일괄 변환은 하지 않는다.
2. `toggleSummaryView`에서 편집자가 화살표를 누르면 체크리스트처럼 `setNodeMarkup`으로 해당 토글의 `open`을 바꾼다. 기존 `detailsToMarkdown`과 [자동 저장](../../src/documents/DocumentEditor.tsx)을 재사용한다. 접을 때 본문 안의 커서는 제목으로 옮기고 한 번의 실행취소로 직전 상태를 복원한다.
3. 읽기 전용 사용자의 조작, 제목에서 Enter로 본문에 진입할 때의 펼침, 목차 이동에 필요한 펼침은 기존 `foldToggle`로 화면에만 적용한다. 편집자가 화살표를 누르면 화면에 보이는 상태를 기준으로 전환하고 임시 표시를 지운다. 자동으로 펼쳐진 토글을 다시 접어 원문이 그대로면 저장 요청도 생기지 않는다.

## 확인할 점

- 새 토글에 내용을 입력하고 다시 열면 접혀 있어야 한다. 화살표로 펼치고 저장한 뒤에는 새로고침과 원문·리치 전환 후에도 펼쳐져야 한다. 다시 접으면 `open`이 사라져야 한다.
- 기존 문서의 열람, 읽기 전용 조작, 목차 이동만으로 저장 요청이 발생하지 않아야 한다. 중첩 토글은 조작한 항목만 바뀌고, 상위 항목을 접어도 하위 항목의 상태가 보존돼야 한다.
- 과거 [외부 서버 부하 사례](../DEVELOPMENT_HISTORY.md)에서 편집자의 토글 조작도 문서 저장 요청을 발생시켰다. 이번에는 이 동작을 의도적으로 허용하므로 기존 700ms 자동 저장으로 연속 조작을 합치고, 최종 원문이 같으면 쓰기를 건너뛰는지 확인한다. 실제 변경은 다른 편집과 같은 이력·동기화·충돌 처리를 거친다.
- [편집기](../../tests/browser/documents/document-editor-blocks.spec.ts)와 [목차](../../tests/browser/documents/document-toc.spec.ts) 검사를 보완하고 [개발 안내의 검증 절차](../DEVELOPMENT.md#검증)를 따른다. 구현 시 [사용 안내](../USER_GUIDE.md), [개발 안내](../DEVELOPMENT.md), [데이터 형식](../DATA_FORMAT.md)의 토글 설명을 일치시킨다.
