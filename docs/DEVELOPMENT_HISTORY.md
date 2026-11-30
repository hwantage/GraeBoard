# 그래보드 개발 변경·검증 이력

[처음으로](../README.md) · [현재 개발 안내](DEVELOPMENT.md) · [사용 안내](USER_GUIDE.md) · [운영 안내](OPERATIONS.md)

2026-10-09부터 2026-11-07까지 개발 안내에 누적된 구현·검증 기록을 분야별로 모았습니다. 각 문단의 날짜·커밋·버전·테스트 수치는 당시 기준입니다. 이후 되돌리거나 확장한 구현도 변경 경위를 확인할 수 있도록 보존했으며, 현재 기능·설정·명령의 기준은 개발·사용·운영 안내입니다. 이후의 날짜별 변경·검증 기록도 해당 분야에 추가하고, 같은 분야의 후속 기록과 함께 읽으세요.

검증 로그·스크린샷의 `docs/validation/`·`draft/` 경로는 당시 로컬 산출물입니다. Git에 포함되지 않으므로 새로 clone한 저장소에는 없을 수 있습니다. 과거 통과 건수와 측정값을 현재 커밋의 검증 결과나 운영 성능 보장으로 사용하지 않습니다.

- [초기 검증 기록](#초기-검증-기록)
- [셀 서식과 저장 성능](#셀-서식과-저장-성능)
- [에디터 선택](#에디터-선택)
- [캘린더와 부하 검증](#캘린더와-부하-검증)
- [동기화와 외부 설치](#동기화와-외부-설치)
- [색 선택](#색-선택)
- [시크릿 캘린더](#시크릿-캘린더)
- [모바일](#모바일)
- [TLS와 묶음 제목](#tls와-묶음-제목)
- [문서 편집과 리뷰 설정](#문서-편집과-리뷰-설정)
- [문서 정리](#문서-정리)

## 2026-11-30 — 외부 동기화 재개 시 공유 이력 확인

외부 단독 복구 뒤 공유 브랜치의 이력이 달라진 상태에서 재개하면 다음 동기화 때 복구 오류가 발생했다. 재개 요청에서 Git 이력을 확인한 뒤 상태를 변경하도록 수정했다. 실제 PostgreSQL과 Git 저장소를 사용하는 통합 검사에 이력이 갈라진 상태의 재개 요청과 미전송 편집 보존을 추가했다.

## 2026-11-29 — 공유가 완료된 충돌 원문 삭제

프로토콜 6에서 충돌 해결이 공유 상태에 반영되면 비교 원문과 파생 요약을 제거합니다. 기존 프로토콜 5 팀은 전환 목록과 전후 상태를 양쪽에서 검증합니다. 업무·영수증과 공유 대기 중인 충돌은 보존하며, 보관함은 전환된 팀에서 해결 필요 항목만 표시합니다. SQLite·PostgreSQL을 연결해 기존 및 새 충돌, 목록·상세, 백업 복원을 검사했습니다. 전체 해시 없이 상태 합을 게시한 외부 작업 직후에도 새 사이트가 체크포인트를 복원하도록 부모 이벤트의 상태 합을 재계산한 스냅샷과 대조합니다.

문서 자동 저장은 아직 게시되지 않은 충돌 해결 명령을 보존합니다. 같은 문서에 이어서 쓴 내용과 원문 삭제가 양쪽에 함께 반영되는지 실제 PostgreSQL·SQLite 통합 검사로 확인했습니다. 충돌 목록을 다시 불러오는 동안 다음 페이지에 있는 항목의 편집 초안도 보존합니다.

## 2026-11-28 — 외부 원본 시트의 반복 조회와 응답 전송 축소

외부 원본 시트가 셀 스트림에서 커서를 확인하는 동안 업무·초기 정보의 보완 조회를 30초에서 5분으로 늦췄습니다. 팀 스트림을 공유하는 다른 화면은 계속 자기 변경을 받고, 원본은 일정·사본·관련 없는 문서 알림을 건너뜁니다. 외부 업무 목록은 최근의 연속된 이벤트와 조회 범위를 검사해 같은 내용에 304와 새 커서를 반환합니다. 초기 정보는 사용자별 최신 결과가 일치할 때만 본문을 생략합니다. 데이터 저장 형식은 기존 버전을 사용합니다.

실제 PostgreSQL과 클라이언트 조건부 조회 집중 검사 11건, Chromium·Firefox·WebKit의 외부 조회·재연결·셀 편집 검사 66건, 프런트엔드 빌드와 Edge 빌드를 통과했습니다.

## 2026-11-28 — 모드 전환 위치 유지의 CodeRabbit 지적 반영 (#262 후속)

병합된 #262에 CodeRabbit이 남긴 두 지적(Minor)을 코드와 대조해 둘 다 반영했습니다.

- `visibleBounds`: 내부 스크롤 영역이 페이지 스크롤로 화면 위에 걸치면 스크롤 영역의 위쪽과 요소의 위쪽이 모두 음수라 보이는 영역의 위쪽이 음수가 되었습니다. 화면 밖 커서를 보이는 커서로 판단해 보던 글 대신 커서를 기준으로 삼을 수 있었습니다. 위쪽을 `0` 이상으로 제한했습니다.
- 원문 → 리치 전환 중 원격 변경: `changeMode`가 남긴 위치는 전환 시점 원문의 오프셋인데, 리치 편집기가 준비되기 전에 원격 변경이 들어오면 `initialMarkdown`만 새 원문이 되어 커서·화면 위치가 원격 변경 길이만큼 다른 글자로 갔습니다(내용 손실은 없음). `DocumentPlace`에 오프셋을 센 원문(`markdown`)을 함께 담고, 쓰는 쪽(리치 편집기 초기화, 원문 textarea 적용)에서 원문이 다르면 `placeIn`이 공유 `mapDocumentPositions`로 옮긴 뒤 씁니다. 원격 변경을 보류하는 방식은 기존 충돌 처리 흐름을 바꾸므로 택하지 않았습니다.

검증:

- `tests/browser/fixtures/rich-editor.tsx`가 쿼리로 처음 원문과 위치를 받고 저장 원문을 `body[data-markdown]`에 남기게 하고, `document-input.spec.ts`의 fixture 준비를 `serveRichEditorFixture`로 묶었습니다. 위치를 잡은 원문(`앞\n\n대상`, `대상` 앞)과 편집기가 여는 원문(앞에 문단 추가)이 다를 때 바로 입력한 글자가 `대상` 앞에 들어가는지 봅니다. 수정 전 코드에서 Chromium 실패, 수정 후 세 엔진 통과. 같은 fixture를 쓰는 기존 검사와 모드 전환 검사를 포함해 세 엔진 48건 통과.
- 화면 위로 걸친 스크롤 영역은 업무 상세·전체 페이지 배치에서 만들기 어려워 자동 검사를 더하지 않았습니다.
- #265에 대한 CodeRabbit 지적(Minor) 반영: `placeIn`이 비교 제한 초과로 `null`을 돌려주면 위치 복원과 함께 클릭 전환의 포커스 요청까지 버려 편집기에 커서가 들어가지 않았습니다. 위치 복원과 포커스를 나눠, 매핑에 실패해도 포커스 요청은 리치 편집기(`shownAt`)와 원문 textarea 모두에서 처리합니다. fixture로 비교할 수 없을 만큼 다른 원문(3만 자)을 주는 검사를 더했고, 수정 전 코드에서 Chromium 실패, 수정 후 세 엔진 통과했습니다. 관련 검사 세 엔진 51건 통과.
- `npm run check:structure`(817개 파일, 오류 0)·`check:architecture`(487개 모듈, 위반 0)·`npm run build`·`npm run build:edge` 통과, `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 1,033건 통과(실패·취소·skip 0), `tests/browser/documents/` Chromium 291건 통과·skip 1·실패 1(origin/main에서도 실패하는 `document-toc.spec.ts:380`).

## 2026-11-28 — 원문·리치 전환에서 커서와 보던 위치 유지

리치 문서에서 원문 버튼을 누르면 보던 위치와 관계없이 원문 맨 위가 열렸고, 반대도 같았습니다.

원인: 두 화면은 따로 그려집니다. 리치 본문은 감싼 패널이 스크롤하고 원문 textarea는 자체 스크롤이 있어, 전환하면 새 화면이 스크롤 0과 선택 0에서 시작했습니다. 두 화면의 위치를 이어 주는 코드가 없었습니다.

변경:

- `DocumentEditor.changeMode`가 전환 직전 위치를 Markdown 오프셋의 `DocumentPlace`(선택과, 화면 높이를 지킬 글의 오프셋·뷰포트 `top`)로 남깁니다. 커서가 보이면 커서를, 아니면 보이는 맨 위 글을 기준으로 삼습니다.
- 리치 → 원문: `editor/document-source-position.ts`의 `markdownOffsets`가 위치에 사용자 영역 문자를 넣어 편집기 직렬화기로 한 번 직렬화해 오프셋을 찾고, 원문과 다르면 `mapDocumentPosition`으로 맞춥니다. textarea가 그려진 뒤 선택을 옮기고 textarea, 그다음 감싼 스크롤 영역을 움직여 그 줄을 같은 높이에 둡니다(`document-scroll-anchor.ts`의 숨은 복사본으로 줄 높이 측정).
- 원문 → 리치: `documentPositions`가 오프셋에 표시 문자를 넣어 다시 파싱하고, 블록 구조가 같은지(`sameContent`) 확인합니다. `**`·링크 주소·코드 울타리 줄 안처럼 구조가 바뀌면, 모든 글 블록의 처음과 끝에 표시를 넣은 직렬화 한 번으로 블록(블록 사이 문법이면 더 가까운 경계)을 고르고 그 블록의 모든 위치에 표시를 넣은 직렬화 한 번으로 가장 가까운 위치를 고릅니다. 표시가 표의 정렬 공백을 바꾸므로 같은 직렬화 결과 기준으로 비교합니다. 편집기가 처음 내용을 넣는 트랜잭션에서 선택을 옮기고, 준비 후 다음 프레임에 스크롤을 맞춥니다.
- 리뷰 반영: 처음 구현은 실패한 후보마다 문서 전체를 다시 파싱하고 64KiB 이하 문서는 직렬화 이분 탐색(약 17번)을 해 큰 문서에서 전환이 멈출 수 있었습니다. 위 두 번의 직렬화로 바꿨고, 원문 쪽 맨 위 줄 찾기도 전체 글을 18번 다시 배치하던 이분 탐색에서 줄마다 span을 둔 한 번의 배치와 글자 사각형 비교로 바꿨습니다. 재리뷰에서 블록 찾기와 블록 안 위치 찾기의 두 직렬화 좌표가 표시 옆 이스케이프 차이로 어긋나는 문제와, 맨 위 줄을 원문 줄 단위로만 골라 접힌 긴 문단에서 다음 문단으로 넘어가는 문제를 찾아 각각 고쳤습니다(오프셋을 직렬화마다 따로 매핑, 접힌 줄 단위로 선택). 보이는 영역에서 고정된 탭·모드 줄·툴바를 빼도록 목차의 `pinnedHeight`를 `document-scroll-anchor.ts`로 옮겨 함께 쓰고, 여러 위치의 원문 매핑은 공유 `mapDocumentPositions`(한 번의 비교, 제한 시간 초과 시 같은 줄·열)로 바꿨습니다.
- 사용자 확인 후 반영: 위치만이 아니라 키보드 커서를 유지해 달라는 요청에 따라, 모드 토글을 마우스로 누르면 새 화면의 편집기에 포커스를 주고 커서를 옮긴 자리에 둡니다(스크롤하지 않는 포커스). Enter·Space로 누른 경우는 기존 검사대로 포커스가 토글을 따라가고, 읽기 전용·모바일 배치는 포커스를 옮기지 않습니다. 위치를 찾지 못하면 기존처럼 처음 위치로 엽니다.

검증:

- `tests/browser/documents/task-documents.spec.ts`에 여덟 검사를 추가했습니다. 긴 문서의 35번째 문단 굵은 글자 안 커서가 원문의 정확한 오프셋과 같은 높이로 옮겨지는지, 원문 커서가 리치의 같은 글자로 돌아와 그 자리에 입력되는지 봅니다. 커서가 화면 밖일 때 보던 글이 원문에 보이고 돌아와도 같은 높이인지, 원문 커서가 제목·굵은 글자 처음·굵게 기호 사이·코드·코드 울타리 줄·표 칸 링크 주소에 있을 때 리치에서 이어 쓰고 다시 원문으로 오면 입력 바로 뒤에 커서가 있는지도 봅니다.
- 처음 여덟 검사는 수정 전 코드에서 모두 실패했습니다(Chromium). 재리뷰 반영으로 두 검사를 더했습니다. 긴 문단 중간을 화면 맨 위에 두고 원문을 오가도 그 문단이 한 줄 안에서 돌아오는지(원문 줄 단위였던 직전 코드에서 39px 어긋나 실패), `R&D`·주소 자동 링크가 앞에 있는 문단의 링크 주소 안 커서가 링크 글자 끝으로 가는지(직전 코드에서 실패) 봅니다. 최종 코드에서 Chromium·Firefox·WebKit 30건 통과했습니다. 마우스 전환 뒤 원문·리치 모두 편집기가 포커스를 받아 그 자리에 바로 입력되는지도 이 검사들이 봅니다(편집기에 직접 포커스를 주지 않음). 키보드 전환의 포커스 검사를 포함한 관련 검사는 세 엔진 42건 통과, `tests/browser/documents/` 전체 Chromium 272건 통과·skip 1·실패 1(origin/main에서도 실패하는 `document-toc.spec.ts:380`). 굵게 기호 사이 커서는 가장 가까운 글자 위치(굵은 글자 앞)로, 코드 울타리 줄 커서는 더 가까운 경계(코드 첫 글자)로 기대값을 바꿨습니다.
- `tests/documents/document-merge.test.mjs`에 여러 위치를 한 번에 옮기는 `mapDocumentPositions`가 위치마다 옮긴 결과와 같은지 검사를 추가했습니다(`node --test` 4건 통과).
- `npm run check:structure`(817개 파일, 오류 0)·`check:architecture`(487개 모듈, 위반 0)·`npm run build`·`npm run build:edge` 통과.
- 통합 검증(2026-11-28): 같은 날의 문서 편집기 브랜치 6개(토글 제목·`[` 이스케이프·목록 코드 블록 Enter·모드 전환 위치·코드 블록 복사·슬래시 메뉴)를 origin/main `4f2a8d9`에 합친 `44416fc`에서 `npm run check:structure`(817개 파일, 오류 0)·`check:architecture`(487개 모듈, 위반 0)·`npm run build`·`npm run build:edge` 통과, `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 1,033건 통과(실패·취소·skip 0, 1,001초), `npx playwright test tests/browser/documents/`(Chromium·Firefox·WebKit) 876건 중 855 통과·15 skip·6 실패. 실패는 origin/main에서도 실패하는 `document-toc.spec.ts:380` 3건과, 단독 재실행에서 6건 모두 통과한 `task-documents.spec.ts`의 사본 문서 개수(Firefox·WebKit)·편집기 코드 로딩 실패(WebKit) 3건입니다. 사용자가 같은 통합본을 개발 DB 사본으로 띄운 시험 서버(4341)에서 확인했습니다. 그 뒤 사용자 요청으로 더한 키보드 커서 포커스(마지막 커밋)는 위 관련 검사 42건과 Chromium 전체 실행으로 따로 확인했습니다.

## 2026-11-28 — 슬래시 메뉴는 줄 맨 앞에서만, 목록 안에서는 하위 블록

- 계기: 글머리·번호·체크리스트 항목에서 `/`를 누르면 본문·제목 1~3·토글까지 모든 형식이 나왔고, 제목을 고르면 체크리스트 항목이 목록에서 빠져 제목으로 바뀌었습니다(`blockCommand`의 `outOfListCommand`). 또 `slashMatch`가 띄어쓰기 뒤의 `/`에서도 메뉴를 열어, 글을 쓰다 중간에 입력한 `/`로 줄 전체를 바꿀 수 있었습니다.
- 수정(사용자가 고른 안): ① `slashMatch`는 문단 처음부터 커서까지의 글이 `/`와 거르는 글자뿐일 때만 메뉴를 엽니다. 커서 뒤의 글은 있어도 되고 글 중간(띄어쓰기 뒤 포함)의 `/`는 글자로 남습니다. 표 셀 제외·Esc·거르기·키보드 처리는 그대로입니다. ② 문단이 목록 항목의 직접 자식이면 `slashMatch`가 `listItem`을 표시하고, `RichMarkdownEditor`는 글머리 목록·번호 목록·체크리스트·인용·코드 블록·Mermaid 다이어그램·표·구분선·링크만 보입니다(기존 메뉴 순서를 거름). 목록 형식은 기존 `listFormatCommand` 그대로이고 본문·제목·토글은 숨깁니다. ③ 인용·코드 블록·Mermaid·표·구분선은 새 `listItemBlockCommand`(`document-editor-commands.ts`)가 항목 안 하위 블록으로 넣습니다. `/`를 지운 문단이 비어 있고 첫 항목이 아니며 다른 자식이 없으면 빈 항목을 지우고 앞 항목 끝(하위 목록 뒤)에 붙이고, 그 밖에는 커서 문단 바로 뒤(하위 목록 앞)에 넣고 문단 글을 유지합니다. 블록 삽입·항목 삭제·`spread` 변경은 한 트랜잭션에 `closeHistory`로 묶어 실행취소 한 번으로 되돌립니다. ④ 목록 밖(최상위·인용·토글 내용)의 메뉴와 툴바 **문단 / 블록**·블록 손잡이 **전환**은 바뀌지 않습니다. 손잡이 메뉴가 `slashItems`의 `run`을 쓰므로 목록용 항목은 별도 배열(`listItemSlashItems`)로 만들고 `setBlock`에 명령 팩토리를 넘깁니다. Mermaid 예시 소스는 `MERMAID_EXAMPLE` 상수로 두 경로가 함께 씁니다.
- 스스로 정한 동작: 커서는 새 블록의 첫 글 끝으로 갑니다(코드 블록 안, Mermaid 예시 소스 끝, 인용 문단, 표 첫 칸). 구분선은 글을 쓸 곳이 없어 커서가 `/`를 입력한 줄에 남고, 빈 항목도 지우지 않고 구분선 아래 다음 항목 줄로 남깁니다. 지우면 커서를 둘 곳이 다음 항목 첫머리나 목록 밖뿐이기 때문입니다. 목록의 첫 항목이 비어 있으면 빈 줄을 남기고 그 아래에 넣습니다(`* <br />` 다음 블록, 다시 열어도 같은 구조).
- Markdown 보존: Milkdown은 tight 항목의 하위 블록을 빈 줄 없이 이어 씁니다(구분선은 remark 기본 `***`). 이 저장소의 remark·remark-gfm으로 tight/loose 항목에 각 블록을 넣어 직렬화·재파싱해 보니 코드 울타리·`***`·인용·표는 항목 문단 바로 뒤에서 모두 같은 구조로 읽혔지만, 하위 목록 바로 뒤의 표는 하위 항목 문단의 lazy continuation으로 붙었습니다. 같은 방법으로 인용 뒤 문단은 인용 문단에(lazy continuation), 표 뒤 문단은 표 행으로, 이어진 인용 둘은 한 인용으로 읽히고, 토글의 닫는 `</details>` 뒤 코드 울타리·`***`는 HTML 블록에 붙는 것을 확인했습니다. 그래서 인용·표나 토글 바로 뒤에 넣는 블록은 받는 항목의 `spread`를 켜고(`keepsTight`, `liftItemOutOfList`의 선례), 자기 줄에서 시작하고 끝나는 코드 울타리·구분선은 tight를 유지합니다. 입력 규칙(`- `)으로 만든 항목은 Milkdown 기본값이 `spread: true`라 코드 블록도 빈 줄로 나뉩니다. 저장 형식·DB 변경은 없습니다.
- 테스트: `document-editor-blocks.spec.ts`의 "/ 메뉴는 입력한 글자로…"는 띄어쓰기 뒤·글 뒤의 `/표`가 메뉴를 열지 않고, 거를 항목이 없는 `/glm`은 줄 맨 앞에서 확인하며, 뒤에 글이 있는 줄 맨 앞의 `/`가 17개 메뉴를 열고 제목 1이 줄 전체를 바꾸는지 확인하도록 고쳤습니다. 새 검사 "목록 항목 줄 맨 앞의 / 메뉴는…"은 글머리·번호·체크리스트 항목의 9개 메뉴, `/제목` 미표시, 항목 글 뒤 `/` 미표시, 체크리스트 → 글머리 목록 전환의 저장 Markdown, 최상위 인용의 17개 메뉴를 확인합니다. 블록 5종 각각의 검사 "/ 메뉴로 목록 항목 아래에 넣은 …"은 빈 항목(앞 항목 아래)과 글이 있는 항목(줄 아래·하위 목록 위) 두 경우에서 항목 안 블록 순서, 실행취소 한 번의 복원과 재실행, 입력한 글자로 본 커서 위치(Mermaid는 소스 끝 커서), 정확한 저장 Markdown, 다시 열었을 때 원문 유지 안내 없음·같은 구조·같은 원문을 확인합니다(글머리·번호·체크리스트 목록에 나눠 배치). `document-block-handle.spec.ts`의 하위 항목 전환 검사는 `/인용` 대신 툴바 **문단 / 블록**의 인용으로 같은 전환을 확인합니다.
- 검증: `npm run check:structure`(815개 파일, 오류 0, 기존 검토 안내 39건)·`npm run check:architecture`(485개 모듈, 위반 0)·`npm run build`·`npm run build:edge` 통과. 브라우저는 `E2E_PORT=4382 npx playwright test tests/browser/documents/ --project=<엔진>`을 엔진별로 차례로 실행했습니다(엔진당 270건 수집). Chromium 268 통과·1 실패·1 skip, Firefox 261 통과·1 실패·8 skip, WebKit 263 통과·1 실패·6 skip. 실패 1건은 세 엔진 모두 `document-toc.spec.ts:380`(메모 전체 페이지 주소에서 리치 편집기를 찾지 못함, 481행)이며, 단독 재실행에서도 같고 `origin/main` `4f2a8d9`를 별도 worktree에서 빌드해 같은 검사를 돌려도 세 엔진 모두 같은 줄에서 실패하는 기존 실패입니다. 바뀐 `document-editor-blocks.spec.ts`를 `origin/main` 빌드에 돌리면 Chromium에서 고친 검사 1건과 새 검사 6건이 실패하고(띄어쓰기 뒤 `/표`가 메뉴를 염, 목록 메뉴 17개, 블록이 항목 밖으로 빠짐) 이 브랜치에서는 통과합니다. 전체 `npm test`는 이 작업에서 실행하지 않았습니다.

## 2026-11-28 — 코드 블록 복사 버튼

- 요청(2026-11-28, 사용자): MD 문서의 코드 블록을 복사하는 기능. 복사 버튼은 마우스를 올렸을 때 오른쪽 위에 보이게 하기.
- 변경: `documentCodeBlockView`가 코드 블록(`pre`)과 Mermaid 블록(`.document-mermaid`)의 오른쪽 위에 **코드 복사** 버튼을 둡니다. 이미지·토글 NodeView와 같은 `iconButton`(`DocumentImageView.ts`)을 쓰고, 아이콘은 lucide Copy·Check와 같은 경로를 `iconButton`에서 분리한 `lineIcon`으로 그립니다. 누르면 그 노드의 현재 `textContent`(Mermaid는 소스)를 기존 `copyToClipboard`로 복사하고, 링크 주소 복사와 같은 편집기 토스트로 **코드를 복사했습니다.** 또는 **코드를 복사하지 못했습니다. 다시 시도해 주세요.**를 알립니다. 토스트 상태는 `useDocumentLinkActions`의 `notify(message, failed)`로 묶어 `copyLink`도 같은 함수를 씁니다. 성공하면 버튼 아이콘이 1.5초 동안 체크로 바뀝니다.
- 편집기와의 관계: 버튼은 NodeView DOM에만 있습니다(`contentEditable=false`, `user-select: none`). mousedown을 막아 커서·편집기 포커스가 그대로이고, `stopEvent`로 ProseMirror가 버튼 이벤트를 처리하지 않으며 아이콘 교체는 `ignoreMutation`이 무시합니다. 트랜잭션을 만들지 않아 실행취소 기록과 저장 본문이 바뀌지 않습니다. 스키마에 없으므로 편집기 복사(클립보드 직렬화)와 HTML·PDF·Markdown 다운로드(`DOMSerializer`)에도 들어가지 않습니다. Mermaid 미리보기 클릭, 코드 블록 선택 표시, WebKit 여러 줄 입력 처리는 그대로입니다.
- 표시: 블록 hover와 키보드 초점(`:focus-visible`)에서 보이고, 터치 화면(`@media (hover: none)`)에서는 항상 보이며 인쇄(`@media print`)에서는 숨깁니다. 캘린더 어두운 테마는 이미지 도구와 같은 목록(`calendar.css`)으로 배경·글자색을 맞춥니다. 읽기 전용·발표 보기도 같은 NodeView를 씁니다.
- 기존 검사 수정: Mermaid 블록 안에 버튼 아이콘 SVG가 함께 있어 `document-mermaid.spec.ts`의 다이어그램 선택자(`.document-mermaid svg`)를 `.document-mermaid-preview > svg`로 좁혔습니다. `document-input.spec.ts`의 읽기 전용 Tab 검사는 버튼이 탭 정지점인 환경(Chromium·Firefox, macOS WebKit은 기본 설정에서 버튼을 건너뜀)에서 다이어그램의 복사 버튼에 먼저 초점이 가므로, 버튼이 보이는지 확인한 뒤 한 번 더 Tab합니다.
- 저장 형식·API: 바꾸지 않았습니다.
- 검사 추가: `document-input.spec.ts`에 ① 마우스를 올리기 전 숨김·올린 뒤 표시·블록 오른쪽 위 위치, 누르면 코드 텍스트만 복사·토스트, 실행취소 비활성·저장 본문 불변·커서 위치에 그대로 입력, 편집기 복사(⌘/Ctrl+C)에 버튼 없음, Mermaid 소스 복사(소스는 열리지 않음), 인쇄 매체에서 숨김 ② 발표 모드(읽기 전용) 복사와 클립보드 거절 시 실패 토스트를 추가했습니다. `document-download.spec.ts`의 HTML 검사에 `<button` 없음을 더했습니다.
- 검증: `npm run check:structure`(815개, 오류 0) · `npm run check:architecture`(485개 모듈, 위반 0) · `npm run build` · `npm run build:edge` 통과. `E2E_PORT=4381 npx playwright test tests/browser/documents/`(798건, 55.9분): Chromium 264 통과·1 실패·1 건너뜀, Firefox 256 통과·2 실패·8 건너뜀, WebKit 257 통과·3 실패·6 건너뜀(합계 777 통과·6 실패·15 건너뜀, 건너뜀은 엔진 조건부 `test.skip`). 실패를 단독으로 다시 실행해 `task-documents.spec.ts:2385`(Firefox·WebKit 시간 초과)와 `:1100`(WebKit `ECONNRESET`)은 통과했고, `document-toc.spec.ts:380`(메모 카드 리치 편집기를 찾지 못함, 481행)은 세 엔진 모두 같은 줄에서 실패했으며 origin/main `4f2a8d9` 빌드에서도 같은 줄에서 세 엔진 모두 실패했습니다. 새 검사와 고친 읽기 전용 Tab 검사는 세 엔진 9건 통과. 화면 확인은 밝은 테마 코드·Mermaid hover, 복사 뒤 체크 아이콘·토스트, 캘린더 어두운 테마, 390px 터치 에뮬레이션(Chromium `isMobile`, 항상 표시), 읽기 전용 Tab 초점(Chromium·Firefox는 버튼에 초점과 표시, WebKit은 건너뜀)입니다. 전체 `npm test`는 이 작업에서 실행하지 않았습니다.

## 2026-11-28 — 목록 항목 안 코드 블록의 Enter

목록 항목 안에 들여쓴 코드 블록(`- 항목` 아래 두 칸 들여쓴 ```` ``` ````)에서 한 줄을 쓰고 Enter를 누르면 코드 블록을 빠져나와 여러 줄을 쓸 수 없었습니다.

원인: Milkdown 목록 키맵의 Enter(`splitListItem`)가 ProseMirror 기본 키맵의 코드 줄바꿈(`newlineInCode`)보다 먼저 실행됩니다. `splitListItem`은 커서의 부모의 부모가 목록 항목이면 블록 종류를 보지 않고 항목을 나누므로, 목록 항목의 뒤쪽 블록(`paragraph block*`)인 코드 블록이 둘로 갈리고 커서 뒤 코드가 새 항목의 문단이 되었습니다. 목록 밖 코드 블록은 목록 키맵이 실패해 기본 키맵으로 넘어가므로 문제가 없었습니다.

변경(`src/documents/editor/DocumentInputRules.ts`): `documentInputKeydown`에서 수식키 없는 Enter·Shift+Enter가 코드 블록 안이면 `newlineInCode`로 줄바꿈을 넣습니다. 편집기 속성의 `handleKeyDown`은 플러그인 키맵보다 먼저 실행되므로 목록·토글·인용 안 어디서든 같은 동작입니다. 코드 울타리 Enter(`fenceEnter`)는 Shift 없는 Enter에서 그대로 확인합니다. 코드 블록 뒤로 나가는 ⌘/Ctrl+Enter(`exitCode`)·방향키는 바꾸지 않았습니다.

검증:

- `tests/browser/documents/document-input.spec.ts`에 글머리·번호·체크리스트 항목 안 코드 블록에서 Enter·Shift+Enter로 세 줄을 쓰고 항목이 하나로 남는지, 저장한 Markdown의 들여쓴 세 줄, ⌘/Ctrl+Enter가 같은 항목 안 코드 블록 아래 문단으로 나가는지를 추가했습니다. 수정 전 코드(빌드 후 Chromium)에서는 세 검사 모두 항목이 2개가 되어 실패했고, 수정 후 Chromium·Firefox·WebKit 9건 통과했습니다.
- `E2E_PORT=4383 npx playwright test tests/browser/documents/`(Chromium·Firefox·WebKit): 801건 중 778 통과, 8 실패, 15 skip(56.9분, 다른 브라우저 검사 2개와 동시 실행). 실패 중 `document-toc.spec.ts:380`(일정 문서와 메모 카드 목차) 3건은 origin/main `4f2a8d9` 빌드에서도 Chromium에서 같은 위치로 실패하는 기존 실패입니다. 나머지 5건(`task-documents.spec.ts`의 2385·3959·1100·3276행, Firefox·WebKit)은 같은 소스로 단독 재실행해 10건 모두 통과했습니다.

## 2026-11-28 — 저장한 Markdown의 `[`는 필요할 때만 이스케이프

리치 문서의 `[공통]`이 원문에서 `\[공통]`으로, 직접 입력한 `\[공통]`은 `\\\[공통]`으로 보였습니다. 다른 Markdown 편집기는 입력한 그대로 둡니다.

원인:

- 리치 편집은 저장마다 문서 트리에서 Markdown 전체를 새로 씁니다. mdast-util-to-markdown 2.2.0은 글 속 `[`가 링크·참조·정의를 시작할 수 있다며 문맥과 관계없이 모두 `\[`로 쓰고, `[` 앞의 역슬래시도 `\\`로 씁니다. `\[`는 CommonMark의 정상 이스케이프라 화면은 같았지만 원문과 복사한 글이 지저분했습니다.
- 함께 찾은 결함: Milkdown의 `text` 핸들러는 `*`·`_`·`\` 없이 공백으로 끝나는 글을 이스케이프 없이 그대로 씁니다. Backspace로 되돌린 `1. `이나 끝에 공백이 있는 `[a](b) `는 다시 열면 번호 목록·링크가 되었습니다.

변경(`src/documents/editor/document-markdown.ts`의 `configureTextEscapes`, DB 변경 지침에 따라 사용자 승인):

- `root` 핸들러에서 문서 트리를 한 번 훑어 문단·제목·표 칸·토글 제목 단위로 판단합니다. 링크·이미지·참조 노드를 중립 문자 하나로 바꾼 블록 글(코드·HTML 포함)에 `](`·`][`가 있거나, `[`로 시작하는 문단·토글 제목에 `]:`가 있거나(정의 이름은 여러 줄일 수 있음), 줄바꿈 뒤 `[`로 시작하는 줄 안에 `]:`가 있거나(각주 정의는 문단 중간 줄에서도 시작), 목록 항목 첫 문단이 `[ ]`·`[x]`로 시작하면 기존 이스케이프를 유지합니다. 나머지 블록의 글자 노드만 `state.unsafe`에서 `[` 규칙을 빼고 직렬화합니다. 링크 글자 안은 기존 이스케이프를 유지합니다.
- 같은 `text` 래퍼가 끝 공백을 떼어 앞 글자는 일반 경로로 이스케이프하고 공백만 그대로 붙입니다.
- 저장·변환 보존 검사·클립보드 Markdown이 같은 직렬화기를 씁니다. 일괄 변환은 없습니다. 리치 편집은 저장마다 문서 전체를 다시 쓰므로 다음 저장에서 문서 안의 필요 없는 `\[`가 모두 `[`로 바뀝니다. 이전 버전 화면은 다시 `\[`로 쓰므로 사내·외부 서버를 함께 업데이트해야 같은 문서를 양쪽에서 고칠 때 대괄호 줄이 번갈아 바뀌며 겹치는 수정이 충돌 화면이 되는 일을 피합니다. 토글 제목 직렬화가 이스케이프를 하도록 고친 `fix/toggle-title-markdown` 위에 쌓았습니다.

검증:

- `tests/browser/documents/task-documents.spec.ts`에 다섯 검사를 추가했습니다. 기존 이스케이프로 저장된 15가지 줄(링크·참조·정의·체크리스트·각주·표·제목·링크 옆 대괄호)을 편집해 정확한 저장 원문과 다시 연 화면·복사한 Markdown을 비교합니다. 공백으로 끝나는 `[a](b) `·되돌린 `1. `이 다시 열어도 링크·목록이 아닌지, 대괄호·역슬래시를 섞은 31줄을 입력해 다시 열어도 같은 글인지, 토글 제목의 `**[소식]**`은 그대로·`[a]: b`는 이스케이프되는지 봅니다. 원문의 소프트 줄바꿈 뒤 `\[^1]: 출처`, Shift+Enter 뒤 입력한 `[^2]: 다른 출처`, Shift+Enter로 두 줄에 걸쳐 입력한 `[참고`·`자료]: 링크`가 역슬래시를 유지해 정의가 되지 않는지 봅니다(리뷰에서 찾은 결함 두 건, 각 수정 전 규칙에서 Chromium 실패 확인). 기존 두 검사(복사한 일반 텍스트, 닫는 태그 없는 토글)의 기대 원문을 바꿨습니다.
- 수정 전 코드에서 앞의 두 새 검사가 실패했고(Chromium), 수정 후 새 검사 네 개와 기존 대괄호·토글 검사 네 개(`document-editor-blocks.spec.ts`의 닫는 태그 없는 토글과 토글 제목 두 검사 포함)가 Chromium·Firefox·WebKit 24건 모두 통과했습니다.
- 통합 검증(2026-11-28): 같은 날의 문서 편집기 브랜치 6개(토글 제목·`[` 이스케이프·목록 코드 블록 Enter·모드 전환 위치·코드 블록 복사·슬래시 메뉴)를 origin/main `4f2a8d9`에 합친 `44416fc`에서 `npm run check:structure`(817개 파일, 오류 0)·`check:architecture`(487개 모듈, 위반 0)·`npm run build`·`npm run build:edge` 통과, `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 1,033건 통과(실패·취소·skip 0, 1,001초), `npx playwright test tests/browser/documents/`(Chromium·Firefox·WebKit) 876건 중 855 통과·15 skip·6 실패. 실패는 origin/main에서도 실패하는 `document-toc.spec.ts:380` 3건과, 단독 재실행에서 6건 모두 통과한 `task-documents.spec.ts`의 사본 문서 개수(Firefox·WebKit)·편집기 코드 로딩 실패(WebKit) 3건입니다. 사용자가 같은 통합본을 개발 DB 사본으로 띄운 시험 서버(4341)에서 확인했습니다.
- 영향 측정(사용자 요청): 저장 직렬화 시간은 18KB 3.2→3.5ms, 64KB 9.8→11.5ms, 256KB 39.8→46.4ms(약 11% 증가, 같은 로직의 Node 벤치마크). 운영 스냅샷인 개발 DB 사본의 비어 있지 않은 문서 2,335개 중 `\[`가 있는 문서는 418개, 한 문서의 `\[`는 최대 69개이고 실제로 빠지는 것은 최대 10개였습니다. 이 문서들로 동시 편집 병합(`mergeDocument`)을 재면 모두 2ms 안에 성공했습니다. 64KB 이상이면서 `\[` 수백 개가 빠지는 합성 문서에서는 문자 비교가 50ms 제한을 넘어 두 사람이 동시에 입력할 때 충돌 안내(입력 보존)가 뜰 수 있으나, 해당하는 실제 문서는 없었습니다. 동기화는 문서 본문 전체를 문서 단위로 주고받으므로 전송량·충돌 판정은 다른 편집과 같습니다.

## 2026-11-28 — 번호·기호로 시작하는 토글 제목

`<summary><h2>10. 참고</h2></summary>`처럼 토글 제목이 번호·기호로 시작하는 문서가 리치 편집으로 열리지 않고 "HTML·각주·참조 링크 등은 Markdown 원문에서 편집하세요" 안내와 함께 원문 전용이 되었습니다. 사용자 문서(합성 재현만 검사에 포함)에서 제목만 `참고`로 바꾸면 문서 전체가 리치로 열렸습니다. 링크가 없는 문서라 열린 PR #110(파일 경로 링크 허용)과는 관계가 없습니다.

원인:

- `parseSummary`는 제목을 한 줄짜리 Markdown 문서로 따로 파싱해 문단 하나일 때만 토글로 묶습니다. `10. 참고`는 10부터 시작하는 번호 목록이 되므로 `<details>`가 html 노드로 남고 `checkMarkdown`이 리치 편집을 막았습니다.
- 이 원문은 리치 편집이 만들었습니다. `detailsToMarkdown`이 제목을 `phrasing` 구성에 들어가지 않은 채 앞뒤를 `>`·`<`로 두고 직렬화해 줄 맨 앞(`10.`·`-`·`#`·`>`)과 글 속(`*`·`[`·`<`) 이스케이프가 전혀 없었습니다. 원문에서 `10\. 참고`로 고쳐도 다음 저장이 `10. 참고`로 되돌려 변환 보존 검사에서 막혔습니다.

변경(`src/documents/editor/DocumentToggle.ts`, DB 변경 지침에 따라 사용자 승인):

- 제목을 `phrasing` 안에서 앞뒤를 줄바꿈으로 둔 문단 줄처럼 직렬화해 `10\. 참고`·`\- 항목`·`\*별\*`·`\[a]\(b)`로 씁니다. 이 형태는 이전 버전도 같은 제목으로 읽습니다.
- 한 문단으로 파싱되지 않는 기존 제목은 `literalStart`가 앞 공백을 지우고 맨 앞 번호의 `.`/`)` 또는 `#`·`>`·`+`·`-`·`*`·`_`·`` ` ``·`~`·`[` 앞에 역슬래시를 붙여 다시 파싱합니다. HTML로 시작하는 제목은 그대로 원문 전용입니다. 일괄 변환은 하지 않고 리치 편집의 다음 저장에서 이스케이프한 형태로 바뀝니다.

검증:

- `tests/browser/documents/document-editor-blocks.spec.ts`에 두 검사를 추가했습니다. 이스케이프 없이 저장된 `<h2>10. 참고</h2>`·`- 항목`·`# 해시`·`> 인용`·`[a]: b` 제목 다섯 토글이 안내 없이 리치로 열리고, 편집 후 이스케이프한 제목으로 저장되며 다시 열어도 같은 제목인지 봅니다. 토글 제목에 입력한 ` *별* [a](b) <i></summary>끝`이 `\*별\* \[a]\(b) \<i>\</summary>끝`으로 저장되고 다시 열어도 강조·링크 없이 글자로 남는지 봅니다. 수정 전 코드에서는 두 검사 모두 실패했고(Chromium), 수정 후 Chromium·Firefox·WebKit 6건 통과했습니다. 최종 커밋에서 `document-editor-blocks.spec.ts`의 토글 검사 전체(기존 포함 6개)가 세 엔진 18건 통과했습니다.
- 사용자 문서(`draft/mdsample/problem.txt`, 저장소 미포함)를 수정 후 빌드에 저장해 리치 편집이 안내 없이 열리는 것을 확인했습니다.
- `npm run check:structure`(815개 파일, 오류 0)·`check:architecture`(485개 모듈, 위반 0)·`npm run build`·`npm run build:edge` 통과.
- 통합 검증(2026-11-28): 같은 날의 문서 편집기 브랜치 6개(토글 제목·`[` 이스케이프·목록 코드 블록 Enter·모드 전환 위치·코드 블록 복사·슬래시 메뉴)를 origin/main `4f2a8d9`에 합친 `44416fc`에서 `npm run check:structure`(817개 파일, 오류 0)·`check:architecture`(487개 모듈, 위반 0)·`npm run build`·`npm run build:edge` 통과, `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 1,033건 통과(실패·취소·skip 0, 1,001초), `npx playwright test tests/browser/documents/`(Chromium·Firefox·WebKit) 876건 중 855 통과·15 skip·6 실패. 실패는 origin/main에서도 실패하는 `document-toc.spec.ts:380` 3건과, 단독 재실행에서 6건 모두 통과한 `task-documents.spec.ts`의 사본 문서 개수(Firefox·WebKit)·편집기 코드 로딩 실패(WebKit) 3건입니다. 사용자가 같은 통합본을 개발 DB 사본으로 띄운 시험 서버(4341)에서 확인했습니다.

## 2026-11-26 — 원본 화면에서 저장 중에도 셀 편집

- 계기: 원본 화면에서 셀을 고친 뒤 저장이 끝나기 전에 다른 셀을 고치면 "앞선 변경을 저장 중입니다" 안내와 함께 막혔고, 2026-11-26에도 같은 현상이 확인됐습니다. 개발 외부 사이트는 DB가 싱가포르(`ap-southeast-1`)라 서식 저장이 3~4초 걸려 자주 드러나고, 운영 외부 DB는 서울(`ap-northeast-2`)이라 짧지만 연달아 고치면 여전히 걸립니다. 사본 화면은 이미 저장 중 입력을 쌓아 이어 보냈습니다. 2026-11-14에 같은 기능을 로컬 브랜치(`feat/edit-while-saving`)로 만들었다가 보류했고, 최신 main에서 새 브랜치로 다시 구현했습니다.
- 수정: 셀 값·서식·붙여넣기·지우기를 저장 중에도 받아 대기열에 쌓습니다(`useSheetOperations`). 요청은 변경을 만든 순간 **작성자가 본 화면**으로 만듭니다. 각 요청이 기대하는 셀 버전·공통 서식 revision·행 갱신 시각은 앞선 **자기** 저장이 바꾸기 전 값이 작성자가 본 값과 같을 때만 그 저장 결과로 옮겨 갑니다(`src/sheet/cell-save-queue.js`의 `enqueue`·`rebase`·`request`). 따라서 그사이 다른 사람이 저장한 변경은 그대로 충돌로 잡힙니다. 셀 편집창은 열 때 본 버전을 같은 방식으로 따라가므로(`watch`), 편집 중에 내 저장이 끝나도 내 입력끼리 충돌하지 않습니다.
- 서버: 셀·공통 서식 저장 응답에 바꾼 업무의 저장 전 `updatedAt`(`previousUpdatedAt`)을 더했습니다(`server/db.mjs`의 `previousStamps`, `sqlite-tasks.mjs`·`formatting.mjs`, 외부는 `postgres-tasks.mjs`). 11-14 구현은 이 값이 없어 화면이 가진 업무시각과 비교했으므로, 내 셀 저장보다 먼저 다른 사람이 같은 행을 바꾸고 그 변경이 아직 실시간으로 도착하지 않았으면 대기 중인 행 서식이 그 변경을 덮어쓸 수 있었습니다(독립 리뷰 지적). 이제 저장 전 시각이 본 시각과 다르면 옮기지 않아 서버가 거절합니다. 외부의 PostgreSQL 조회는 늘지 않습니다(`touch`가 같은 행을 세션 캐시로 읽음). 저장 형식은 그대로입니다: 이 값은 `operations.response`·`site_operations.response`에 저장하지 않으므로 같은 operation ID의 재시도 응답에는 없고, 그때 화면은 기대값을 옮기지 않아 뒤의 행 서식이 충돌로 남을 수 있습니다. 옛 서버의 응답도 이 값이 없어 같은 동작입니다(배포 워크플로는 API인 Supabase Edge를 화면보다 먼저 올립니다).
- 다른 팀 사본 열기: 문서 창의 "사본에서 열기"가 다른 팀 사본이면 팀을 바로 바꾸는데, 팀이 바뀌면 기다리던 변경을 버립니다. 셀 입력·저장 중·저장 실패가 있으면 창을 닫은 뒤 "현재 셀 입력과 저장을 마친 뒤 전환해 주세요."로 멈춥니다(같은 팀 사본 전환의 `prepareCopySwitch`와 같은 문구).
- 화면: 저장을 기다리는 변경은 바로 보입니다(`project`: 값·셀 서식·공통 서식 규칙, 셀 버전은 그 변경이 기대하는 값). 툴바 토글·서식 복사·업무 표시 잠금도 이 화면을 기준으로 합니다. 저장이 실패하면 뒤의 변경은 재시도가 성공하거나 입력 취소할 때까지 기다립니다. "입력 취소"는 실패한 입력과 그 뒤에 기다리던 변경을 함께 버립니다(뒤 변경은 앞 변경을 반영한 화면에서 만들어졌으므로, 보내면 버린 내용이 실려 저장됨). "내 변경 다시 적용"은 실패한 변경만 덮어쓰고, 그 위에 만든 변경은 원래 본 버전을 유지해 충돌로 남깁니다. 실패 창의 버튼은 요청을 보내거나 재시도를 준비하는 동안에만 막습니다. 원본의 일반 배경색 안내는 자기 칠하기의 저장 기록에 묶습니다(`token`, 사본은 초안 기록에 바로 묶이므로 쓰지 않음). 팀 접근을 잃으면 기다리던 변경은 보내지 않고 버립니다.
- 그대로 둔 것: 행 추가·삭제·이동, 실행취소·재실행, 연도·화면 이동, 로그아웃, 업무 상세 속성 저장은 저장이 끝난 뒤에만 됩니다. 반대로 행 명령·상세 속성 저장, 서식 실행취소·재실행이 진행 중일 때는 셀 변경을 이전처럼 받지 않습니다(`isRowPending`). 서식 실행취소·재실행은 기록된 상태로 되돌리므로 결과 전에는 화면에 미리 그릴 수 없어, 그 뒤에 만든 변경이 되돌리기 전 서식을 셀 고유 서식으로 저장할 수 있었습니다(Fable 리뷰 지적). DB 스키마·저장 형식은 바꾸지 않았습니다.
- 리뷰: 독립 리뷰 2회와 Fable 5.2(xhigh) 리뷰를 반영했습니다. 1차는 행 갱신 시각 흡수(→ `previousUpdatedAt`과 "바꾸기 전 값이 본 값과 같을 때만 옮김" 규칙)와 다른 팀 사본 열기의 대기 변경 유실, 2차는 미리보기 계산 범위, Fable 리뷰는 사본에서 일반 배경색 안내의 "업무 표시로 바꾸기"가 비활성으로 남던 문제(토큰은 원본에만), 서식 실행취소·재실행 뒤에 만든 변경이 되돌리기 전 서식을 저장하던 문제(그동안 셀 변경 거절), 오래된 문서 문구, 테스트 공백을 지적했습니다.
- CodeRabbit 리뷰(3건, #257 병합 뒤 후속 PR에서 모두 반영): ① 원본의 일반 배경색 안내가 칠하기를 대기열에 넣은 순간부터 8초를 세어, 앞선 저장이 길면 **업무 표시로 바꾸기**를 한 번도 누르지 못하고 사라질 수 있었습니다. `token`이 남아 있는 동안은 시간을 재지 않고, 저장 결과가 오면 그때부터 셉니다. ② 셀 편집창이 열린 채 실패 창의 "입력 취소·최신 내용 보기"를 누르면 편집창 때문에 `useTaskData`가 조회를 막아 최신 업무를 불러오지 못했습니다. 편집 중인 입력도 버린 변경 위에서 만들어졌으므로 대기 변경과 같이 버리고(확인 창에 함께 표시) 편집창을 닫은 뒤 불러옵니다. ③ 같은 팀 사본으로 전환할 때 사본을 받는 동안 원본 셀을 고치면 그 저장이 진행 중인 채 사본이 열렸습니다. 사본을 받은 뒤 셀 입력·저장 상태를 다시 확인합니다(`cellWorkNotice`, 다른 팀 사본 열기·`prepareCopySwitch`와 공유). 세 경우의 브라우저 검사를 더했고, 수정 전 코드에서는 모두 실패합니다.
- 검증: `npm test` 1,032건 통과(`tests/sheet/cell-save-queue.test.mjs` 11건, SQLite·PostgreSQL 응답의 `previousUpdatedAt`과 재시도 응답 검사 포함, 재시도 응답 비교는 `tests/support/cell-batch-replay-helper.mjs`). `npm run build`·`npm run build:edge`·`check:structure`·`check:architecture` 통과. 브라우저: Chromium 전체 881건 중 863 통과·1 건너뜀·17 실패, 실패 17건을 리뷰 반영 빌드로 다시 실행해 8건 통과(전체 실행 부하), 남은 9건(`monthly-calendar:175`·`:1586`, `document-toc:380`, `color-picker:486`, `mobile:356`·`:482`·`:1604`, `sheet-format-memo:158`, `team-sync-indicator:313`)은 main `30b51a8`에서도 같은 방식으로 실패. 리뷰 반영 뒤 관련 파일(`edit-while-saving`·`sheet-format-memo`·`workspace`·`insights`·`selection-copy-undo`·`sheet-clone-editing`·`sheet-sync`) Chromium 228 통과·1 실패(`sheet-format-memo:158`), `edit-while-saving`·`sheet-format-memo` Firefox·WebKit 46 통과·2 실패(같은 검사, main에서도 실패). `edit-while-saving.spec.ts` 12건에 같은 행의 셀 입력·행 서식 순서 2건, 다른 사람의 같은 행 변경 충돌, 서식 실행취소 저장 중 거절을 더했고, `insights.spec.ts`에 사본의 업무 표시로 바꾸기를 더했습니다. CodeRabbit 반영 뒤 관련 파일 Chromium 231 통과·1 실패(`sheet-format-memo:158`, main에서도 실패), 새 검사를 포함한 `edit-while-saving`·`insights` Firefox·WebKit 62 통과.

## 2026-11-26 — 슬라이드 보관 정리를 자료의 revision 수와 무관하게 (#253)

팀 자료는 현재와 직전 10개 revision의 내용을 보관하고, 팀의 어느 자료의 보관 중인 revision도 쓰지 않는 내용(파일·객체와 그 썸네일)을 지웁니다. 이 정리가 자료를 저장할수록 느려졌습니다.

원인:

- 두 저장소의 `replace()`는 저장마다 그 자료의 보관 범위 밖 revision **전부**의 내용 해시를 읽어 `#prune`에 넘겼습니다. revision 행은 지우지 않으므로(같은 요청 ID의 재응답에 씀) N번 저장한 자료는 저장마다 N−11개 내용을 다시 정리했고, 그 대부분은 오래전에 지운 내용이었습니다.
- 외부 `#prune`은 내용마다 팀 단위 잠금 트랜잭션을 하나씩 열었습니다. 외부는 트랜잭션마다 연결을 새로 열고 연결 확인 3문장을 실행합니다. 지울 내용마다 R2 삭제 요청도 1 + 그리기 버전 수만큼 보냈고, 저장 응답은 이 전부를 기다렸습니다.
- 사내 `#prune`은 내용마다 동기 SQLite 조회 1번과 `rmSync` 1 + 그리기 버전 수를 요청 스레드에서 실행했습니다.
- 받은 버전의 반영(`syncApply`)은 revision을 올리면서도 정리하지 않았습니다. 상대 사이트에서만 편집하는 자료는 받은 내용이 모두 남았고, 이 사이트에서 그 자료를 저장할 때에야 위의 전체 재정리로 지워졌습니다.

변경(`server/storage/slides/sqlite-slide-files.mjs`, `worker/storage/slides/postgres-slide-files.mjs`):

- 두 저장소에 `#expired(…, fileId, revision)`를 두었습니다. 자료가 그 revision이 되면서 보관 범위를 벗어난 revision 하나(`revision − 11`)와 그 앞 `SLIDE_PRUNE_LOOKBACK`(2)개 revision의 내용 해시만 읽습니다. 변경 한 번의 후보는 최대 3개입니다.
- 앞 2개를 다시 보는 것은 끝내지 못한 정리(삭제 실패, 인스턴스 종료, 재시작)를 그 자료의 다음 변경이 마치던 기존 성질을 그 범위 안에서 유지하기 위해서입니다. 다시 보는 revision 하나마다 변경 한 번에 보관 여부 확인 1번과 삭제 요청 1 + 그리기 버전 수(현재 2, 외부는 R2 요청)가 늘어납니다. 2는 정리를 한 번 놓치고 다음 변경의 재시도까지 놓친 경우를 덮습니다.
- `syncApply`가 내용을 바꿔 revision을 올리면 저장과 같은 후보를 커밋 뒤에 정리합니다.
- 외부 `#prune`은 후보 전체를 팀 단위 잠금 트랜잭션 하나에서 처리합니다. `#unkept` 한 문장으로 지울 내용을 정하고, 잠금을 쥔 채 지웁니다. 저장(`#ensureBlob`)과 썸네일 저장이 같은 잠금을 기다리므로 잠금의 역할은 그대로입니다. 내용 하나의 삭제가 실패해도 나머지 내용은 이어서 지웁니다(이전에는 트랜잭션이 따로여서 그랬음). 후보가 없으면 트랜잭션을 열지 않습니다. 썸네일 저장의 보관 여부 확인도 같은 `#unkept` 문장을 씁니다(문장 수 같음).
- R2 삭제 요청은 묶지 않았습니다. Edge는 gateway에 객체 하나씩 `DELETE`를 보내므로, 묶으려면 gateway 변경과 배포가 필요합니다.
- 바꾸지 않은 것: 보관 규칙(팀의 어느 자료든 보관 중인 revision이 쓰는 내용은 지우지 않음), 커밋 뒤에만 지우는 순서, revision 행·스키마·색인·저장 형식, 사내의 동기 구간 규칙(보관 여부 확인과 삭제 사이에 `await` 없음), 내용과 함께 모든 그리기 버전의 썸네일을 지우는 것.

정리가 일어나는 곳:

| 지점 | 변경 전 | 변경 후 |
| --- | --- | --- |
| 사내·외부 `replace`(저장) | 그 자료의 보관 범위 밖 revision 전부(N−11개) | 벗어난 revision 1개 + 앞 2개 |
| 사내·외부 `syncApply`(받은 버전이 내용을 바꿀 때) | 정리 없음. 다음 저장의 전체 재정리에 의존 | 저장과 같음 |
| `syncApply`의 충돌 사본 | 없음. 같은 내용을 가리키는 새 자료(revision 1)가 생길 뿐 | 같음 |
| 자료 삭제(`remove`, 받은 삭제) | 없음. 표시만 하고 내용은 보관 | 같음 |
| 썸네일 저장 | 쓰는 사이 보관 범위를 벗어난 내용이면 그 썸네일 하나만 지움(사내) 또는 저장하지 않음(외부) | 같음 |
| 사내 `removeTeam` | 팀 폴더 전체 삭제(`#prune` 아님) | 같음 |

스스로 정리되지 않는 것(변경 전에는 그 자료의 다음 저장이 지웠음):

- 내용을 밀어낸 변경과 그 뒤 두 번의 변경에서 연속으로 정리가 실패한 내용.
- 이 변경 전에 받은 버전이 밀어낸 내용 중, 배포 시점에 이미 그 자료의 되돌아보는 범위를 지난 것.
- 둘 다 어떤 revision도 쓰지 않는 파일·객체로 남아 용량만 차지합니다. 저장된 목록(사내 `blobs/`·`thumbnails/`, 외부 R2 `slides/<팀 ID>/`)을 보관 중인 revision과 대조해 지우는 도구가 있어야 지워지며, 이번에는 만들지 않았습니다. 409로 거절된 저장이 먼저 써 둔 바이트처럼 어떤 revision 행에도 없는 내용은 변경 전에도 정리 대상이 아니었습니다.

측정(2026-11-26, 커밋하지 않은 임시 스크립트. 저장소 메서드를 직접 호출하고, 오래전에 지워진 지난 revision 행을 SQL로 채운 뒤 revision N을 만드는 변경 한 번을 셈. 외부는 실제 PostgreSQL과 라우트가 쓰는 연결 방식, 메모리 R2):

| 외부, 변경 한 번 | SQL 문장 | 트랜잭션 | 연결 | R2 요청(그중 삭제) |
| --- | --- | --- | --- | --- |
| 저장, 변경 전 revision 15 / 50 / 200 | 44 / 289 / 1,339 | 5 / 40 / 190 | 6 / 41 / 191 | 11(8) / 81(78) / 381(378) |
| 저장, 변경 후 15 / 50 / 200 | 23 | 2 | 3 | 9(6) |
| 받은 버전, 변경 전 15 / 50 / 200 | 13 | 1 | 1 | 3(0), 정리 없음 |
| 받은 버전, 변경 후 15 / 50 / 200 | 21 | 2 | 2 | 9(6) |

| 사내, 변경 한 번 | SQL 문장 | 파일 삭제 호출 |
| --- | --- | --- |
| 저장, 변경 전 revision 15 / 50 / 200 | 13 / 48 / 198 | 8 / 78 / 378 |
| 저장, 변경 후 15 / 50 / 200 | 12 | 6 |
| 받은 버전, 변경 전 15 / 50 / 200 | 9 | 0, 정리 없음 |
| 받은 버전, 변경 후 15 / 50 / 200 | 13 | 6 |

- 변경 후 저장의 R2 삭제 6건 중 4건은 되돌아보는 2개 내용의 것이고, 평소에는 이미 없는 객체입니다.
- 받기만 하는 자료를 revision 30까지 받은 뒤 남은 내용: 두 저장소 모두 변경 전 30개, 변경 후 11개(보관 대상).

검증(2026-11-26, `SLIDE_FILES_DIR`은 임시 경로):

- `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin node --test --test-concurrency=1 tests/slides/*.test.mjs`: 하위 검사를 포함해 133건 통과, 실패 0, 건너뜀 0.
- 새 검사 `tests/slides/slide-file-prune-contract.test.mjs`: 한 벌의 계약 4건을 사내·외부 저장소에 각각 실행합니다. 저장과 받은 버전의 작업량이 revision 15와 60에서 같음(삭제 호출 6), 보관 범위를 벗어난 내용과 썸네일 삭제 및 다른 자료·같은 자료의 보관 중인 revision이 쓰는 내용 유지, 받은 버전만으로 밀려난 내용의 삭제, 삭제가 한 번 실패한 정리를 다음 저장이 마침과 연속 3번 실패한 내용이 남는 한계.
- 변경 전 코드에 새 검사를 실행(`SLIDE_PRUNE_LOOKBACK`만 검사 파일 안에 정의): 두 저장소 모두 작업량·받은 버전·실패한 정리 3건이 실패하고(상위 포함 8건), 동작이 바뀌지 않은 내용 유지·삭제 1건은 통과했습니다.
- `node --test tests/tooling/storage-import-boundaries.test.mjs` 2건 통과, `npm run check:structure`(811 파일, 오류 0, 검토 알림 38), `npm run check:architecture`(484 모듈, 위반 0), `npm run build:edge`, 변경한 코드 파일의 `npx prettier --check`, `git diff --check` 통과.
- 실행하지 않은 것: 실제 Cloudflare gateway·R2와 Supabase Edge에서의 확인.

전체 검증(2026-11-26, 커밋 `cb79f00`, #254 브랜치 위): `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 1,020건 통과(실패·취소·skip 0), `npm run check:structure`·`check:architecture`·`npm run build`·`npm run build:edge` 통과. `tests/browser/slides` 브라우저 검사를 Chromium·Firefox·WebKit에서 실행해 114건 통과. 실제 Cloudflare gateway·R2·Supabase Edge에서는 확인하지 않았다.

## 2026-11-26 — 슬라이드 카드 썸네일을 사이트 저장소에 보관 (#238)

목록 카드의 썸네일은 서버 프로세스의 메모리(256개·6MB)에만 있었습니다. 사내 서버를 재시작하거나 외부 Edge 인스턴스가 바뀌면 모든 카드가 `image: null`을 받아, 브라우저가 카드마다 자료 전체(최대 25MiB)를 내려받아 다시 그렸습니다.

소유자가 2026-11-26에 이 저장 추가를 승인했습니다([DB 변경 지침](DATABASE_CHANGES.md)). 승인 범위는 사이트별 썸네일 파일·객체의 추가이며 SQLite·PostgreSQL 스키마, 저장소 형식 버전, migration, 백업 형식은 바꾸지 않았습니다.

저장 위치와 형식:

| 사이트 | 위치 | 내용 |
| --- | --- | --- |
| 사내 | `SLIDE_FILES_DIR/thumbnails/<팀 ID>/<내용 SHA-256>.v<그리기 버전>.thumbnail` | JPEG 바이트. 빈 캔버스는 `0x00` 한 바이트 |
| 외부 | 팀 R2 버킷 `slides/<팀 ID>/<내용 SHA-256>.v<그리기 버전>.thumbnail` | 같음 |

- 그리기 버전은 `SLIDE_THUMBNAIL_VERSION`(현재 1, `shared/slides/slide-file-rules.js`)입니다. 카드 그리기 코드가 결과를 바꿀 때 1 올리면 모든 카드를 한 번씩 다시 그립니다. 편집기 빌드 ID는 쓰지 않았습니다(편집기 갱신마다 바뀜).
- 빈 캔버스를 길이 0으로 두지 않은 것은 외부 gateway가 빈 본문의 업로드를 받지 않기 때문입니다. JPEG는 `0xFF`로 시작하므로 `0x00` 한 바이트와 섞이지 않고, 두 사이트가 같은 바이트를 씁니다.
- 조회는 메모리를 먼저 보고 없으면 저장소를 읽어 기억합니다. 저장은 저장소가 먼저이고 저장소가 돌려준 실제로 남은 그림을 메모리에 둡니다. 같은 이름은 덮어쓰지 않습니다(먼저 저장된 그림이 남음).
- 저장소 오류: `GET`은 `image: null`, `PUT`은 성공 응답과 메모리 보관으로 답합니다. 저장 도입 전과 같은 동작으로 물러나므로 썸네일 때문에 다른 기능이 실패하지 않습니다.
- 삭제: 내용이 보관 범위(현재와 직전 10개 revision)를 벗어나 파일을 지우는 `#prune`에서 그 내용의 썸네일을 1부터 현재까지 모든 그리기 버전에서 지웁니다. 사내 `removeTeam`은 팀 폴더를 지웁니다. 외부에서 팀 등록을 지워도 R2 객체를 보존하는 기존 동작은 그대로입니다.
- 외부 gateway(`worker/gateway.mjs`)의 객체 이름 허용 목록에 `<SHA-256>.v<번호>.thumbnail`(160KiB 이하)을 더했습니다. Edge는 gateway를 거쳐 R2에 닿으므로 이 이름을 받지 않으면 저장할 수 없습니다. 따라서 외부 배포에는 Edge 함수와 gateway Worker가 모두 필요하고, gateway가 이전 버전인 동안에는 위의 오류 처리로 이전처럼 동작합니다.
- 동기화하지 않고 백업에 담지 않습니다. 사내 백업은 DB 사본이 참조하는 `blobs/`만, 외부 백업은 행이 참조하는 `.canvaslide` 객체만 읽으므로 두 도구를 고치지 않았습니다. 사내 복구는 대상 폴더가 비어 있어야 하므로 `thumbnails/`만 남은 폴더도 거절합니다. 외부 복구의 대상 검사(`checkSlideTarget`)는 행만 보므로 대상 버킷에 남은 썸네일은 검사에 걸리지도, 바뀌지도 않습니다. 남은 썸네일은 이름이 내용 해시와 그리기 버전이어서 같은 내용에만 쓰입니다.

겹치는 요청(사내, 비동기 IO):

| 겹침 | 처리 |
| --- | --- |
| 썸네일 쓰기와 그 내용의 정리 | 파일을 제자리에 둔 뒤 `await` 없이 보관 여부를 다시 조회. 정리가 먼저였으면 방금 둔 파일을 지우고 409, 나중이면 정리가 그 파일을 지움 |
| 썸네일 쓰기와 팀 영구 삭제 | 같은 지점에서 `teamExists`를 확인해 `removeTeam`을 다시 실행. 폴더가 지워져 `rename`이 실패한 경우도 같은 확인으로 끝남 |
| 같은 내용의 썸네일 쓰기 두 번 | 첫 요청의 쓰기 promise를 함께 기다림. 저장된 썸네일은 다시 쓰지 않음 |

외부는 썸네일 저장과 정리가 모두 팀 단위 잠금 트랜잭션 안에서 실행되어 순서가 정해집니다.

외부 요청 비용(검사 fixture의 실측, `tests/slides/slide-file-external-contract.test.mjs`): 썸네일 `GET`의 SQL 문장 수는 자료 메타데이터 조회와 같은 14개로 변경 전후가 같습니다. R2 요청은 메모리에 있으면 0, 없으면 `get` 1번입니다(변경 전 0). `PUT`은 SQL 21개(변경 전은 조회와 같은 경로여서 14, 늘어난 7은 잠금 트랜잭션의 연결 확인 3 + `BEGIN`·잠금·조회·`COMMIT`)와 R2 `get`+`put`입니다. 저장마다 지난 revision 내용을 모두 다시 정리하는 기존 `#prune`은 내용마다 R2 삭제 요청이 1 → 1 + 그리기 버전 수로 늘었습니다.

검증(2026-11-26, Node 테스트는 `SLIDE_FILES_DIR`을 임시 경로로 지정):

- `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin node --test --test-concurrency=1 tests/slides/*.test.mjs tests/site/edge-gateway.test.mjs tests/tooling/storage-import-boundaries.test.mjs`: 하위 검사를 포함해 119건 통과, 실패 0, 건너뜀 0.
- 새 검사: 한 벌의 저장소 계약 6건을 사내·외부 저장소에 각각 실행(재시작 뒤 조회, 빈 캔버스, 먼저 쓴 그림 유지와 동시 `PUT`, 409·403·400이 아무것도 저장하지 않음, 보관 범위 밖 내용의 모든 그리기 버전 삭제와 다른 버전의 그림 미조회, 저장소 오류), 사내 팀 삭제, 사내·외부 HTTP 경로의 재시작·인스턴스 교체와 외부 요청 수, 사내 겹침 4건, gateway 객체 이름, 사내·외부 백업·복구 검사의 썸네일 제외 확인.
- 변경 전 코드에 새 검사만 실행: 사내 재시작 뒤 조회, 외부 인스턴스 교체 뒤 조회, 팀 삭제의 썸네일 폴더 확인이 실패했습니다. 새 export나 저장소 메서드를 쓰는 검사(계약·겹침·gateway 파일, 백업 fixture)는 불러오기나 준비 단계에서 실패합니다.
- 겹침 검사의 유효성: 제자리에 둔 뒤의 재확인을 빼면 겹침 3건이, 쓰기 공유를 빼면 동시 `PUT` 2건이 실패하는 것을 확인하고 되돌렸습니다.
- `npm run check:structure`(806 파일, 오류 0, 기존과 같은 검토 알림 38), `npm run check:architecture`(482 모듈, 위반 0), `npm run build:edge`, 변경한 코드 파일의 `npx prettier --check`, `git diff --check` 통과.
- 실행하지 않은 것: 실제 Cloudflare gateway·R2와 Supabase Edge에서의 확인.

전체 검증(2026-11-26, main `0df7815`를 합친 커밋 `5ab9203`): `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 1,010건 통과(실패·취소·skip 0), `npm run check:structure`·`check:architecture`·`npm run build`·`npm run build:edge` 통과. `tests/browser/slides`·`document-links` 브라우저 검사를 Chromium·Firefox·WebKit에서 실행해 201건 통과. 실제 Cloudflare gateway·R2·Supabase Edge에서는 확인하지 않았습니다.

## 2026-11-25 — 슬라이드 게시에서 조각 한도를 다 쓴 뒤의 내용 읽기 제거 (#234)

- 원인: `syncSlideFiles`의 게시 반복문은 한 실행이 올릴 수 있는 조각 수(외부 4개, 사내 64개)를 다 쓴 뒤에도 내용이 바뀐 나머지 자료마다 `syncReadContent`와 `slideChunks`를 실행했다. 한도가 없으면 조각을 하나도 올릴 수 없는데도 외부는 자료 전체를 R2에서 내려받아 전체와 조각별 SHA-256을 다시 계산했다. 25MB 자료 10개가 기다리면 16MiB만 올릴 수 있는 1분 실행마다 약 250MB를 읽고 해시했다. 사내는 같은 읽기와 해시를 요청 스레드에서 실행했다.
- 변경: 조각 한도가 남지 않으면 내용을 읽어야 하는 자료는 읽지 않고 `pending`으로 세어 다음 실행으로 넘긴다. 내용이 그대로인 이름 변경·삭제는 전과 같이 한도와 관계없이 그 실행에서 게시한다. 작은 자료부터 게시하는 순서와 브랜치 형식·저장소 계약·DB 스키마는 그대로이며 조각 해시를 저장하지 않는다. 매 실행의 첫 내용 자료는 한도 전체를 가지고 읽으므로 새 저장이 이어지지 않는 한 기다리는 자료는 실행을 거듭하면 모두 게시된다. 조각이 이미 모두 브랜치에 있는 자료는 읽기 전에는 알 수 없어, 앞선 자료가 한도를 다 쓴 실행에서는 게시되지 않고 한도가 남은 실행까지 기다린다.
- 검증: `tests/support/slide-sync-fixture.mjs`의 계약 검사에 회귀 1건을 추가해 사내 SQLite끼리와 사내 SQLite·외부 PostgreSQL 조합에서 각각 실행한다. 조각 한도 2개로 내용 변경 3건·새 2조각 자료 2건·이름 변경 1건·삭제 1건을 게시하며 실행별 `syncReadContent` 호출이 2·2·2·1·0건인지, 첫 실행에서 이름 변경·삭제가 게시되는지, 다섯 실행 뒤 받는 쪽의 목록과 바이트가 같은지 확인한다. 수정 전 코드에서는 두 조합 모두 첫 실행이 5건을 읽어 실패했다(2건 중 실패 2). 수정 후 `tests/slides/slide-file-sync.test.mjs`·`slide-file-sync-external.test.mjs`·`slide-file-storage-contract.test.mjs`·`slide-file-external-contract.test.mjs`를 실제 PostgreSQL 17로 실행해 53건 통과(실패·취소·skip 0). `check:structure`(804개 파일, 오류 0)·`check:architecture`(482개 모듈, 위반 0)·`build:edge` 통과. 이어 같은 커밋에서 `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 964건 통과(실패·취소·skip 0), `npm run build`·`npm run build:edge` 통과. 화면 변경이 없어 브라우저 검사는 실행하지 않았다.

## 2026-11-25 — 변화 없는 슬라이드 동기화 실행의 비용 줄이기 (#240)

슬라이드 동기화는 사내 서버와 외부 Cron이 활성 팀마다 1분에 한 번 실행합니다. 대부분은 받을 것도 올릴 것도 없는 실행인데, 그 한 번이 필요 이상으로 비쌌습니다.

- 사내: `GitCliTransport.readHead`가 `git ls-remote`로 head를 읽은 뒤, 사내 clone이 이미 그 커밋에 있어도 항상 `git fetch`를 실행했습니다(원격 연결 2회).
- 외부: 변화 없는 실행 한 번이 PostgreSQL 왕복 12회(슬라이드를 쓴 적 없는 팀은 7회)였습니다. 연결 상태 읽기 3회(트랜잭션 열기·조회·COMMIT), GitHub 대기 시각 읽기 3회, 이미 있는 행에 매번 쓰기 트랜잭션을 여는 `syncState` 5회(BEGIN·잠금·`INSERT … DO NOTHING`·SELECT·COMMIT), 게시할 것이 있는지 보려고 삭제된 자료까지 팀의 모든 행을 조각 목록과 함께 읽어 파싱하는 `syncFiles` 1회입니다.

사용자가 보는 동작, DB 스키마·인덱스, 저장 형식, 브랜치 형식은 바꾸지 않았습니다. 받기·게시·충돌·분기 검출(`SlideBranchDiverged`)·커서 전진·lease와 대기 시각 판정·팀당 한 번 실행·GitHub ref 조건부 요청도 그대로입니다.

1. `readHead`는 clone의 `refs/remotes/origin/<브랜치>`가 `ls-remote`가 알려 준 커밋에 있으면 fetch하지 않습니다(`fetchedHead`, `rev-parse --verify --quiet …^{commit}`). ref가 없거나 clone에 없는 커밋을 가리키면 이전처럼 받습니다.
2. 외부 `syncTeamSlides`는 연결 상태(`mode`·lease)와 GitHub 대기 시각을 읽기 전용 트랜잭션을 여는 왕복(`first`)에서 함께 읽습니다(6회 → 2회).
3. 두 저장소의 `syncState`는 먼저 읽고 행이 없을 때만 만듭니다. 외부는 5회 → 1회, 사내는 쓰기 잠금(`BEGIN IMMEDIATE`) 없이 SELECT 한 번입니다. 팀의 첫 실행만 읽기 뒤에 기존 트랜잭션을 거칩니다.
4. 게시할 것이 있는지의 판정에는 두 저장소가 `syncFiles(teamId, { chunks: false })`로 조각 목록(`shared_chunks`)을 읽지도 파싱하지도 않은 같은 목록을 줍니다. 판정 규칙 `slideFileDirty`는 그대로 `syncSlideFiles`에만 있고 SQL로 옮기지 않았습니다.

| 변화 없는 실행 한 번 | 이전 | 이후 |
| --- | --- | --- |
| 사내, 슬라이드를 쓰는 팀 | Git 명령 2개(`ls-remote`·`fetch`), 원격 연결 2회. 저장소 쓰기 트랜잭션 1회 | Git 명령 2개(`ls-remote`·clone 안의 `rev-parse`), 원격 연결 1회. 저장소는 SELECT 2회 |
| 사내, 슬라이드를 쓴 적 없는 팀 | `ls-remote` 1개 | 같음(`ls-remote` 1개, 저장소는 만들지 않음) |
| 외부, 슬라이드를 쓰는 팀 | DB 왕복 12회, GitHub 요청 1건 | DB 왕복 4회, GitHub 요청 1건 |
| 외부, 슬라이드를 쓴 적 없는 팀 | DB 왕복 7회, GitHub 요청 1건 | DB 왕복 3회, GitHub 요청 1건 |

DB 왕복은 이미 검사한 연결 기준이며 `client.query` 호출 수입니다. 새 연결의 첫 사용에는 전후 모두 연결 검사 3회(업무 스키마 1회, 슬라이드 저장소 2회)가 더해집니다. 자료가 늘고 삭제된 자료가 있어도 횟수는 같습니다(자료 3개, 그중 삭제 1개로 확인). 변화가 있는 실행도 같은 만큼 줄어, 예를 들어 자료 하나를 받고 하나를 게시하는 실행은 34회 → 26회입니다. 팀의 첫 실행만 상태 행을 읽어 본 뒤 만들기 때문에 그 한 번은 `syncState`가 5회 → 6회입니다. GitHub 요청은 줄지 않습니다. 쓰는 팀의 1건은 조건부 요청이라 바뀌지 않았으면 304로 한도에 들지 않지만, 쓴 적 없는 팀의 1건은 브랜치가 없다는 404여서 조건부로 보낼 수 없고 매번 한도에 듭니다(팀당 시간당 60건).

`readHead`는 업무 동기화(`sync-v1`)와 상태·구성원·설정 키 브랜치도 쓰므로 호출자를 모두 확인한 뒤 전 브랜치에 적용했습니다. `SyncService`의 `receive`·`initialize`·`status`·`peerReachable`·`upgrade`, `publishBranchJson`, `loadCheckpoint`, `MaintenanceService.verifyArchiveHead`, `GitCliTransport.publish`(push 실패 뒤 확인)·`check`, 연결 변경 요청(`node-routes.mjs`의 `PUT …/connection`), `setup-key-issuer.mjs`, `syncSlideFiles`, 운영 스크립트(`scripts/sync`·`scripts/transfer`·`scripts/performance`)는 모두 돌려받은 커밋 ID로 clone을 읽습니다. `FETCH_HEAD`·reflog·`refs/remotes/origin/*` 이름을 읽는 코드는 없고, bare clone이라 reflog도 없습니다. Git 2.50.1에서 같은 head를 다시 fetch하면 clone의 파일은 하나도 바뀌지 않고(`FETCH_HEAD`도 같은 내용) 원격 연결 한 번, clone 안의 연결성 검사(`rev-list`), `git maintenance run --auto`만 실행됐습니다. 접속·인증 실패는 같은 원격과 같은 자격 증명을 쓰는 `ls-remote`에서 그대로 납니다. `peerReachable`이 기대하는 '한 번 더 받기'는 원격 head가 움직였을 때의 fetch이고 이는 그대로입니다. 비교 대상을 커밋의 존재가 아니라 clone의 ref로 둔 이유는 push가 `refs/remotes/origin/*`를 옮기지 않기 때문입니다(실측). 이 사이트가 게시한 커밋은 다음 읽기의 fetch가 ref에 연결해야 Git 정리에서 지워지지 않습니다.

남는 차이는 두 가지입니다. ① Git의 자동 정리 점검은 fetch가 끝날 때만 실행되므로 이제 head가 움직인 뒤에만 실행됩니다. clone에 객체가 늘어나는 때는 상대의 게시를 받을 때와 이 사이트가 후보 커밋을 만들 때이고, 둘 다 다음 읽기에서 head가 달라 fetch가 실행됩니다. 60초가 지나면 다시 게시하는 자기 상태 브랜치도 사내 주기(60초)마다 그렇습니다. 그래서 점검이 끊기지 않습니다. ② 사내 동기화 로그의 `git` 수준에서 변화 없는 주기에는 `fetch` 줄 대신 `rev-parse` 줄이 남습니다. `sync-integration.test.mjs`의 '모든 Git 명령 기록' 확인은 그 주기에 항상 실행되는 `ls-remote`를 보도록 바꿨습니다.

한 실행 안에서 `syncFiles` 결과를 재사용하는 것도 검토했고, 하지 않았습니다. 판정용 읽기(head가 그대로일 때)와 받기 전 읽기(head가 움직였을 때)는 서로 다른 경로라 한 실행에서 함께 일어나지 않습니다. 게시 전 읽기는 받기가 행을 바꾼 뒤(`syncApply`·`syncMarkShared`·충돌 사본)이거나, 판정용 목록에 없는 조각 목록이 필요한 경우(이름·삭제만 바뀐 자료는 공유한 조각 목록을 그대로 게시)입니다. 변화가 있는 실행의 목록 읽기는 전후 모두 2회입니다.

구현하지 않은 절감은 다음과 같습니다.

- 슬라이드를 쓴 적 없는 팀의 확인 주기를 늘리는 것은 상대 사이트에서 올린 첫 자료의 도착을 늦추므로 제품 결정으로 남겼습니다. 그런 팀에 남는 비용은 1분마다 사내 `git ls-remote` 1개(원격 연결 1회), 외부 DB 왕복 3회와 한도에 드는 GitHub 요청 1건입니다.
- 판정용 목록은 여전히 삭제된 자료를 포함한 팀의 모든 행을 읽습니다. 줄이려면 변경 표시 컬럼·부분 인덱스나 삭제 행 정리가 필요해 [DB 변경 지침](DATABASE_CHANGES.md)의 승인 대상입니다. SQL에서 거르는 방법은 판정 규칙을 SQL에 한 번 더 쓰게 되어 택하지 않았습니다.
- 커서와 판정용 목록을 한 왕복으로 묶으면 외부가 4회 → 3회가 되지만, 두 저장소에 묶음 메서드를 더해 계약이 넓어지므로 하지 않았습니다.
- 슬라이드 저장소의 연결 검사 2회는 사용자 요청 경로와 함께 쓰는 검사라 건드리지 않았습니다.

검증: Node.js 22.23.1·PostgreSQL 17.11·Git 2.50.1에서 먼저 관련 검사를 실행했습니다(전체 검증은 아래). 새 검사 5건은 수정 전 소스(340938c)에 그대로 넣으면 모두 실패하고 수정 후 통과합니다.

- `tests/sync/transport/sync-git-read-head.test.mjs`: 없는 브랜치(`ls-remote`만, null), 처음 읽기, 변화 없는 읽기(원격 연결은 `ls-remote`뿐이고 명령은 `ls-remote`·`rev-parse`), 상대의 게시와 자기 게시 뒤의 fetch, 브랜치별 비교, 없는 커밋을 가리키는 ref, 원격 접속 실패. 수정 전에는 변화 없는 읽기에서 `fetch`가 실행돼 실패합니다.
- `tests/slides/slide-file-sync-external.test.mjs`: 실제 PostgreSQL의 팀 연결에서 보낸 SQL 문장과 GitHub 요청을 셉니다. 쓴 적 없는 팀 3회(`BEGIN`·`COMMIT`·`SELECT`, 상태 행을 만들지 않음), 쓰는 팀 4회(쓰기 없음, 판정용 목록에 `shared_chunks` 없음), 자료 3개(삭제 1개)에서도 같은 4회, 받고 게시하는 실행의 결과(받음 1·게시 1)와 양쪽 내용 일치. 수정 전에는 3회 자리에서 7회로 실패합니다.
- `tests/slides/slide-file-sync.test.mjs`: 사내 실행의 Git 명령(쓴 적 없는 팀 `ls-remote`, 변화 없음 `ls-remote`·`rev-parse`, 상대의 게시는 fetch 뒤 수신)과, 다른 연결이 저장소 쓰기 잠금을 쥔 동안에도 변화 없는 실행이 끝나는지. 수정 전에는 `syncState`가 잠금을 기다리다 `database is locked`로 실패합니다.
- `tests/support/slide-sync-fixture.mjs`의 계약 검사(사내끼리, 사내와 외부 PostgreSQL 각 1건): `syncState`가 같은 행을 돌려주는지, 공유·삭제·브랜치에만 있는 자료·게시 전 자료에서 조각 목록 없는 목록이 그 밖의 값은 전체 목록과 같은지.

실행 결과(모두 실패·건너뜀 0): `tests/slides/*.test.mjs` 10개 파일 85건, `tests/sync/transport/*.test.mjs` 10개 파일 29건, `tests/sync/integration/*.test.mjs`와 `sync-v2-transition`·`sync-checkpoint`·`sync-maintenance`·`tests/site/team-site`·`worker-security` 27개 파일 155건, `tests/tooling/*.test.mjs` 6개 파일 28건 통과. `npm run check:structure`(805개 파일, 오류 0), `npm run check:architecture`(482개 모듈, 위반 0), `npm run build:edge`, 바꾼 코드 파일의 `prettier --check`, `git diff --check` 통과. 전후 횟수는 수정 전 소스를 `git archive`로 푼 사본과 작업 트리에서 같은 측정 스크립트로 쟀습니다.

전체 검증(2026-11-26, 커밋 `3efe1af`): `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 967건 통과(실패·취소·skip 0, 고정 전환 호환 검사 포함), `npm run check:structure`·`check:architecture`·`npm run build`·`npm run build:edge` 통과. 화면 변경이 없어 브라우저 검사는 실행하지 않았습니다.

## 2026-11-25 — 사내 서버가 슬라이드 자료를 처리하는 동안 다른 요청이 멈추던 문제 (#236)

사내 서버는 Node 프로세스 하나가 모든 요청을 처리합니다. 슬라이드 팀 자료(최대 25MiB)의 읽기·쓰기·fsync와 SHA-256이 모두 동기 호출이어서, 자료 하나를 저장·조회·복사하는 동안 다른 사용자의 요청이 처리되지 않았습니다. 1분 주기 동기화도 같았습니다. 저장소 메서드가 동기라 `syncSlideFiles`의 `await`가 마이크로태스크만 넘겼고, 여러 자료를 게시하는 회차의 읽기·해시가 한 덩어리로 실행됐습니다.

변경:

- `SqliteSlideFileRepository`에서 바이트를 다루는 `read`·`create`·`replace`·`syncReadContent`·`syncApply`·`syncStage`·`syncStaged`·`syncUnstage`를 `node:fs/promises`와 `slideContentHash`(WebCrypto `subtle.digest`, Node에서는 스레드 풀)로 바꿨습니다. 해시는 이 한 가지 방식만 씁니다. `SlideFileService`가 요청 본문의 해시를 구할 때도 같은 함수를 씁니다. 서비스는 사내·외부 공용이지만 해시 값과 계약은 같고, 외부 저장소(`PostgresSlideFileRepository`·R2)와 동기화 코어(`slide-file-branch.mjs`)는 고치지 않았습니다.
- 그대로인 것: 임시 파일에 쓰고 fsync한 뒤 이름을 바꾸는 순서, 파일이 제자리에 있은 뒤에만 행을 기록하는 순서, 조건부 저장(409)과 재시도 응답, revision 보관·정리, 받는 중인 조각, DB 스키마·파일 배치·파일 이름. migration과 배포 순서 제약은 없습니다.
- SQLite 트랜잭션은 동기 그대로이고 안에서 `await`하지 않습니다. 바이트를 쓰는 사이에 다른 요청이 끼어들 수 있게 됐으므로, 트랜잭션이 전제하던 조건을 트랜잭션과 같은 동기 구간에서 다시 확인합니다(`#stored`).
- 저장소 생성자에 `teamExists`를 추가했습니다(`server/app.mjs`가 업무 DB의 `teams`를 조회). 전에는 권한 확인부터 기록까지가 한 번에 실행돼 팀 영구 삭제와 겹칠 수 없었습니다.
- 실패한 쓰기의 임시 파일은 지웁니다. 이름을 바꾸기 직전에 팀 폴더가 지워지는 경우가 새로 생겼기 때문입니다.

겹칠 수 있게 된 동작과 처리:

| 겹침 | 처리 |
| --- | --- |
| 같은 기준 revision의 두 저장 | 트랜잭션 안에서 revision을 다시 읽어 하나만 반영하고 다른 하나는 409. 두 내용의 파일은 모두 남음 |
| 같은 요청 ID의 생성 두 번 | 쓰기 전 확인을 둘 다 통과할 수 있어 트랜잭션 안에서 다시 확인. 자료는 하나, 응답은 같음 |
| 쓰는 중의 삭제·이름 변경 | 트랜잭션 안에서 자료를 다시 읽어 404, 제목을 함께 보낸 저장은 409 |
| 저장과 동기화 수신 반영 | 먼저 기록된 쪽만 반영. 늦은 저장은 409, 늦은 반영은 `expect` 불일치로 반영하지 않고 다음 회차에 다시 판단 |
| 저장과 동기화 게시 | 게시는 목록을 읽은 시점의 해시와 그 바이트를 함께 올리고, 그 뒤의 저장은 다음 회차에 게시(전송 대기 중 저장과 같은 기존 경로) |
| 보관 정리와 같은 내용을 쓰는 저장 | 정리(`#prune`)는 참조 확인과 삭제가, 저장(`#stored`)은 파일 확인과 트랜잭션이 각각 한 동기 구간. 저장이 먼저 기록되면 정리가 파일을 남기고, 정리가 먼저면 저장이 파일을 다시 쓴 뒤 기록 |
| 보관 정리와 읽기 | 읽기는 시작할 때의 revision과 그 바이트를 해시로 확인해 반환. 메타데이터를 읽은 뒤 파일을 열기 전에 그 자료가 11번 더 저장되면 파일이 없어 오류로 끝남(다른 내용을 반환하지 않으며 외부와 같은 동작). 게시 중의 `syncReadContent`도 같고, 그 회차는 실패로 기록된 뒤 다음 회차가 새 상태로 게시 |
| 쓰는 중의 팀 영구 삭제 | 삭제는 동기 실행이므로 `#stored`의 `teamExists` 확인보다 앞이거나 뒤. 뒤이면 방금 쓴 파일까지 지우고 404 |

로컬 측정(Apple M4 Pro, Node 22.23.1, APFS SSD, 임시 폴더, 25MiB 자료, 5회의 중앙값/최대). 값은 1ms 타이머가 실행되지 못한 가장 긴 간격, 곧 서버가 다른 요청을 처리하지 못한 가장 긴 구간입니다. 이 장비의 동기 SHA-256은 25MiB에 8.3ms로 빠른 편이어서 운영 서버의 절대값은 다를 수 있습니다.

| 동작 | 변경 전 | 변경 후 |
| --- | --- | --- |
| 생성 (서비스 호출) | 25.2 / 207.4ms | 2.5 / 3.1ms |
| 저장 (서비스 호출) | 25.3 / 27.3ms | 1.9 / 2.6ms |
| 조회 (서비스 호출) | 12.2 / 12.7ms | 1.8 / 2.0ms |
| 사본 (서비스 호출) | 19.7 / 22.4ms | 2.2 / 3.2ms |
| 동기화 게시 4건 × 25MiB (3회) | 80.3 / 81.2ms | 11.1 / 11.3ms |
| 동기화 수신 4건 × 25MiB (3회) | 33.8 / 34.9ms | 11.2 / 12.4ms |
| 생성 (HTTP, 서버 프로세스) | 25.6 / 30.3ms | 2.1 / 5.6ms |
| 저장 (HTTP) | 27.8 / 30.4ms | 2.2 / 4.0ms |
| 조회 (HTTP) | 15.9 / 21.9ms | 3.3 / 4.8ms |
| 사본 (HTTP) | 21.7 / 22.4ms | 2.5 / 2.6ms |

변경 전 생성의 최대 207.4ms는 저장소를 처음 만드는 첫 회입니다. 동기화는 메모리 전송 대역으로 측정해 Git 실행 시간은 들어 있지 않습니다. 요청 하나의 전체 시간은 거의 같습니다(HTTP 중앙값: 생성 40.0 → 43.3ms, 저장 39.5 → 41.3ms, 조회 79.2 → 81.1ms, 사본 22.5 → 24.4ms). 동기화 회차에 남은 가장 긴 구간은 공용 코어의 동기 해시입니다. 같은 장비에서 게시의 `slideChunks(25MiB)`가 8.5ms, 수신의 조립과 `digest(전체)`가 9.5ms, 조각 하나의 `digest`가 1.4ms였습니다. 자료 하나의 SHA-256 시간에 비례하므로 SHA 명령어가 없는 CPU에서는 50ms를 넘을 수 있습니다. 그때는 두 곳을 `slideContentHash`로 바꾸면 되지만 `slide-file-branch.mjs`는 다른 변경(#234)이 진행 중이라 이번에는 고치지 않았습니다. 보관 정리의 파일 삭제(`rmSync`)는 25MiB 파일 하나에 0.6ms였습니다.

검증: `tests/slides/slide-file-concurrency.test.mjs` 8건을 추가했습니다. 25MiB 생성·저장·조회·사본과 동기화 게시·수신(3건 × 25MiB)이 끝나기 전에 이벤트 루프가 돌고 뒤에 온 목록 요청이 먼저 응답받는지 확인합니다. 시간 기준은 없습니다. 변경 전 코드에서는 이벤트 루프가 한 번도 돌지 않아 두 검사가 실패합니다(변경 전 소스에 이 파일만 넣어 확인, 변경 후 관측은 692~5,092회). 나머지 6건은 위 표의 겹침입니다. `#stored`의 다시 확인을 뺀 구현으로 바꾸면 보관 정리 검사가 5회 중 5회, 팀 삭제 검사가 매번 실패하고, 생성의 트랜잭션 안 확인을 빼면 같은 요청 ID 검사가 UNIQUE 오류로 실패하는 것을 확인했습니다. 이 파일은 15회 반복과 CPU 부하(14개 프로세스) 아래 5회 반복에서 모두 통과했습니다. 기존 검사는 저장소를 동기로 부르던 곳에 `await`만 더했습니다(`slide-file-storage-contract`, `slide-file-backup`).

실행 결과(`TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin`, `node --test --test-concurrency=1`): `tests/slides/*.test.mjs` 11개 파일 89건 통과(실패·건너뜀 0), 문서 링크·백업·팀 삭제·import 경계 8개 파일(`document-storage-contract`, `document-link-paths`, `storage-import-boundaries`, `transfer/backup`, `control-storage-contract`, `edge-calendar-round-trips`, `sync-team-availability`, `site/api`) 77건 통과. `npm run check:structure`(805개 파일, 오류 0), `npm run check:architecture`(482개 모듈, 위반 0), 바뀐 소스의 `prettier --check`, `git diff --check` 통과.

전체 검증(2026-11-26, 커밋 `307ee8e`): `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 970건 통과(실패·취소·skip 0), `npm run check:structure`·`check:architecture`·`npm run build`·`npm run build:edge` 통과. `tests/browser/slides`·`document-links` 브라우저 검사를 Chromium·Firefox·WebKit에서 실행해 165건 통과.

리뷰 반영(2026-11-26, PR #245):

- 다 쓴 파일을 옮기기 직전에 팀이 삭제되면 폴더가 없어 `rename`이 ENOENT로 실패하고 500으로 끝났습니다. 쓰기가 실패하면 팀 확인을 다시 거치게 해, 삭제된 팀은 같은 정리와 404로 끝나고 팀이 그대로면 쓰기 오류를 그대로 냅니다.
- 동기화가 받아 두는 조각(`syncStage`)이 팀 삭제 뒤 `staging/<팀>`을 다시 만들어 조각이 남을 수 있었습니다. 조각을 둔 뒤 팀이 없으면 `removeTeam`으로 다시 지웁니다. 조각 폴더만 지우지 않는 것은 그 회차가 동기화 기록 행도 다시 만들었을 수 있기 때문입니다.
- 동기화 코어(`slide-file-branch.mjs`)에 남아 있던 자료 바이트의 동기 해시 세 곳(게시의 `slideChunks`, 받은 조각의 확인, 조립한 전체의 확인)을 `slideContentHash`로 바꿨습니다. 해시 값과 브랜치 형식은 같고 `slideChunks`는 async가 됐습니다. 바이트가 아닌 값(버전 키, 충돌 사본 ID)은 `digest` 그대로입니다.

같은 장비·같은 방식의 로컬 측정(25MiB 4건, 3회의 중앙값/최대)에서 동기화 한 회차의 가장 긴 구간은 게시 9.0/9.1ms → 2.0/2.2ms, 수신 9.7/10.1ms → 2.3/2.8ms가 됐습니다. 회차 전체 시간은 같습니다(게시 80.2 → 80.3ms, 수신 159.1 → 160.0ms). 검사 2건을 더해 `slide-file-concurrency`는 10건입니다. 폴더를 만든 뒤 옮기기 직전의 순간은 `fs/promises.rename`을 감싸 재현하며, 반영 전 코드에서는 각각 ENOENT와 남은 조각 폴더로 실패합니다. 실행 결과: `tests/slides/*.test.mjs` 11개 파일 91건 통과(실패·건너뜀 0), `tests/tooling/storage-import-boundaries.test.mjs` 2건 통과, `npm run check:structure`(805개 파일, 오류 0), `npm run check:architecture`(482개 모듈, 위반 0), `npm run build:edge`, 바뀐 소스의 `prettier --check`, `git diff --check` 통과. 전체 `npm test`와 브라우저 검사는 이 반영 뒤 다시 실행하지 않았습니다.

리뷰 반영 뒤 전체 검증(2026-11-26, 커밋 `33ac9d7`): `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 972건 통과(실패·취소·skip 0), `npm run check:structure`·`check:architecture`·`npm run build`·`npm run build:edge` 통과. `tests/browser/slides`·`document-links` 브라우저 검사를 Chromium·Firefox·WebKit에서 실행해 165건 통과.

## 2026-11-25 — 같은 시각의 캘린더 알림이 열린 탭을 알림 수만큼 다시 읽게 하던 문제 (#237)

원인: 사내 서버의 알림 점검(`server/calendar/calendar-reminder-push.mjs`의 `run()`, 30초 주기)은 알림 한 건을 보내거나 닫을 때마다 `onSent`를 불렀고, `server/app.mjs`가 이를 팀 스트림 `team:<팀>`(`/api/teams/:id/events`) 이벤트로 연결합니다. 이 스트림은 캘린더(`Calendar.tsx`)뿐 아니라 연간 업무(`App.tsx`의 `useResourceSync` → `useTaskData`의 연간 업무 전체·`/bootstrap` 조회)와 사본 목록(`SheetTabs.tsx`)도 듣습니다. 화면은 150ms 안이나 조회 중에 온 이벤트만 묶고(`useResourceSync`), 점검은 알림 사이에 허브 응답을 기다립니다. 그래서 같은 시각(예: 09:00)에 알림이 K건이면 그 팀의 열린 탭마다 최대 K번 다시 읽었습니다. 사내의 업무 조회는 동기 SQLite입니다.

변경: `run()`이 점검 한 번에서 알림을 기록한 팀을 모아 점검이 끝날 때 팀마다 한 번만 `onSent`를 부릅니다. 뒤 알림을 처리하다 오류로 점검이 중간에 끝나도 `finally`에서 그때까지 기록한 팀을 알립니다. 허브가 한 건도 받지 않아 다음 점검에 다시 시도할 알림만 있는 팀은 알리지 않습니다. 발송 대상·10분 유예·재시도·`(일정, 알림 시각)`당 한 번 기록은 그대로이고 DB 스키마·저장 형식·API 변경은 없습니다. 알림 결과가 열린 캘린더에 반영되는 시점은 "알림마다 바로"에서 "그 점검의 마지막 알림을 처리한 뒤"로 바뀝니다. 차이는 같은 점검에 남은 허브 요청 시간(요청당 제한 5초)입니다. 외부(`worker/`)에는 알림 발송이 없고 `src/`·`shared/`·`worker/`를 바꾸지 않았으므로 외부 동작은 그대로입니다.

하지 않은 것: 이슈의 두 번째 요구(알림 결과를 표시하지 않는 연간 업무·사본 목록은 다시 읽지 않기)는 넣지 않았습니다. 캘린더만 듣는 더 좁은 키가 지금 구조에 없기 때문입니다. 사내 `documentEvents`의 키는 `team:<팀>`, `sheet-clone:<사본>`, 문서 목록 `list:<경로>`, 문서 본문(`task:…`·`calendar:<일정>` 등)이고 캘린더·연간 업무·사본 목록은 모두 같은 `/teams/<팀>` 경로를 구독합니다. 일반 일정 수정도 `team:<팀>`만 냅니다(`sqlite-calendar.mjs`의 `committedResources`). 같은 경로의 구독은 탭이 달라도 SharedWorker가 채널 하나로 합치므로(`event-stream-broker.ts`) 서버가 그 스트림에서 캘린더 탭만 골라 보낼 수 없습니다. `calendar:<일정>`은 일정 본문 편집기의 스냅샷 스트림이라 카드의 종에 쓸 수 없습니다.

새 경로(`/api/calendar/teams/:teamId/reminders/events`, 키 `calendar-reminders:<팀>`)를 더하고 캘린더가 사내에서만 하나 더 구독하는 안을 만들어 확인했습니다(커밋하지 않음). 알림 점검 뒤 열린 캘린더의 종이 바뀌고 같은 팀 연간 업무 탭의 사본 목록 재조회는 0회였지만 두 가지가 걸립니다. ① `useResourceSync`는 구독마다 연결 직후 한 번 다시 읽으므로, 캘린더의 구독이 둘이 되면 캘린더를 열 때 다시 읽기가 한 번 더 생깁니다. 로컬 검증 서버에서 캘린더를 5번 열어 2.5초 동안의 일정 조회 요청 수를 셌습니다. 구독 하나(지금)는 Chromium 4·4·4·4·4, Firefox 4·3·4·4·4, WebKit 3·3·4·4·4였고, 구독 둘은 Chromium 4·6·4·4·4(6일 때 2건 취소), Firefox 6·4·6·6·6, WebKit 3·4·3·4·3이었습니다. 알림을 쓰지 않는 팀까지 캘린더를 열 때마다 조회가 느는 변경이라, 조회를 줄이려는 이 수정에는 맞지 않습니다. 이를 없애려면 한 화면이 스트림 둘을 한 번의 다시 읽기로 묶어 듣도록 `useResourceSync`(연간 업무·사본 목록·문서 목록이 함께 쓰는 훅)의 계약을 바꿔야 합니다. ② 외부의 이벤트 경로(`worker/events/events.mjs`)는 등록되지 않은 구독 경로가 하나라도 있으면 묶음 요청 전체를 400으로 거절합니다(사내와 달리 `rejectedIds`가 없어 다른 스트림도 함께 끊김). 그래서 공용 화면 코드가 사이트를 가려 구독하거나 외부에도 같은 경로를 등록해야 합니다. 일정·태그·알림 결과처럼 캘린더만 표시하는 변경을 전용 스트림으로 나누는 일은 두 사이트의 구독 경로와 화면 훅을 함께 정해야 하는 별도 설계로 남깁니다. 이번 수정 뒤 알림 점검 한 번이 내는 팀 이벤트는 일정 수정 한 건과 같은 1회입니다.

검증(기준 `origin/main` `340938c`, Node.js 22.23.1): `node --test --test-concurrency=1`로 `tests/calendar/calendar-reminder-push.test.mjs` 13건(신규 3건), `tests/calendar/calendar.test.mjs` 42건(신규 1건), `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin`으로 `calendar-storage-contract` 2건·`edge-calendar-round-trips` 2건이 모두 통과했습니다(실패·skip 0). 신규 검사는 ① 한 팀의 알림 4건(3건 발송·1건 받을 PC 없음)이 한 점검에 걸리면 알림 1회이고 그때 4건이 모두 기록되어 있음, ② 두 팀의 알림이 번갈아 걸리면 팀마다 1회이고 허브가 받지 않은 점검은 0회, ③ 두 번째 알림의 기록이 실패해 점검이 중간에 끝나도 먼저 기록한 팀은 알림, ④ 사내 HTTP·SSE에서 알림 3건을 닫은 점검 뒤 팀 스트림의 이벤트가 1건임을 확인합니다. 수정 전 코드에서 ①·②는 알림이 4회여서, ④는 두 번째 알림 이벤트가 먼저 와서 실패했습니다. ③은 수정 전(알림마다 바로 알림)에도 통과하며 `finally`를 뺀 구현에서 실패하는 것을 확인했습니다. `npm run check:structure`(804개 파일, 오류 0), `npm run check:architecture`(482개 모듈, 위반 0), 변경 코드의 Prettier, `git diff --check`, `npm run build`를 통과했고 `calendar-reminders.spec.ts`를 Chromium에서 4건 통과했습니다. 실제 다바다허브 발송은 실행하지 않았습니다.

전체 검증(2026-11-26, 커밋 `9176c9b`): `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 966건 통과(실패·취소·skip 0), `npm run check:structure`·`check:architecture`·`npm run build`·`npm run build:edge` 통과. `calendar-reminders`·`calendar-improvements` 브라우저 검사를 Chromium·Firefox·WebKit에서 실행해 36건 통과.

## 2026-11-25 — 캘린더 목록의 알림 발송 기록 조회와 슬라이드를 열 때의 바이트 전달 (#242)

서로 무관한 작은 성능 수정 두 건입니다. DB 스키마·인덱스·저장 형식·API 응답은 바뀌지 않았습니다.

**캘린더 목록의 발송 기록 조회(사내).** 사내 캘린더 목록은 시작 시각과 알림이 있는 일정마다 `calendar_reminder_sends`를 한 번씩 따로 조회해 `reminderStatus`를 계산했습니다(`sqlite-calendar.mjs`의 `visibleEntry`). `visibleEntry`를 부르는 곳은 목록 `listEntries`(여러 구성원 조회 `listMemberEntries`는 구성원마다 이를 호출)와 단건 `summary()`(일정 생성·수정·복제·조회 등 11곳) 둘이고, 둘 다 `entryColumns`로 일정 행을 읽습니다. 그래서 태그 목록과 같은 방식으로 발송 기록을 일정 행의 열(`sentReminders`, 알림 시각별 수신자 수의 JSON)로 함께 읽습니다. 시각이나 알림이 없는 행은 `CASE`로 조회를 건너뜁니다. 호출하는 쪽은 바꾸지 않았고, 상태 판정(`calendarReminderStatus`)·응답 필드·정렬은 그대로입니다. 조회는 기존 기본 키 `(entry_id, fire_at)`를 씁니다. 외부는 발송 기록이 없어 항상 `null`이므로 바꾸지 않았습니다.

요청 하나가 실행한 SQL 수(회귀 검사와 같은 구성: 한 구성원의 10월 조회, 일정 7건 중 알림이 있는 5건):

| 요청 | 수정 전 | 수정 후 |
| --- | --- | --- |
| `GET /calendar` | 17회(발송 기록 조회 5회) | 12회(발송 기록은 일정 목록 SQL 1회에 포함) |
| 같은 요청, 알림 일정 5건 추가 | 22회(발송 기록 조회 10회) | 12회 |
| `GET /calendar/members`(구성원 2명) | 26회 | 21회 |

단건 조회도 알림이 있는 일정에서 발송 기록 조회 1회가 없어집니다. 응답 시간은 거의 같습니다. 사내 SQLite는 같은 프로세스의 동기 호출이라 조회 한 번의 비용이 작기 때문입니다. 임시 메모리 DB에서 일정 2,000건의 목록 SQL과 상태 계산용 자료 구성만 잰 중앙값은 다음과 같습니다(두 번 실행한 범위).

| 알림이 있는 일정 | 수정 전 | 채택(조건부 열) | 조건 없는 열 | `IN (json_each)` 1회 추가 조회 |
| --- | --- | --- | --- | --- |
| 2,000건 모두 | 5.6~6.3ms | 4.9~5.4ms | 5.1~5.2ms | 6.2~6.6ms |
| 400건 | 3.4ms | 3.4~3.5ms | 3.6~3.7ms | 3.6ms |
| 1건 | 2.7~2.8ms | 2.8~2.9ms | 3.0ms | 2.9ms |

줄어든 것은 SQL 실행 횟수이며, 흔한 경우(알림 일정이 적음)의 시간 차이는 측정 오차 수준입니다. 세 방식 중 흔한 경우에 수정 전과 차이가 가장 작은 조건부 열을 골랐습니다.

**슬라이드를 열 때의 바이트 전달(사내·외부 공통 화면).** 슬라이드 화면(부모)은 자료를 열 때 서버에서 읽은 바이트(최대 25MB)를 편집기 프레임에 `postMessage`로 보내면서 transfer 목록을 주지 않아 전체를 구조화 복제했습니다. 부모가 프레임에 보내는 메시지를 모두 확인했습니다.

- 바이트를 싣는 것은 `SlideEditorFrame.openFile`의 `open` 요청 하나입니다. 처음 열기(`begin`)와 충돌 창의 **내 변경을 버리고 최신 자료 열기**가 이 함수를 씁니다. 열 때마다 `readSlideFile`로 새 버퍼를 읽고, 보낸 뒤에는 응답의 `outcome`만 쓰며, 그 버퍼를 다른 곳에 넘기지 않습니다. 열지 못해 다시 열 때에도 새로 읽습니다.
- `new`·`state`·`rename`·`save`·`prepare-leave` 요청과, 프레임 요청에 대한 응답(저장 대상, 저장할 이름, 공유 주소, 공유 본문 문자열)에는 바이트가 없습니다.
- 썸네일용 보관(`thumbnails.remember`)·저장 재시도(`withRetry`)·생성 재시도 비교(`unconfirmedCreate`)·충돌 사본 저장이 쓰는 바이트는 프레임이 저장 때 보낸 다른 버퍼이고, 부모는 이를 프레임에 되돌려 보내지 않습니다.

그래서 `SlideFrameBridge.request`에 transfer 목록 인자를 더하고 `open`만 방금 읽은 버퍼를 옮깁니다. 보낸 뒤 부모의 버퍼는 길이 0입니다.

프레임 안에서 도는 코드(`scripts/canvaslide/frame/`)와 `shared/slides/slide-frame-protocol.js`는 내용이 고정 배포본의 빌드 ID에 들어가므로 바꾸지 않았습니다(빌드 ID `0de6fc3b40a8-60971cea6f49` 그대로). 따라서 다음 두 복사는 남아 있습니다.

- 프레임 → 부모의 저장 바이트(`save`·`create`). 프레임의 `requestHost`는 이미 transfer 인자를 받으므로, 편집기 빌드를 새로 올릴 때 `slide-frame-file-access.ts`의 `storeTeamFile`이 `[bytes.buffer]`를 넘기면 됩니다. 원본 코덱이 인코딩 결과를 따로 보관하지 않는지는 그때 확인해야 합니다. 부모는 받은 바이트를 썸네일·재시도에 계속 쓰지만, 옮겨 받은 버퍼는 부모 소유이므로 영향이 없습니다.
- 프레임이 받은 바이트를 디코딩 전에 한 번 더 복사하는 `slide-frame-main.ts`의 `new Uint8Array(request.bytes)`.

검증(Node.js 22.23.1, PostgreSQL 17.11):

- `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin node --test --test-concurrency=1 tests/calendar/*.test.mjs` 56건 통과(실패·건너뜀 0). 새 검사는 알림 없음·시각만 있음·대기·일부 전송·모두 전송·받은 사람 없음·보내지 못함의 상태, 응답 필드 목록, 단건·여러 구성원 조회와의 일치, 알림 일정을 더해도 같은 SQL 수를 확인합니다. 수정 전 코드에서는 발송 기록 조회가 5회라 실패합니다(`5 !== 1`).
- `npm run build` 통과.
- `npx playwright test tests/browser/slides tests/browser/calendar/calendar-reminders.spec.ts --project=chromium` 31건 통과(슬라이드 27건, 알림 4건). 새 슬라이드 검사는 연 뒤 부모가 읽은 버퍼가 비었는지와, 저장·충돌 뒤 최신 자료 다시 열기·다시 저장·카드 썸네일·다시 열기를 확인합니다. 수정 전 빌드에서는 부모가 17,125바이트 버퍼를 그대로 갖고 있어 실패합니다. Firefox·WebKit에서는 새 검사와 충돌 사본·5.9MB 자료 검사만 실행해 6건 통과했습니다.
- `npm run check:structure`(804개 파일, 오류 0), `npm run check:architecture`(482개 모듈, 위반 0), 변경 파일 `prettier --check`, `git diff --check` 통과.

전체 검증(2026-11-26, 커밋 `63e8007`): `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 963건 통과(실패·취소·skip 0), `npm run check:structure`·`check:architecture`·`npm run build`·`npm run build:edge` 통과. `tests/browser/slides`·`calendar-reminders`·`calendar-improvements` 브라우저 검사를 Chromium·Firefox·WebKit에서 실행해 117건 통과.

## 2026-11-25 — CanvaSlide 목록의 썸네일 조회를 함께 보내고 다시 묻지 않기

이슈 #238의 브라우저 쪽 수정입니다. 카드형 목록은 화면에 보이는 카드마다 `GET /api/teams/:teamId/slides/:fileId/thumbnail`을 보냅니다. 수정 전에는 세 가지가 겹쳐 요청이 많고 느렸습니다. ① 모든 카드가 한 줄로 이어져 앞 카드가 끝나야 다음 카드가 조회했고, 썸네일을 새로 만드는 카드(원본 전체 내려받기와 메인 스레드 렌더링)가 뒤의 카드를 모두 막았습니다. ② 받은 이미지를 `SlidesWorkspace`가 화면에 있는 동안만 보관해, 다른 화면에 다녀오거나 팀을 바꾸거나 슬라이드 링크를 열 때마다 보이는 카드를 모두 다시 조회했습니다. ③ 카드의 조회가 파일 객체에 묶여 있어, 가져오기·저장·목록으로 돌아오기로 목록을 다시 읽으면 내용이 같아도 진행 중인 조회를 취소하고 다시 줄을 섰습니다.

`src/slides/slide-thumbnails.ts`와 `SlideCardThumbnail.tsx`를 고쳤고 `SlidesWorkspace.tsx`는 보관소를 만드는 한 줄에 계정 ID만 넘깁니다.

- **조회는 네 건까지 함께, 생성은 하나씩.** 사내 서버는 HTTP/1.1이라 브라우저가 호스트당 연결을 6개까지 엽니다. 이벤트 스트림 1개와 사용자의 다음 동작(목록·열기·저장) 1개를 남겨 4로 정했습니다. 외부 사이트는 조회마다 Worker 호출과 팀 권한·파일 확인이 있어 같은 값으로 한꺼번에 몰리지 않게 합니다. 서버에 썸네일이 없어 새로 만드는 일은 25MB까지의 내려받기와 렌더링이므로 이전처럼 한 번에 하나이고, 생성을 기다리는 카드는 조회 자리를 내놓습니다.
- **같은 내용은 한 건.** 같은 팀에서 콘텐츠 해시가 같은 카드(다른 이름으로 저장한 사본 등)는 차례로 처리해 첫 응답을 함께 씁니다. 함께 조회하게 되면서 내용당 한 건이던 이전 요청 수가 늘지 않게 한 것입니다.
- **이미지 보관은 페이지 단위.** 계정별로 최대 96장을 팀·콘텐츠 해시 키로 보관하고, 최근에 쓴 것을 남깁니다. 조회·생성 한도도 페이지 단위라 화면을 떠나기 전에 시작한 렌더링과 겹치지 않습니다.
- **목록 갱신에도 조회 유지.** 카드는 팀·파일 ID·콘텐츠 해시·쓰기 권한이 바뀔 때만 조회를 다시 시작합니다. 콘텐츠 해시가 바뀐 카드는 새 이미지를 받습니다.
- **직전 저장·가져오기의 바이트.** 이전처럼 `SlidesWorkspace` 방문 단위 객체가 가지며, 그 썸네일이 준비되거나(보관한 이미지를 쓴 경우 포함) 다음 저장·가져오기가 오면 버리고, 늦어도 CanvaSlide 화면을 벗어나면 버립니다. 페이지 단위로 남는 것은 이미지 문자열뿐입니다.

보관 범위는 로그아웃 방식을 확인해 정했습니다. 사내 사이트는 `logout()` 뒤 `setBoot(null)`로 로그인 화면만 바꾸고 페이지를 유지하므로, 같은 페이지에서 다른 계정이 로그인할 수 있습니다. 외부 사이트는 `/cdn-cgi/access/logout`으로 이동해 페이지가 바뀝니다. 그래서 보관소는 계정 ID 하나에만 속하고, 다른 계정이 CanvaSlide를 열면 앞 계정의 이미지를 통째로 버립니다. 보관한 이미지는 서버가 그 계정에 방금 내려준 목록의 팀·콘텐츠 해시에만 표시하며, 목록과 썸네일 조회는 서버에서 같은 팀 읽기 권한을 확인합니다. 따라서 팀에서 빠진 계정은 목록을 받지 못해 보관분도 보지 못합니다. 편집기 배포 경로는 키에 넣지 않았습니다. 서버 캐시도 배포본을 구분하지 않고, 경로는 새로 그릴 때만 씁니다. 서버·API·응답 헤더·저장 형식과 화면은 바뀌지 않았습니다. 서버에 썸네일을 영속 저장하는 일은 [DB 변경 지침](DATABASE_CHANGES.md)의 승인이 필요해 이 변경에 넣지 않았습니다.

같은 검사 서버에서 서버에 썸네일이 있는 서로 다른 자료 8장으로 수정 전·후 빌드의 요청 수를 셌습니다(Chromium, 임시 측정 검사).

| 상황 | 수정 전 | 수정 후 |
| --- | --- | --- |
| 첫 방문 | 8건, 한 번에 1건 | 8건, 한 번에 4건 |
| 다른 화면에 다녀옴 | 8건 | 0건 |
| 이미지를 다 받은 뒤 목록 갱신 | 0건 | 0건 |
| 조회 중 목록 갱신(카드 10장, 내용 9종) | 10건(진행 중이던 1건을 취소하고 다시 요청) | 9건 |

새로고침하면 보관분이 비워져 첫 방문과 같습니다. 실제 외부 배포에서의 시간은 재지 않았습니다.

검증(Node.js 22.23.1): `tests/browser/slides/slide-team-files.spec.ts`에 검사 9건을 추가했습니다. 다른 화면·편집기·다른 팀에 다녀온 뒤 요청 0건, 조회 중 목록 갱신에 재요청 없음, 동시에 4건(응답을 붙잡아 확인), 조회 중 떠났다 돌아와도 자리가 남음, 생성 중에도 다른 카드 조회·생성은 하나씩, 바뀐 자료의 새 이미지, 같은 내용 한 건, 가져온 자료는 원본을 내려받지 않음, 로그아웃한 페이지의 다른 계정은 서버에서 다시 받음입니다. 수정 전 빌드(Chromium)에서는 당시 있던 7건 중 6건이 실패했고(요청 3건·2건, 동시 1건, 둘째 카드가 조회하지 못해 시간 초과 등) 계정 검사만 통과했습니다. 나중에 더한 두 건(같은 내용, 가져오기)은 수정 전 빌드에서 실행하지 않았습니다. 같은 내용 차례 처리와 계정 범위를 각각 뺀 빌드에서는 해당 검사가 실패했습니다(요청 3건, 다른 계정이 서버에 묻지 않음). 수정 후 `npm run build` 통과, `npx playwright test tests/browser/slides --project=chromium` 35건 통과(기존 26건 포함), 새 검사 9건은 Firefox·WebKit에서 18건 통과했습니다. `npm run check:structure`(804개 파일, 오류 0), `npm run check:architecture`(482개 모듈, 위반 0), 바뀐 소스·검사의 `prettier --check`, `git diff --check`도 통과했습니다.

전체 검증(2026-11-26, 커밋 `4f3eaf0`): `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 962건 통과(실패·취소·skip 0), `npm run check:structure`·`check:architecture`·`npm run build`·`npm run build:edge` 통과. `tests/browser/slides`·`workspace-navigation` 브라우저 검사를 Chromium·Firefox·WebKit에서 실행해 123건 통과.

## 2026-11-25 — 슬라이드 화면 코드를 처음 열 때 받기 (#241)

`App.tsx`가 `SlidesWorkspace`를 정적으로 가져오고 `SlidesWorkspace.tsx`가 `slides.css`를 가져와, 슬라이드를 한 번도 열지 않는 사람도 자료 목록·편집기 프레임 코드와 스타일을 첫 화면 묶음으로 받았습니다. 편집기 자체는 이전에도 프레임 안에서 따로 받았고 이 변경과 관계없습니다.

`App`은 `SlidesWorkspaceLoader`를 쓰고, 이 파일이 `lazy`·`<Suspense>`·오류 경계로 `SlidesWorkspace`를 `/slides`를 처음 열 때 불러옵니다(`Panels.tsx`의 `TaskDocumentPanel`, `EmojiPicker.tsx`의 `EmojiPickerPanel`과 같은 방식). 상단 메뉴 아이콘과 가오리 로딩 표시는 앱과 함께 받습니다. 화면 틀 `.slides-board`와 가오리 규칙을 `slides.css`에서 `slide-loading-state.css`로 옮겨(복제 없음) `SlideLoadingState.tsx`가 가져오고, 화면이 준비되기 전의 모습을 `SlidesLoadingBoard`로 묶어 코드를 받는 동안과 화면이 자료 목록을 읽는 동안 같은 마크업을 씁니다.

`useWorkspaceNavigation`은 이동 전에 `slidesRef.current.leave()`를 부르고 `ref`가 없으면 그냥 이동합니다. 코드를 받는 동안 `ref`가 비면 `leave()`가 하던 주소 정리가 빠져, `/slides?file=…`에서 다른 화면으로 가면 `/?file=…`이 남고 나중에 슬라이드로 돌아올 때 그 자료가 다시 열리며, 팀을 바꾸면 새 팀에서 그 자료를 찾습니다. 그래서 `<Suspense>`의 대체 화면과 오류 화면을 같은 `ref`로 `leave()`에 답하는 `SlidesWorkspacePending`으로 두었습니다. 열린 자료가 없을 때의 `SlidesWorkspace.leave()`와 같은 규칙이며, 주소 읽기·쓰기와 다른 팀 공유 링크 판정은 두 곳이 함께 쓰는 `slide-address.ts`로 옮겼습니다. `useWorkspaceNavigation`과 `App`의 이동 코드는 바꾸지 않았습니다.

늦게 받는 `slides.css`는 `styles.css` 뒤에 적용됩니다. 이전 묶음에서는 `slides.css`가 앞이라 선택자 무게가 같으면 `styles.css`가 이겼습니다. 변경 전·후 빌드의 계산 스타일을 비교해 순서에 기대던 곳 두 군데를 찾았습니다. `.slide-editor-bar > .document-link-copy`의 `padding: 5px`와 600px 이하 `.slide-editor-bar > .button`의 `padding: 0`은 `styles.css`의 `.slide-editor-bar > .button`(`padding: 3px 8px`)에 져서 적용된 적이 없었고, 순서가 바뀌면 적용되어 링크 복사 버튼 폭이 32px에서 26px로, 600px 이하 목록·링크 복사 버튼의 여백이 0으로 바뀝니다. 화면을 그대로 두려고 적용된 적 없는 두 선언을 지우고 600px 이하의 `padding: 0`은 실제로 적용되던 파일 버튼(`.slide-editor-bar > .heading-actions > .button`)에만 남겼습니다. 원래 의도로 보이는 여백(5px·0)을 살리는 것은 화면 변경이므로 넣지 않았습니다.

`npm run build`(Vite 8.3.4)가 출력한 크기입니다.

| 파일 | 변경 전 | 변경 후 | 차이 |
| --- | --- | --- | --- |
| `index-*.js` (진입) | 1,286.53 kB · gzip 397.53 kB | 1,246.67 kB · gzip 385.65 kB | −39.86 kB · gzip −11.88 kB |
| `index-*.css` (진입) | 712.83 kB · gzip 203.53 kB | 701.99 kB · gzip 197.34 kB | −10.84 kB · gzip −6.19 kB |
| `LoadingState-*.js` (앱과 함께, 새 공용 묶음) | 없음 | 9.17 kB · gzip 3.76 kB | |
| `createLucideIcon-*.js` (앱과 함께, 새 공용 묶음) | 없음 | 3.50 kB · gzip 1.69 kB | |
| `SlidesWorkspace-*.js` (슬라이드를 처음 열 때) | 없음 | 29.10 kB · gzip 9.97 kB | |
| `SlidesWorkspace-*.css` (슬라이드를 처음 열 때) | 없음 | 10.86 kB · gzip 5.92 kB | |
| 앱과 함께 받는 JS 합계 | 1,295.50 kB · gzip 401.15 kB | 1,268.31 kB · gzip 394.72 kB | −27.19 kB · gzip −6.43 kB |
| 앱과 함께 받는 JS·CSS 합계 | 2,008.33 kB · gzip 604.68 kB | 1,970.30 kB · gzip 592.06 kB | −38.03 kB · gzip −12.62 kB |

JS 합계는 `index`·`react`(7.87 kB)·`rolldown-runtime`(1.10 kB)과 새 공용 묶음 2개입니다. JS 묶음은 98개에서 101개, CSS는 2개에서 3개가 됐습니다. 진입 묶음에서 빠진 39.86 kB 가운데 12.67 kB는 슬라이드 코드가 아니라 Rolldown이 진입 묶음 밖으로 나눈 기존 공용 모듈(`react-dom`·`Brand`·`LoadingState`·`ErrorNote`, JSX 런타임·`createLucideIcon`)이며 `index.html`의 `modulepreload`로 앱과 함께 받습니다. 원래 코드에 `App`의 `lazy(() => import("../slides/SlidesWorkspace"))`만 넣어도 같은 두 묶음이 생기고, `ui/LoadingState` 하나만 가져오는 빈 지연 모듈로도 JSX 런타임 묶음이 생기므로 이 변경의 파일 배치와는 관계없습니다. 묶음 설정(`vite.config.ts`)은 바꾸지 않았습니다.

검증:

- 화면 변화: 저장소에 넣지 않은 일회성 Playwright 스크립트로 변경 전·후 빌드에서 슬라이드 화면 44개 상태(로딩 3종, 빈 목록, 카드형·목록형, 편집 화면과 제목 포커스, 삭제·이동 확인·이름 입력 창, 새 자료, 편집기 배포본 없음, 다른 팀 공유 링크를 320~1366px 폭으로)의 모든 요소와 `::before`·`::after` 계산 스타일 5,531건을 비교했습니다. 같은 빌드를 두 번 잰 차이는 0건, 여백 선언을 지우기 전에는 36건(모두 위 두 규칙), 지운 뒤에는 0건입니다. 날갯짓 애니메이션 값도 같습니다. 이전 묶음에서 `slides.css` 뒤에 있던 선택자 1,413개와 늦게 받는 선택자 72개를 무게·속성으로 맞춰 본 후보 26건은 같은 요소에 걸리지 않거나(`:root`, 체크박스 등), `!important`라 순서와 무관하거나(700px 이하 입력칸 글자 크기), `table-layout: fixed`라 첫 행의 `th`만 폭을 정하는 `.settings-table td:last-child`였습니다.
- 코드를 받는 동안의 동작: 같은 방식의 일회성 검사 8건(화면을 열기 전에는 묶음을 요청하지 않음, `/slides?file=…`와 `/links/slide/…`가 늦게 온 코드로 그 자료를 엶, 다른 화면 이동·뒤로 가기·팀 변경 뒤 주소에 자료가 남지 않음, 다른 팀 공유 링크는 팀 변경 뒤에도 남음, 받지 못하면 안내를 보이고 이동 가능) 통과.
- `tests/browser/slides/slide-team-files.spec.ts`에 검사 2건을 더했습니다(코드를 받는 동안의 가오리·화면 틀 스타일과 이동 뒤 주소·링크 주소, 받지 못했을 때의 안내와 이동). 자리 표시의 주소 정리를 뺀 빌드에서는 둘 다 `/?file=…`로 실패합니다.
- `env -u HTTP_PROXY -u HTTPS_PROXY NO_PROXY=127.0.0.1,localhost E2E_PORT=4342 npx playwright test tests/browser/slides tests/browser/sheet/workspace-navigation.spec.ts --project=chromium`: 34건. 첫 실행은 33건 통과·1건 실패(`상세에서 사본을 삭제할 때 취소와 실패는 편집을 유지하고 확인하면 사본과 복구본만 지운다`가 마지막 카드 클릭에서 60초 제한 초과, 같은 머신에서 다른 작업이 돌아 직후 잰 1분 load average가 104), 그 검사만 다시 실행해 통과(7.6초), 같은 명령을 다시 실행해 34건 통과(57.6초).
- 같은 환경 변수로 `tests/browser/documents/document-links.spec.ts --project=chromium`(문서·일정 상세의 슬라이드 링크, `/links/slide/…`): 29건 통과.
- 새 검사 2건과 기존 로딩 검사 1건을 Firefox·WebKit에서 실행: 6건 통과.
- `npm run build`, `npm run build:edge`, `npm run check:structure`(807개, 오류 0), `npm run check:architecture`(484개 모듈, 위반 0), 변경한 소스·검사 파일의 `npx prettier --check`, `git diff --check` 통과.
- 실행하지 않은 것: 세 엔진 전체 브라우저 검사, 실제 배포 환경에서의 묶음 요청.

전체 검증(2026-11-26, 커밋 `2b5e987`): `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 962건 통과(실패·취소·skip 0), `npm run check:structure`·`check:architecture`·`npm run build`·`npm run build:edge` 통과. `tests/browser/slides`·`workspace-navigation`·`document-links` 브라우저 검사를 Chromium·Firefox·WebKit에서 실행해 189건 통과.

## 2026-11-25 — 슬라이드 백업·복구 도구가 자료를 한 번에 하나씩, 필요한 횟수만 읽기 (#242)

슬라이드 자료는 하나에 25MiB까지이고 저장소는 자료마다 현재 revision과 직전 10개를 보관합니다. 백업·복구 도구는 이 파일들을 필요 이상으로 메모리에 올리고 여러 번 읽었습니다. 외부 복구의 `readSlideBackup`은 백업의 슬라이드 원본 전부를 `Map` 하나에 담은 뒤에야 복구를 시작했고, `S3SlideBlobStore.install`은 버킷에 이미 있는 객체를 통째로 내려받아 백업의 사본 옆에 들고 비교했습니다. 사내 백업은 파일을 복사한 뒤 사본 전체를 다시 읽어 해시를 계산했고, 사내 복구는 같은 전체 확인을 두 번(`restore.mjs`와 `restoreSlideStore`) 한 뒤 복사하고 또 읽었습니다.

백업 형식·파일 배치·manifest 버전·DB 스키마·지원 버전·오류 문구는 바꾸지 않았습니다.

- 외부 복구: `readSlideBackup`은 원본을 조각으로 읽어 크기와 SHA-256만 확인하고 내용 대신 파일 경로를 돌려줍니다. `restoreSlides`가 원본을 하나씩 읽어 `install`에 넘기고, `install`은 지금처럼 넣기 직전에 크기 한도와 SHA-256을 다시 확인합니다. 버킷에 이미 있는 객체는 내려받는 조각을 바로 해시에 넣어 비교하므로 메모리에 쌓이지 않습니다.
- 사내 백업·복구: 파일을 1MiB 조각으로 한 번 읽으면서 해시를 계산하고, 복사할 때는 같은 조각을 대상 파일에 씁니다. `restoreDatabase`는 쓰기 전 전체 확인(`verifySlideBackup`)을 한 번만 하고 그 결과를 `restoreSlideStore`에 넘깁니다. 확인·거절 순서는 그대로입니다.
- 외부 백업(`backupSlides`)은 이미 원본을 하나씩 받아 확인하고 쓰므로 바꾸지 않았습니다. 같은 복구의 이미지(`readExternalBackup`의 이미지 `Map`, 하나에 10MiB까지)는 이 작업 범위가 아니어서 그대로입니다.

| 항목(자료 3개인 검사용 저장소에서 센 값) | 이전 | 이후 |
| --- | --- | --- |
| 외부 복구: 백업을 읽은 뒤 메모리에 남는 원본 | 3(전부) | 0 |
| 외부 복구: 넣는 동안 동시에 올라와 있는 원본 | 3(전부) | 1 |
| 외부 복구: 백업 원본 하나를 읽는 횟수 | 1 | 2(확인 1, 넣기 1) |
| 외부 복구 재실행: 이미 있는 객체 내려받기 | 3(객체마다 1), 통째로 보관 3 | 3(객체마다 1), 통째로 보관 0 |
| 사내 백업: 파일 하나를 읽는 횟수 | 2, 통째로 올림 1 | 1, 통째로 올림 0 |
| 사내 복구: 파일 하나를 읽는 횟수 | 4, 통째로 올림 3 | 2, 통째로 올림 0 |

메모리를 묶는 대신 달라진 점은 두 가지입니다. ① 외부 복구는 백업 원본을 디스크에서 두 번 읽습니다. "원본 하나라도 잘못이면 아무것도 쓰지 않는다"를 지키려면 전체 확인을 먼저 끝내야 하고, 내용을 들고 있지 않으려면 넣을 때 다시 읽어야 하기 때문입니다. ② 이전에는 확인한 바이트를 그대로 넣었으므로 복구 도중 백업 폴더가 바뀌어도 영향이 없었습니다. 이제는 확인 뒤에 바뀐 원본을 넣기 직전 검사가 거절하며, 그 앞의 원본은 이미 버킷에 들어가 있습니다. 들어간 것은 모두 해시가 확인된 내용이고 슬라이드 행은 넣지 않은 상태여서, 백업 폴더를 되돌리고 같은 복구를 다시 실행하면 끝납니다(네트워크 오류로 중간에 멈춘 기존 경우와 같은 상태). 운영 안내에 복구 중 백업 폴더를 바꾸지 않도록 적었습니다. 사내 쪽은 복사한 사본을 다시 읽는 대신 복사하는 바이트로 해시를 계산합니다. 원본에서 읽어 대상에 쓴 바이트가 기록된 해시와 같다는 것은 그대로 확인하지만, 쓴 파일을 되읽어 확인하지는 않습니다.

이미 있는 객체를 내려받지 않고 같은지 판정하는 방법은 조사만 하고 적용하지 않았습니다. 외부 사이트(`R2SlideBlobStore.write`)는 `bucket.put`에 `sha256`을 주지 않고, 복구 도구의 `PutObjectCommand`도 체크섬을 지정하지 않으므로 어떤 객체에도 저장된 SHA-256이 없습니다. HEAD로 얻는 것은 크기와 ETag(한 번에 올린 객체는 올릴 때 계산한 MD5)뿐입니다. 크기와 MD5가 같다는 것은 우연한 차이를 가려낼 수는 있어도, 충돌을 만들 수 있는 MD5여서 SHA-256 비교와 같은 보장이 아니고 지금 저장된 바이트를 읽어 본 결과도 아닙니다. 그래서 내려받기는 유지하고 메모리만 줄였습니다. 내려받기를 없애려면 객체를 올릴 때 SHA-256을 함께 저장해야 하는데(사이트의 `put`과 도구의 PUT 모두), 객체에 남는 정보가 바뀌는 일이어서 [DB 변경 지침](DATABASE_CHANGES.md)의 승인과 실제 R2에서 HEAD 응답을 확인하는 절차가 먼저 필요합니다.

검증(2026-11-26, Node.js 22.23.1·PostgreSQL 17): `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin`과 임시 `SLIDE_FILES_DIR`로 `node --test --test-concurrency=1 tests/slides/*.test.mjs tests/transfer/*.test.mjs tests/sync/recovery/sync-backup-compatibility.test.mjs` 15개 파일 100건 통과(실패·skip 0). `check:structure`(오류 0)·`check:architecture`(위반 0) 통과. 추가한 검사 5건 가운데 횟수를 세는 3건은 수정 전 `server/`·`scripts/`에서 실패합니다: 사내 백업·복구의 파일별 읽기 횟수(`fs`의 `openSync`·`copyFileSync`·`readFileSync` 호출을 셈, 이전 2·4), 외부 복구에서 동시에 올라온 원본 수와 통째로 보관한 내려받기(`readFile` 호출과 메모리 버킷으로 셈, 이전 3·3), 확인 뒤 바뀐 원본의 거절(이전에는 거절 없이 끝남). 나머지 2건(현재 revision의 내용이 해시와 다르면 사내·외부 모두 백업을 만들지 않음)은 수정 전에도 통과하는 기존 보장의 검사입니다. 횟수는 호출 수이며 실제 메모리 사용량이나 25MiB 자료·실제 R2에서의 동작은 측정하지 않았습니다. AWS SDK 응답 본문을 조각으로 읽는 것은 로컬 HTTP 서버를 상대로 실제 SDK(3.1156.0)에서 따로 확인했습니다.

전체 검증(2026-11-26, 커밋 `ce1b126`): `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 967건 통과(실패·취소·skip 0), `npm run check:structure`·`check:architecture`·`npm run build`·`npm run build:edge` 통과. 화면 변경이 없어 브라우저 검사는 실행하지 않았습니다. 실제 R2와 25MB 자료로는 확인하지 않았습니다.

## 2026-11-25 — 새 업무 표시 판정을 셀마다 하던 문제(#239)

PR #205가 `Grid.tsx`의 `GridCell`에 `useNewTask(c.key === "title" ? task : null)`을 넣으면서, 훅이 없던 셀 컴포넌트가 작업명이 아닌 셀에서도 `useReducer`·`useEffect`와 `Date.parse(serverNow())`를 실행했습니다. `serverNow()`는 `Date`와 ISO 문자열을 만들고 호출한 쪽이 그 문자열을 다시 숫자로 읽었습니다. 행은 가상 스크롤이지만 열은 모두 그리므로, 표를 한 번 그릴 때마다 셀 수만큼 훅이 돌고 화면에 들어오는 행마다 열 수만큼의 passive effect가 등록됐다가 바로 끝났습니다.

`RowBody`가 행마다 한 번 `useNewTask(task)`로 판정해 작업명 셀에만 `newTask`(boolean)로 넘깁니다. `GridCell`은 다시 훅이 없는 컴포넌트이며, 원시값만 추가로 받으므로 `memo` 비교는 그대로 동작합니다. 12시간이 지나면 그 행의 `RowBody`만 다시 그려지고 값이 바뀐 작업명 셀만 갱신됩니다. 편집 중 숨김은 전과 같이 셀이 정합니다. `api.ts`에 같은 서버 시계의 밀리초 값을 주는 `serverNowMs()`를 추가했고 `serverNow()`는 이 값을 ISO 문자열로 바꿉니다. `NewTaskMark.tsx`의 판정과 만료 타이머는 `serverNowMs()`로 비교합니다. 셀 호출만 쓰던 `null` 인자는 없앴습니다. 표시 위치·글자·스타일, 편집 중 숨김, 생성 12시간 후 열린 화면에서의 해제, 엑셀로 가져온 업무 제외와 업무 상세·주간 할 일·사본·휴대폰·슬라이드 `NEW`의 동작은 바뀌지 않았습니다. 서버·저장 형식·CSS 변경은 없습니다.

측정: 커밋하지 않은 임시 계수기를 `useNewUntil`에 넣고 수정 전·후 빌드를 Chromium 1366×900에서 비교했습니다. 새 업무 120건인 팀을 열면 28행×56열(1,568셀)이 그려집니다. 이때 훅 실행과 passive effect는 각각 1,568회에서 28회로 줄었고, 맨 아래로 스크롤해 28행이 모두 바뀔 때도 1,568회에서 28회로 줄었습니다. 같은 브라우저에서 시각을 2,600번 구하는 데 문자열 왕복은 약 1.2ms, 숫자 계산은 약 0.2ms였습니다. 이 수치는 로컬 측정값입니다.

검증: `npm run build` 통과, `npm run check:structure` 804개 파일 오류 0, `npm run check:architecture` 482개 모듈 위반 0, 바꾼 소스 4개의 `prettier --check`와 `git diff --check` 통과. `tests/browser/sheet/new-task-mark.spec.ts`에 열어 둔 표에서 작업명 편집 중 표시가 숨었다가 돌아오고, 화면을 떠나지 않은 채 11시간 59분에는 남고 12시간이 지나면 사라지는 검사를 추가했습니다. 이 검사는 단독 실행에서는 수정 전 빌드에서도 통과했고, 다른 spec 뒤에 실행할 때의 실패는 아래 검사 보정에서 고쳤습니다. Chromium에서 표시를 확인하는 `new-task-mark`·`sheet-presence`·`calendar-weekly-tasks`·`detail-emoji-copy` 16건이 통과했고, `new-task-mark`는 세 브라우저 12건이 통과했습니다. Chromium의 `workspace`·`workspace-navigation`·`row-menu`·`selection-copy-undo`·`sheet-clone-editing`·`slide-team-files` 212건은 211건 통과·1건 실패였습니다. 실패한 `workspace-navigation.spec.ts:123`(캘린더 편집 중 뒤로가기)은 단독 3회와 20회 반복에서 모두 통과했고, 수정 전 소스(`340938c`)의 빌드에서는 20회 반복 중 1회가 같은 오류로 실패해 이번 변경과 무관한 간헐 실패로 봅니다.

검사 보정(2026-11-26): 추가한 검사는 다른 spec 뒤에 실행하면 세 브라우저 모두 마지막 단계(12시간 뒤 해제)에서 실패했습니다. Chromium에서 `calendar-improvements`·`document-input`·`document-download`·`document-sync` 뒤에 실행해 재현했습니다(72건 통과·이 검사 1건 실패). 원인은 앱이 아니라 검사가 서버 시각을 흉내 내는 방식이었습니다. ① 사내 서버의 `/api/tasks` 조회 응답(캐시한 본문·304)에는 `X-Server-Time`이 없어 앱이 `Date` 헤더로 시계를 맞추는데, 검사는 `X-Server-Time`만 옮겼습니다. 시각을 건너뛴 뒤 앱이 `/tasks`를 다시 읽으면 앱의 서버 시계가 건너뛴 만큼 되돌아갔고, 뒤따르는 다른 응답이 다음 건너뛰기 전에 도착해야만 바로잡혔습니다. 앞선 검사들로 서버 응답이 느려지면 그 응답이 두 번째 건너뛰기 뒤에 도착했고, 만료 확인은 약 12시간이 남았다고 보고(기록한 값 43,109,306ms) 60초 뒤로 미뤘습니다. 실패한 실행에서도 만료 확인은 두 번의 건너뛰기에서 모두 실행됐고, 시계가 맞은 실행에서는 확인 직후 행이 다시 그려져 표시가 사라졌습니다. ② 옮길 양을 Node에서 정해 응답에 적었으므로 건너뛰기와 엇갈린 응답은 페이지 시계와 어긋났습니다. 통과한 단독 실행에서도 새 값이 적힌 응답이 건너뛰기 전에 처리돼 시계가 90초 앞서 있었습니다(남은 시간 −120,346ms, 맞는 값은 약 −30,000ms). 이제 Node는 응답을 넘긴 시각(`x-passed-at`)만 붙이고, 앱이 `X-Server-Time`·`Date`를 읽는 순간에 페이지가 자기 시계와의 차이를 더합니다. 헤더 읽기와 `performance.now()` 기록은 같은 동기 구간이므로 건너뛰기와 엇갈린 응답도 페이지 시계와 맞습니다(응답을 붙잡은 재현에서 남은 시간 −30,066ms). 검사가 끝날 때 처리 중이던 route가 다음 검사를 `route.fetch: Test ended`로 실패시키지 않도록 `afterEach`에서 route를 해제합니다. 앱 코드는 바꾸지 않았습니다.

보정 검증: `/tasks` 외의 응답을 두 번째 건너뛰기 뒤까지 붙잡는 임시 코드로 Chromium에서 고치기 전 도우미는 3회 모두 실패, 고친 도우미는 3회 모두 통과했습니다. 끝나지 않는 `route.fetch`를 남기는 임시 코드로는 `afterEach`가 없을 때 다음 검사가 실패하고 있을 때 통과했습니다. 임시 코드는 커밋하지 않았습니다. 고친 뒤 위 네 spec과 `new-task-mark`를 세 브라우저에서 실행해 228건 중 226건 통과·2건 skip(`document-input.spec.ts:748`, Chromium 전용)·실패 0이었고, `new-task-mark` 단독 `--repeat-each=10`은 Chromium 40건이 통과했습니다. `afterEach`를 넣기 전의 같은 세 브라우저 실행은 225건 통과·2건 skip·1건 실패(WebKit에서 다음 검사가 `route.fetch: Test ended`)였습니다.

전체 검증(2026-11-26, 커밋 `be9f0f3`): `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 962건 통과(실패·취소·skip 0), `npm run check:structure`·`check:architecture`·`npm run build`·`npm run build:edge` 통과. `new-task-mark`와 핵심 검사 8개 파일(`workspace-navigation`·`row-menu`·`selection-copy-undo`·`sheet-clone-editing`·`calendar-improvements`·`document-input`·`document-download`·`document-sync`)을 Chromium·Firefox·WebKit에서 실행해 328건 통과·2건 skip(Chromium 전용 검사)·실패 0. 앞선 실행(커밋 `76788cb`)에서는 다른 작업의 CPU 부하와 겹쳐 `sheet-clone-frozen-compatibility`가 120초 제한을 넘겼고, 그 파일의 단독 재실행과 이번 전체 재실행에서는 통과했습니다.

## 2026-11-24 — 사내에서 정한 아바타를 외부(팀) 사이트에 그대로 표시

외부 사이트에서 모든 구성원이 기본 초록색·이름 첫 글자로 보이던 원인은 저장 실패가 아니었습니다. 로컬 외부 경로(Pages 진입점 → gateway → Edge 핸들러 → PostgreSQL 17)에서 외부 `PATCH /auth/profile`은 200으로 저장·유지됐습니다. 구성원 동기화가 이름·이메일·역할·활성 상태만 보내 사내 색·글자·이미지가 외부로 전혀 전달되지 않는 것이 원인입니다. 실제 배포 환경(Supabase Edge·Cloudflare)의 외부 저장은 확인하지 않았습니다.

[DB 변경 지침](DATABASE_CHANGES.md)에 따라 변경안(`draft/avatar-sync-proposal.md`)을 제시했고, 사용자가 2026-11-24 다음을 승인했습니다.

1. 구성원 브랜치에 `avatars.json`(`graeboard-team-avatars` v1)과 `avatars/<사용자 UUID>.txt`를 추가합니다. `directory.json` v1·DB 스키마·동기화 프로토콜은 바꾸지 않습니다. 대안이던 명단 v2 인라인과 `person` 레코드 확장은 채택하지 않았습니다.
2. 외부에서 따로 정한 아바타는 사내 값으로 덮어씁니다.
3. 외부 프로필 창은 읽기 전용 보기·안내·**닫기**만 둡니다.
4. 탈퇴자는 외부에 남은 마지막 동기화 값으로 표시합니다.
5. `site_meta.directory_hash` 기록 규칙을 `<명단 해시>:<아바타 목록 해시>`로 바꿉니다. 컬럼은 추가하지 않습니다.

형식과 반영 규칙은 [데이터 형식](DATA_FORMAT.md#팀별-외부-사이트-계정과-승인)에 있습니다.

| 항목 | 내용 |
| --- | --- |
| 버전 | SQLite v35, PostgreSQL site v3·team v4, 동기화 프로토콜, `directory.json` v1 모두 그대로. 새 형식은 `avatars.json` v1과 이미지 파일 |
| 실행 명령·점검 시간 | 없음. 쓰기 중단·변환 없이 배포만으로 적용 |
| 배포 순서 | 제약 없음. 이전 외부는 새 파일을 무시하고, 새 외부는 반영 표시에 아바타 해시가 없으면 head가 같아도 이어서 반영. 관례대로 외부 먼저 권장 |
| 기존 데이터 | 사내 DB는 읽기만 함. 외부 `users`의 색·글자·이미지가 첫 반영 때 사내 값으로 바뀜(외부에서 따로 정한 값 포함). 이름·이메일·역할·승인·세션·업무 데이터는 그대로 |
| 복구·되돌리기 | 외부만 되돌리면 새 파일을 무시하고 마지막 반영값을 유지(외부 아바타 수정이 다시 가능, 재배포 시 사내 값으로 덮임). 사내만 되돌리면 목록 갱신이 멈추고 파일은 부모 트리에서 이어져 남음. 데이터 손실 없음 |
| 제한 | 사진은 Git 이력에 남아 이력 재작성 없이는 지울 수 없음. 이 기능 배포 전에 탈퇴한 사람은 외부에 값이 없어 기본값으로 표시 |

크기는 실측했습니다(편집기와 같은 160×160 PNG data URL 46K~88K자, 상한 150,000자). 명단에 이미지를 넣는 안은 20명이면 1.3MB로 512KiB 상한을 넘고, 바뀔 때마다 전체를 다시 쓰고 받습니다. 채택한 안의 목록은 20명 3KB이고, 이미지 하나의 검증·해시가 약 0.25ms이며, 바뀐 사람의 이미지만 오갑니다.

검증: 목록 형식·거절 규칙·한 커밋 게시·바뀐 이미지만 쓰기·변경 없을 때 쓰기 없음·이미지 삭제·이전 게시자 호환(`tests/sync/transport/sync-directory-avatars.test.mjs`, 실제 Git CLI). 실제 SQLite·Git·PostgreSQL 17 통합(`tests/site/team-site.test.mjs`)으로 다음을 확인했습니다.

- 외부 아바타 변경 403, 같은 값 저장 200.
- 외부에서 정한 값을 사내 값으로 덮어씀.
- 이미지 22개 중 첫 확인 20개, 다음 확인 2개.
- 변경이 없으면 새 커밋·이미지 요청·외부 쓰기(`control_meta.revision`)가 없음.
- 역할만 바뀌면 이미지 요청 0회.
- 콜론 없는 이전 반영 표시에서 head가 같아도 아바타를 이어서 반영.
- 탈퇴자의 마지막 아바타 표시. bootstrap이 이미 읽는 계정 목록에서 채우므로 control 트랜잭션 수가 탈퇴자가 있어도 2회로 main과 같음(리뷰 반영, 별도 조회를 넣은 이전 구현은 3회).

외부 모드 화면은 내부 서버의 실제 값으로 bootstrap 응답만 외부 모드로 바꿔 구성원 목록의 이미지·글자·색과 읽기 전용 프로필 창을 확인했습니다(`tests/browser/sync/data-sync.spec.ts`, Chromium·Firefox·WebKit). 실행 결과: `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 960건 통과(건너뜀 0), `npm run build`, `npm run build:edge`, `npm run check:structure`(오류 0), `npm run check:architecture`(위반 0), 관련 브라우저 검사 Chromium 41건·Firefox/WebKit 24건 통과. 리뷰 반영(탈퇴자 아바타를 이미 읽은 계정 목록에서 채움) 뒤 `npm test` 960건, `npm run build`, `npm run build:edge`, `team-site`, 팀 사이트 브라우저 검사를 다시 통과했습니다.

## 2026-11-24 — 외부 사이트 휴대폰에서 지금 동기화 찾기와 팀장의 연결 조회

운영 외부 사이트를 휴대폰으로 연 시스템 관리자가 설정에서 **지금 동기화**를 찾지 못했습니다. 버튼은 팀 설정의 **외부 동기화** 탭에 그대로 있었고, 외부·휴대폰 폭에서도 표시·실행됩니다. 원인은 두 가지였습니다. ① 760px 이하에서 설정 메뉴의 묶음 제목(팀·시스템)을 숨겨, 이름이 같은 시스템 **외부 동기화**(팀 가져오기 화면)와 팀 탭이 구분되지 않았습니다. ② 390px에서 팀 탭 줄의 마지막 **외부 동기화**가 '외'까지만 보였습니다. 그래서 사용자는 메뉴 줄의 시스템 항목을 눌렀습니다. 화면 이름·탭 구조는 바꾸지 않고 CSS만 고쳤습니다. 760px 이하에서는 묶음 제목을 메뉴 줄에 표시하고, 700px 이하에서는 묶음마다 한 줄로 두어 제목 옆의 항목만 가로로 스크롤합니다. 같은 폭에서 팀 탭의 좌우 여백을 18px에서 8px로 줄여 360px에서도 다섯 탭이 모두 보입니다. 데스크톱 배치는 그대로입니다.

재현 중 시스템 관리자가 아닌 외부 팀장의 문제도 확인했습니다. `TeamSyncSettings`는 팀장에게 상태 조회와 연결 조회(`GET /api/admin/teams/:id/connection`)를 함께 요청합니다. 사내 서버는 팀장을 허용하지만 외부 서버는 시스템 관리자만 허용해 403을 돌려줬습니다. 그 결과 처음 5초 동안 상태·실행 버튼이 보이지 않았고, 지금 동기화를 누르면 실행 뒤 다시 조회할 때 "동기화 실행 후 상태 조회 실패: 시스템 관리자만 사용할 수 있습니다."가 표시됐습니다. 사내·외부 동일 원칙에 따라 외부 서버의 연결 조회만 사내처럼 그 팀의 팀장에게 허용했습니다(`ctx.team`의 `manage` 검사, 다른 팀 팀장·팀원은 403). 연결 변경(`PUT`)과 이관은 계속 시스템 관리자 전용입니다. 외부 조회 응답은 `switchJob`·`teamId`·`profileId`·`revision`과 프로필별 `profileId`·`name`·`teamId`·`replaces`·`repository`만 담고 토큰·바인딩·비밀값은 없습니다. 이관 중(`switchJob.hasMore`)에는 팀장도 실행 버튼 대신 진행 안내를 보고, **이어서 연결 이관**·**중단**은 이관 API를 쓰는 시스템 관리자에게만 표시합니다. 사내 연결 조회에는 `switchJob`이 없어 사내 화면은 바뀌지 않습니다. 이관 중 외부 서버의 실행 API를 코드로 확인했습니다. `POST …/sync/run`은 거절 상태 코드를 주지 않습니다. 대신 동기화 lease 획득(`worker/sync/sync-store.mjs`의 `acquire`)이 열린 유지보수 작업(`profile-switch`) 때문에 실패해 `busy`로 아무 작업도 하지 않습니다. 일시정지·재개는 409 "정리가 진행 중입니다."로 거절합니다. 이번에는 고치지 않았습니다. DB·저장·동기화 형식은 바뀌지 않았습니다. 배포 안내: 팀장 연결 조회는 외부 서버(Supabase Edge) 코드 변경이므로 외부 사이트도 함께 배포해야 반영됩니다.

검증: Node.js 22.23.1·PostgreSQL 17.11에서 `TEST_PG_BIN=… npm test` 958건 통과. `tests/site/worker-api.test.mjs`는 이관 중의 팀장 조회 허용·응답 필드 전체·다른 팀 팀장과 팀원 403·팀장 `PUT` 403을 확인하며, 수정 전 worker 코드에서는 403으로 실패합니다. `npm run build`·`npm run build:edge` 통과. `mobile`·`external-loading`·`data-sync`·`team-sync-indicator`·`sync-setup`·`sync-log`·`settings` 브라우저 검사를 세 브라우저에서 실행해 246건 통과·6건 skip·15건 실패였습니다. 실패 중 12건(`mobile` 일정 추가 간격·모드 전환 빈 줄·꼬리 메모 전체 화면, `team-sync-indicator` 휴대폰 한 줄)은 `origin/main`(443f9e1)에서도 같은 브라우저에서 실패합니다. 나머지 3건(`sync-setup` 885·565, `sync-log` 406, 각각 한 브라우저)은 `server/slides/slide-file-sync.mjs`의 타이머가 닫힌 시험 DB를 읽은 "database is not open"이었고, 세 번씩 다시 실행해 27건 모두 통과했습니다. 새 `mobile` 검사 3건(외부 관리자의 묶음 구분·탭 폭·지금 동기화, 팀장의 연결 설정·지금 동기화, 팀장의 이관 중 안내)은 세 브라우저에서 통과합니다. 수정 전 화면에서는 앞의 두 검사가 실패합니다. 외부 응답은 route fixture이며, 실제 외부 배포와 휴대폰 실기기 확인은 하지 않았습니다.

## 2026-11-25 — 업무 상세 헤더 제목에 입력 커서가 생기던 문제

PR #229 확인 중, 스크롤해 헤더에 나타난 업무 제목을 누르면 말줄임 뒤에 입력 커서가 깜박이고 방향키로 움직인다는 지적이 있었습니다. 헤더 제목(`.task-detail-header-title`)은 편집할 수 없는 일반 글자였지만 선택할 수 있었습니다. 누르면 세 엔진 모두 그 글자 안에 접힌 선택(`Selection.type` "Caret")이 생기고 포커스는 대화상자로 갑니다. 이 선택은 평소에는 그려지지 않습니다. 그러나 브라우저의 캐럿 브라우징(Chrome·Edge·Brave·Firefox의 F7)이 켜져 있으면 커서로 그려지고 방향키로 움직입니다. Chromium·Firefox에서 캐럿 브라우징을 켜고 재현했습니다. 커서가 잘린 글자로 들어가면 `overflow: hidden` 칸이 옆으로 밀려(`scrollLeft` 65) 제목과 커서 사이가 비어 보였습니다. 같은 설정에서는 main의 **업무 상세** 글자도 눌러서 방향키로 커서를 옮길 수 있어, 이번 변경이 기존 동작을 잘린 긴 제목에서 드러나게 한 것입니다. 표시 전용인 헤더 제목에만 `user-select: none`을 주어, 눌러도 선택·커서가 제목 안에 생기지 않게 했습니다. 공용 `Modal`의 h2와 다른 대화상자, 대화상자 이름·포커스(Esc 닫기, Tab 이동), 본문 제목·문서 편집은 바뀌지 않았습니다. 화면의 new 표시가 없던 것은 그 업무가 만든 지 12시간이 지났기 때문입니다.

검증: `tests/browser/documents/task-detail-header-title.spec.ts`가 헤더 제목의 앞과 말줄임 끝을 누른 뒤와 방향키 뒤에 선택이 제목 안에 없음, 편집 칸에 포커스가 없음, 제목 칸이 밀리지 않음, Esc 닫기, Tab이 대화상자 안에서 움직임을 확인합니다. Firefox는 캐럿 브라우징을 켜고 실행합니다. 수정 전 빌드에서는 세 엔진 모두 실패했습니다. 실행 환경과 건수는 PR에 기록합니다.

## 2026-11-24 — 업무 상세 헤더에 스크롤로 가려진 업무 제목 표시

업무 상세에서 아래로 스크롤하면 본문 맨 위의 제목이 사라져 어떤 업무인지 알기 어려웠습니다. 본문 제목 영역(`.task-detail-title`)이 완전히 가려지면 헤더의 **업무 상세** 자리에 저장된 업무 제목을 한 줄로 보이고, 제목이 다시 보이면 **업무 상세**로 돌아갑니다. `Panels.tsx`의 `TaskDetailHeaderTitle`이 `RowPanel`의 `titleAction` 맨 앞에서 `IntersectionObserver`로 가려짐만 감지해 자기 상태를 바꾸므로, 스크롤마다 다시 그리지 않고 속성·문서 편집기도 다시 그리지 않습니다. 대화상자 이름은 화면에서만 숨긴 `Modal`의 h2가 계속 맡아 항상 **업무 상세**이며, 헤더 제목은 `aria-hidden`입니다. 표시 중에는 제목 묶음의 `flex-basis`를 0으로 바꿔 원래 차지하던 폭 안에서만 말줄임하므로 오른쪽 버튼은 움직이거나 줄바꿈하지 않습니다. 링크 복사·전체 페이지 버튼은 제목 바로 뒤를 따릅니다. 전체 제목은 `title` 속성으로, 빈 제목은 **제목 없는 업무**로 보입니다. `Modal`·일정 상세·꼬리 메모 전체 페이지는 바뀌지 않았고 서버·저장 형식도 그대로입니다. 휴대폰 폭(390px)에서는 업무 동작 세 버튼이 같은 줄에 있어 제목이 앞 몇 글자만 보입니다.

검증: 스크롤 전·후 표시, 버튼 위치 유지, 본문에서 고친 제목·긴 제목·빈 제목, 전체 페이지(`tests/browser/documents/task-documents.spec.ts`), 720·480·390·360·320px(360px 이하 두 줄 헤더 포함, `tests/browser/platform/mobile.spec.ts`), 사본 업무 상세(`tests/browser/sheet-clones/sheet-clone-editing.spec.ts`). 실행 환경과 건수는 PR에 기록합니다.

## 2026-11-24 — 슬라이드 편집 화면 상단의 링크 복사와 제목 길이만큼의 제목 칸

- 요청(2026-11-24, 사용자): CanvaSlide **Share → 링크 복사**로 복사한 주소가 사내에서만 열리므로, 외부에서도 열리는 공유 링크 복사 버튼을 상단 제목 오른쪽에 두고 누르면 목록에서 연 것과 같은 상세 화면으로 들어오게 하기. 상단 제목을 고칠 때 입력 칸이 제목 길이만큼만 차지하게 하기. 버튼은 업무 상세의 링크 복사와 같은 방식(`/links/slide/<팀>/<자료>`)으로 정했습니다.
- 원인: 편집기 공유는 CanvaSlide 원본 대화상자를 그대로 쓰고 `SlideEditorFrame`의 `share-create`가 `location.origin` + `/slides?team=…&share=…`를 돌려줍니다. 이 스냅샷은 24시간 동안 만든 사이트에만 저장되므로 사내에서 만든 주소는 외부에서 열리지 않습니다. 원본 기능이므로 바꾸지 않았습니다. 제목 칸은 `.slide-editor-title`의 `flex: 1`로 남는 공간 전체를 차지했습니다.
- 변경: ① `SlideEditorFrame` 머리줄의 제목 바로 뒤에 기존 `CopyDocumentLinkButton`(`DocumentLinkTarget`의 `slide`)을 둡니다. 저장된 팀 자료(`teamFile`)일 때만 보여 저장 전 새 자료·임시 공유 사본에는 없고, 열람자에게는 보입니다. 업무 상세 머리글처럼 테두리 없는 아이콘입니다. 편집기 배포본이 없을 때의 대체 머리줄(`SlidesWorkspace`)도 자료가 정해져 있으므로 같은 버튼을 둡니다. ② 제목 칸은 시트 탭 이름 편집기와 같은 방식으로 숨긴 같은 글자(빈 제목은 자리 표시 문구)가 inline-grid 칸의 폭을 정합니다. 측정 스크립트와 `field-sizing`은 쓰지 않습니다. 칸이 `min-width: 0`인 flex 항목이라 긴 제목은 남는 공간까지만 늘고 입력 안에서 스크롤되며, 오른쪽 버튼은 `.heading-actions`의 `margin-left: auto`로 제자리에 있습니다. ③ 700px 이하에서는 입력 글자가 `max(16px, 1em)`(`styles.css`)이어서 숨긴 글자가 13px이면 390px 화면의 짧은 제목도 칸 안에서 스크롤되던 것을 검사로 재현했고, 숨긴 글자에도 같은 크기를 줍니다.
- 저장 형식·API: 바꾸지 않았습니다. 화면만 바뀝니다.
- 좁은 화면: 버튼이 하나 늘어 320px에서 제목 칸이 92px에서 60px로 줄었습니다. 기존 검사(`상세에서 사본을 삭제할 때…`)의 머리줄 버튼 수(5→6)와 320px 제목 폭 기준(70px 초과→55px 초과)을 고쳤습니다.
- 검증: `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 960건 통과(실패·skip 0). `npm run build`·`npm run build:edge`·`check:structure`(오류 0)·`check:architecture`(위반 0) 통과. 브라우저: `slide-team-files.spec.ts`에 제목 칸 폭(글자 입력·삭제에 따라 바뀜, 빈 제목은 자리 표시 문구 폭, 긴 제목은 입력 안 스크롤, 링크 복사가 제목 바로 뒤, 다른 버튼 위치 불변, 머리줄 넘침 없음, 1366·390px)을 추가하고, 새 자료·저장 뒤·임시 공유·열람자·편집기 배포본 없음의 버튼 표시 조건을 기존 검사에 더했습니다. `document-links.spec.ts`에 상단 링크 복사 → 주소·제목 HTML, 그 주소로 들어와 같은 편집 화면, 업무 문서에 붙이면 제목 링크(`/links/slide/…`로 저장)를 추가했습니다. 두 spec을 Chromium·Firefox·WebKit에서 165건 통과. 스크린샷은 `draft/evidence/slide-header-*.png`(실제 서버, 모의 응답 아님).

## 2026-11-24 — 슬라이드 링크를 붙여넣으면 슬라이드 제목 링크로

- 요청(2026-11-24, 사용자): CanvaSlide 링크를 붙여넣으면 주소가 그대로 들어가므로 슬라이드 제목으로 붙여넣기. 업무 링크와 같은 `/links/…` 내부 링크로 저장해 사내·외부 양쪽에서 열리게 하는 것으로 정했습니다.
- 원인: 슬라이드 주소 `/slides?file=<자료>`와 임시 공유 `/slides?team=…&share=…`는 query가 있어 `documentLinkTarget`이 내부 링크로 보지 않았고, 내부 링크 모양에도 슬라이드가 없었습니다. 그래서 외부 링크 경로(`/api/link-title`)로 빠져 페이지 HTML 제목이나 주소만 얻었습니다.
- 변경: ① 새 경로 `/links/slide/<팀>/<자료>`(`shared/documents/document-links.js`). 메모 링크처럼 팀을 포함합니다. 슬라이드 화면이 한 팀의 자료만 열기 때문입니다. 주소 생성은 기존 `documentLinkPath`·`documentLinkUrl`·`copyDocumentLink`가 그대로 맡습니다. ② 붙여넣기: `documentLinkTarget(href, teamId)`가 같은 사이트의 `/slides?file=<자료>`를 `DocumentLinkContext`의 현재 팀 자료로 해석합니다. 슬라이드 화면이 이 주소를 읽는 기준과 같습니다. 임시 공유 주소와 다른 query는 이전처럼 일반 링크입니다. ③ 제목: `/document-links`에 슬라이드를 더했습니다. 사내는 `SqliteSlideFileRepository.titles`, 외부는 같은 팀 트랜잭션 안의 `slideFileTitles`로 링크된 팀마다 한 문장씩 읽습니다. 슬라이드 링크가 없으면 슬라이드 저장소를 읽지 않습니다. 외부는 `withData`가 호출자의 `first` 문장을 받도록 넓혀 트랜잭션을 여는 왕복에서 `graeboard_slides.slide_files`가 있는지 함께 묻습니다. 스키마가 없는 사이트에서는 슬라이드 링크만 빠지고 다른 링크는 그대로 답합니다. 권한 없는 팀과 삭제한 자료는 다른 링크처럼 응답에서 빠집니다. ④ 열기: `openSlideLink`가 열린 상세를 각자의 저장 경로로 닫고, 캘린더·인사이트가 바쁘지 않을 때까지 기다립니다. 이어 `navigateWorkspace`나 `workspaceRoute.navigate("slides", arrive)`로 주소 `/slides?file=<자료>`·팀·화면을 한 렌더에 바꾸고, `SlidesWorkspace`를 그 자료로 다시 엽니다. 처음에는 기다리지 않았는데, 일정 상세에 저장할 입력이 있을 때 저장이 네트워크를 기다리는 동안 갱신되지 않은 `calendarBusy`로 이동이 거절되는 것을 브라우저 검사로 재현했습니다(Chromium 3/3 실패, 기다리도록 고친 뒤 3개 브라우저 통과). `/links/slide/…`로 들어오면 화면 경로를 읽기 전에 주소와 처음 팀을 정하고, 속하지 않은 팀이면 `/`에서 열 수 없다고 안내합니다. ⑤ 제목 따라가기: 다른 링크처럼 문서를 그릴 때, 창 포커스, 링크 창을 닫을 때 다시 조회합니다. 슬라이드 화면에는 문서 편집기가 없으므로 같은 탭 즉시 갱신(`updateDocumentLinkTitle`)은 쓰지 않습니다. ⑥ 내려받기(MD·HTML·PDF), Markdown 검사, 안전한 링크 판정, 토글 제목 안 링크는 `parseDocumentLinkPath` 기반이라 새 종류를 그대로 포함합니다.
- 저장 형식: 테이블·컬럼·동기화 레코드는 바꾸지 않았습니다. 문서 href에 새 종류 하나가 늘었습니다. `origin/main` 빌드로 확인한 결과, 이전 화면은 이 링크가 든 문서를 Markdown 원문으로 열고 "HTTP(S)·메일·문서 링크만 리치 편집에서 지원합니다. 원문은 그대로 보존됩니다."를 표시합니다(본문 보존). 이전 서버는 이 경로가 섞인 제목 조회 전체에 400을 답합니다. 그래서 사내·외부를 함께 배포합니다.
- 검증: `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 960건 통과(실패·skip 0). 링크 모양 파싱(`document-link-paths`), 두 엔진의 같은 계약(제목·이름 변경·삭제·다른 팀·없는 자료·다른 팀 사용자, 외부 스키마 없음)(`document-storage-contract`), 외부 왕복(슬라이드 링크 없으면 추가 질의 0, 1개·3개 모두 문장 1개, 트랜잭션 수 그대로)(`edge-calendar-round-trips`)을 추가했습니다. `npm run build`·`npm run build:edge` 통과. 브라우저: `document-links.spec.ts`에 슬라이드 주소 두 가지 붙여넣기 → 제목 링크(임시 공유는 일반 링크), ⌘/Ctrl+클릭 새 탭 주소, 클릭 → 그 팀 슬라이드 편집 화면, 다른 팀에서 `/links/slide/…` 직접 진입, 삭제한 자료 안내, 팀에 속하지 않은 사용자의 주소 진입 안내와, 저장할 입력이 있는 캘린더 일정 상세에서 누른 슬라이드 링크를 추가했습니다. `document-links`·`tests/browser/slides`·`workspace-navigation` 3개 브라우저 177건, `task-documents`·`document-sync`·`document-download`·`document-input`·`calendar-improvements` Chromium 159건이 모두 통과했습니다.

## 2026-11-23 — 캘린더 시작 시각·알림(다바다 푸시)과 본문 포함 복제

일정에 선택 항목인 시작 시각(`HH:MM`, 한국 표준시)과 알림 목록(정시·5·10·15·30분·1시간 전 중 여러 개)을 더했습니다. 일정 추가 창과 상세의 **시작 알림** 토글로 켜고, 카드 오른쪽 위의 종이 대기·보냄·오류를 점 색으로 알립니다. 사내·외부가 같은 명령으로 저장하고 동기화 `calendar` payload의 선택 필드 `time`·`reminders`로 공유합니다. 발송은 다바다허브에 닿는 사내 Node만 하며 30초마다 알림 시각이 된 일정을 `POST /api/push/send`로 보냅니다. 개인 일정은 소유자, 팀 공용 일정은 활성 팀원 전원이 대상입니다. 허브가 IP로 수신자를 구분하므로 사내 서버가 사용자의 접속 IP를 `push_addresses`에 자동 기록하고, 보낸 알림은 `calendar_reminder_sends`로 한 번만 보내며 그 기록으로 상태를 판정합니다. 발송 기준은 사내 서버의 시계입니다. 사용자 승인에 따라 SQLite를 v35로 올렸고(열 2개·부분 인덱스·사내 전용 테이블 2개 추가, 기존 행 변환 없음) PostgreSQL 스키마와 프로토콜 번호는 그대로입니다. v29~v33은 고정 전환 도구로 v34까지, v34는 `npm run migrate`로 v35가 됩니다.

카드 메뉴에 **일정 복제 (본문 포함)**을 더했습니다. 기존 복제 요청의 선택 값 `includeDocument`로 두 저장소가 본문을 복제본의 문서로 함께 저장하며 저장 형식 변경은 없습니다. 복제는 두 방식 모두 시각·알림을 복사합니다.

검증: 발송 시각·유예·대상·재시도·여러 알림·상태 판정·주소 자동 등록은 시계와 허브를 대역으로(`tests/calendar/calendar-reminder-push.test.mjs`), 시각·알림 저장·충돌·복제는 SQLite·PostgreSQL 공통 계약과 사내 HTTP로, v34 → v35와 전환 도구 결과의 v35 승격·중단 롤백·신규 설치와의 스키마 일치는 `tests/sync/recovery/sync-migrations.test.mjs`로, 본문 포함 복제의 양방향 동기화는 `tests/sync/integration/sync-calendar-documents.test.mjs`로 검사합니다. 개발 PC(Windows)에서는 공식 실행기가 고정 소스의 심볼릭 링크·`npm` 실행·PostgreSQL 실행 파일 이름 때문에 돌지 않아, Node 22·PostgreSQL 18.7 Linux 컨테이너에서 `TEST_PG_BIN=… npm test`와 `npm run build:edge`를 실행했습니다. 실제 건수는 PR에 기록합니다. `npm run build`는 `tsc`·Vite 빌드까지 통과했고 CanvaSlide 편집기 배포본 단계는 컨테이너의 외부 접속 차단(내려받기 실패)과 Windows 줄바꿈으로 달라진 빌드 ID 때문에 확인하지 못했습니다. 브라우저 검사는 설치된 Chrome으로 `calendar-reminders.spec.ts`·`calendar-improvements.spec.ts` 10건을 실행했고 Firefox·WebKit은 실행하지 못했습니다. 실제 다바다허브로의 발송은 읽기 전용 응답 확인만 했으며 운영 DB migration과 배포는 수행하지 않았습니다.

## 2026-11-23 — 업무 링크가 보던 문서를 가리킴

문서가 여러 개인 업무 상세에서 **링크 복사**를 누르면 항상 첫 문서가 열리던 것을, 보고 있던 문서가 열리도록 했습니다. 사용자 승인에 따라 저장되는 링크 경로에 선택 항목인 문서 ID를 더했습니다(`/links/task/<업무>/<문서>`, 사본 업무도 같음). 문서가 하나인 업무와 기존 링크는 그대로입니다. 링크 제목은 업무 제목을 유지합니다. 같은 업무의 다른 문서를 가리키는 링크들은 한 상세 창을 공유해, 이미 열린 업무면 그 창에서 문서만 바꿉니다. 경로 해석은 `shared/documents/document-links.js` 한 곳이며 두 서버의 제목 조회는 업무 ID만 사용하므로 서버 저장 코드는 바뀌지 않았습니다.

검증: 경로 왕복·거절 형식(`tests/documents/document-link-paths.test.mjs`), 문서 ID가 붙은 경로의 제목 조회와 권한(`tests/calendar/calendar.test.mjs`), 복사 주소·새 탭 열기·붙여넣은 링크 열기·열린 창에서 문서 전환(`tests/browser/documents/document-links.spec.ts`). 실행 환경과 건수는 PR에 기록합니다.

## 2026-11-22 — CanvaSlide 게시 주기와 제목 검증

사내·외부 모두 같은 자료를 여러 번 저장하면 사이트 내에서는 매번 조회할 수 있고 Git에는 1분 주기마다 최신본만 게시합니다. 사내 재시도도 다음 주기에 실행합니다. 두 사이트의 공통 제목 검사에 NFC 정규화 후 길이 검사를 추가했습니다.

SQLite와 PostgreSQL 저장 경로에서 생성 후 5회 저장한 자료가 즉시 revision 6으로 조회되고, 예약 실행에서 최신 바이트의 해시가 한 커밋에 게시되며 다음 무변경 실행은 커밋을 추가하지 않는지 검사합니다. 제목은 일반 한글 121자 및 정규화 후 121자를 거절하고 정규화 후 120자는 저장하는지 확인했습니다. PostgreSQL 17을 포함한 전체 Node 검사 941건, Chromium·Firefox·WebKit의 제목·저장·재시도·충돌 검사 12건, 앱·Edge 빌드가 통과했습니다.

## 2026-11-22 — CanvaSlide 로딩 가오리

카드 미리보기를 기다리는 동안 상단 메뉴와 같은 원형 CanvaSlide 아이콘을 표시합니다. CanvaSlide 진입·목록·편집기 로딩에는 가오리 날갯짓을 적용했고 기기의 동작 줄이기 설정에서는 멈춥니다.

Chromium·Firefox·WebKit에서 CanvaSlide 검사 75건과 캘린더·문서 로딩 회귀 검사 6건이 통과했습니다. PostgreSQL 17을 포함한 전체 Node 테스트 940건과 앱·Edge 빌드도 통과했습니다. 느린 썸네일 응답에서 카드를 누른 채 이미지가 교체되어도 같은 자료가 열리고, 동작 줄이기 설정에서는 양쪽 날개의 애니메이션이 꺼지는 것을 확인했습니다.

## 2026-11-22 — CanvaSlide 카드 썸네일 테두리

썸네일의 16:9 바깥 크기를 유지하며 테마의 `--accent-surface` 색으로 1px 테두리를 표시합니다. 브라우저 검사는 이미지가 네 변의 테두리 안쪽까지 채워지는지 확인합니다.

GraeBoard의 전용 보관 브랜치에 고정 편집기 배포본을 처음 게시했습니다. 고정 URL에서 받은 9,444,530바이트의 SHA-256이 명세와 일치합니다. [게시 커밋](https://github.com/hwantage/GraeBoard/commit/1c1ab9a83cc2be6dd9642863c25ccef1189a2f25)

## 2026-11-22 — CanvaSlide 표 목록의 생성자와 경과 시간

표 보기에 최초 생성자 열을 추가하고 생성일·수정일 각각에 날짜와 경과 시간을 함께 표시합니다. 카드와 표는 같은 서버 시계를 사용합니다. 동기화 자료는 최초 작성자를 특정할 수 없어 ‘첫 동기화본’, 사용자 정보를 찾을 수 없는 자료는 ‘정보 없음’으로 표시합니다.

Chromium·Firefox·WebKit의 CanvaSlide 검사 75건, PostgreSQL 17을 포함한 전체 Node 검사 940건과 앱·Edge 빌드가 통과했습니다. 320·390·768px에서 표가 넘치지 않고, 열린 표의 생성·수정 경과 시간이 다음 분에 갱신되는 것을 확인했습니다.

## 2026-11-22 — CanvaSlide 카드의 작성자와 생성 시각

16:9 썸네일 아래에 작성자 아바타, 최대 두 줄 제목, 이름과 생성 후 경과 시간을 표시합니다. 오른쪽 ⓘ 버튼에서 정확한 일시와 크기를 확인합니다. 동기화 파일은 최초 수신 버전의 저장자만 기록되어 있으므로 카드에는 기본 아바타와 **첫 동기화본**을 표시합니다.

브라우저 검사에서 320~1280px의 썸네일 비율, 제목 말줄임, 카드 높이, 작성자와 편집자 구분, 분 단위 시간 갱신, 정보 아이콘의 마우스·키보드·터치 조작을 확인합니다.

## 2026-11-21 — 슬라이드: CanvaSlide 편집기와 팀 자료 저장·동기화

- 요청(2026-11-21, 사용자): 독립 프로젝트인 CanvaSlide의 웹 편집기 전체를 그래보드에서 실행하고 팀 자료로 저장·공유한다. CanvaSlide 쪽 소스·CI는 바꾸지 않고 연결 코드·빌드·버전 갱신은 모두 그래보드가 소유한다.
- 구현: `/slides` 화면(`src/slides/`)이 고정한 원본 편집기(커밋 `0de6fc3`)를 같은 출처 프레임으로 실행합니다. `scripts/canvaslide/`의 Vite 플러그인이 원본 빌드에 프레임 모듈을 더하고 파일 입출력·공유 모듈을 그래보드 어댑터로 연결하며 복구 저장 이름에 계정·팀 범위를 붙입니다. 저장 대상은 편집기 문서 상태의 `filePath`에 두어 새 문서·예제·로컬 파일·공유·복구가 팀 자료의 저장 대상을 물려받지 않습니다. 원본 저장소 변경은 0건이며 원본 소스를 복사하지 않습니다.
- 저장(DB 변경 지침의 사용자 승인, 2026-11-21): 사내는 `SLIDE_FILES_DIR`의 독립 SQLite(v2)와 내용 주소 파일, 외부는 별도 스키마 `graeboard_slides`(v2)와 R2 `slides/` 접두입니다. 업무 DB v34와 `graeboard` 스키마 이력(team v4)은 바꾸지 않았습니다. 처음 승인받은 "team v5" 안은 구 Edge가 v5 이력에서 기동을 거절하는 것을 확인해 별도 스키마로 바꿔 다시 승인받았습니다. 조건부 저장(기준 revision 불일치 409, 양쪽 바이트 보존), 요청 ID 재시도 시 최초 결과 재생, 현재+직전 10개 revision 보관, 25MiB 공통 한도, 24시간 임시 공유를 두 저장소가 같은 계약으로 구현합니다.
- 동기화(승인, 같은 날): 팀 데이터 저장소의 전용 브랜치 `sync-slides-v1`. 4MiB 조각, 조각·전체 SHA-256 검증, 바이트와 행을 모두 적용한 뒤에만 head 전진, 중단 뒤 이어 받기, 먼저 게시된 쪽 유지와 늦은 쪽의 충돌 사본 보존. `sync-v1`과 프로토콜 번호는 바꾸지 않았습니다.
- 백업: 사내 `<백업>.slides/`, 외부 `slides.json`과 객체(manifest 버전 +3). 복구 대상에 다른 시점의 슬라이드 자료가 있으면 구형·신형 백업 모두 거절합니다.
- 빌드: `npm run build`가 고정 배포본을 크기·SHA-256·파일별 명세·편집기 스크립트의 연결 모듈까지 확인해 `dist/tools/canvaslide/`에 설치하고 실패하면 빌드가 실패합니다. 원본 그래보드 저장소에서만 도는 workflow가 원본의 새 검증 커밋을 조립·검사해 배포본을 `canvaslide-editor` 브랜치에 보관하고 갱신 PR을 엽니다.
- 리뷰에서 재현되어 고친 결함(각각 수정 전 실패·수정 후 통과하는 회귀 검사 추가): 생성 요청 재시도가 그 사이 다른 팀원이 저장한 revision을 돌려주던 문제, 외부에서 보관 범위 밖 객체를 지우는 동안 같은 내용으로 저장하면 원본이 사라지던 경합, 행이 같으면 R2를 보지 않고 재복원을 성공 처리하던 문제, 조각을 받는 동안의 로컬 저장·개명·삭제를 덮어쓸 수 있던 문제, 브랜치 삭제·비조상 교체를 확인하지 않던 문제, 같은 내용의 두 번째 충돌 사본을 건너뛰던 문제, 늦게 돌아온 게시 응답이 더 새 공유 버전을 되돌리던 문제. 개발 중 찾은 것: Firefox·WebKit에서 프레임의 파일 내려받기가 앱 CSP에 막힘(앱 정책에 `frame-src 'self' blob:` 추가), 어댑터 플러그인이 복구 저장 문구가 사라져도 조립을 실패시키지 않던 문제.
- 검증(커밋 `d8d4a91`, Node 22.23.1·npm 10.9.8·PostgreSQL 17, 맥북): `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 931건 통과(실패·취소·skip 0, 그중 `tests/slides/` 10개 suite), `npm run build`·`npm run build:edge` 성공, 구조 오류 0·import 경계 위반 0. `tests/browser/slides` 9건 × Chromium·Firefox·WebKit 27건 통과. `npm run test:e2e:core` 315건은 310 통과·3 실패·2 skip이며 3건(`calendar-improvements.spec.ts:320` × 3개 엔진, 체크박스 strict mode violation)은 기준 커밋 `37a8702`에서도 같은 오류로 실패합니다. 전체 브라우저 검사(각 엔진 824건)는 실행하지 않았습니다.
- 격리 검증의 범위: 외부 저장소·백업·동기화는 임시 PostgreSQL 17 클러스터에서 실행했고 R2는 메모리 버킷, GitHub Git Data API는 로컬 bare 저장소를 읽는 대역입니다. 실제 Supabase Edge·Cloudflare R2·GitHub와 운영·개발 외부 DB에는 적용하지 않았습니다. 슬라이드 도입 전 릴리스 호환은 `37a8702`의 실제 소스를 Git에서 꺼내 같은 DB·저장소에서 실행했습니다. 깨끗한 checkout(`npm ci` → `npm run build`, pnpm·`dist-canvaslide` 없음)은 로컬 주소로 배포본을 제공해 확인했으며 실제 보관 브랜치 게시와 갱신 workflow의 Actions 실행은 하지 않았습니다. 원본 커밋 `649180c`와 `0de6fc3` 두 개를 같은 어댑터로 조립했고, 저장 구조가 달랐던 `e3690be`는 형 검사에서 조립이 실패했습니다.

- 최종 리뷰에서 버전 2의 중복 확인을 버전 3의 게시 직후에 전달해, 같은 파일이 한 번 더 게시되는 경우를 재현했습니다. SQLite와 PostgreSQL에서 이미 확정한 버전은 쓰기 없이 확인하고, 파일별 확인이 거절된 회차는 수신 위치를 유지해 다음 주기에 다시 읽습니다. 두 저장소 조합에서 추가 회귀 검사 4건이 수정 전 실패하고 수정 후 통과했습니다.
- 외부 슬라이드 API가 파일 저장 전에 동기화를 예약하던 동작을 임시 PostgreSQL과 R2 대역에서 재현했습니다. 쓰기가 성공한 뒤 예약하도록 바꿨고, 예약 시점에 파일과 revision 1을 읽을 수 있으며 잘못된 요청에는 예약이 늘지 않는지 확인했습니다.
- 자동 갱신 중 GitHub가 PR 생성을 거절한 상태를 로컬 bare Git에서 재현했습니다. 새 실행이 기존 배포본과 갱신 브랜치의 바이트를 확인한 뒤 같은 커밋으로 PR 생성을 재시도했습니다. 관리자가 직접 PR을 여는 절차도 운영 안내에 기록했습니다.
- 맥북의 격리된 Chromium에서 원본 예제 3프레임의 발표·페이지 이동, HTML 내보내기와 독립 플레이어 재생, PDF 내보내기와 3쪽 재가져오기, Figma 예제의 2개 페이지 가져오기를 확인했습니다.

### CanvaSlide 팀 자료 목록의 제목줄과 좁은 화면

- 상단 메뉴는 캘린더와 같은 원형 버튼에 원본의 Wing Smile 아이콘을 사용합니다. 목록과 브라우저 탭 제목은 CanvaSlide로 맞췄고 목록 제목과 동작 버튼은 연간 업무의 공통 제목줄 스타일을 사용합니다.
- 팀에 저장하지 않는 빈 편집기를 여는 목록 버튼을 제거했습니다. 팀 파일을 연 뒤 편집기에서 기기 파일을 열거나 저장할 수 있고, 작업 복구 제안은 팀 자료를 다시 열 때도 표시됩니다.
- 작업 셀에 70px만 배정한 상태에서 네 버튼이 크기 값을 가리던 현상을 재현했습니다. 버튼 묶음을 표 셀 안에 배치해 너비를 확보하고, 폭 540px 이하에서는 크기와 작업을 다른 줄에 표시합니다. 새 회귀 검사가 이전 화면에서 실패했으며 수정 후 320·390·540·768·1280px에서 확인했습니다. 슬라이드 브라우저 검사 30건이 Chromium·Firefox·WebKit에서 통과했습니다.

### CanvaSlide 상세 제목과 저장 버튼

목록의 **새 자료**에 주 강조색을 적용했습니다. 상세 화면에서는 **목록**과 **저장**이 발표 모드 버튼과 같은 26px 높이를 사용합니다. 목록 오른쪽에서 제목을 직접 수정할 수 있고, 제목·본문의 변경 여부는 편집기와 공유합니다. 변경을 되돌리거나 저장이 끝나면 저장 버튼이 꺼집니다. 첫 저장 전의 새 팀 파일은 즉시 저장할 수 있습니다. 팀 파일의 상시 태그와 저장 완료 알림을 제거하고, 로컬 파일에는 저장 위치를 표시합니다.

제목·본문을 함께 저장하도록 기존 API를 확장했습니다. Chromium·Firefox·WebKit에서 상세와 편집기 양쪽의 이름 변경, 단축키 저장, 내려받은 파일의 내부 제목, 재열기, 충돌 사본 개명, 저장 실패 뒤 재시도를 포함한 슬라이드 검사 33건을 통과했습니다. SQLite·격리 PostgreSQL의 저장 계약 검사 19건에서는 목록 개명과의 충돌 시 원본 제목·바이트·revision 보존도 확인했습니다.

### CanvaSlide 파일 작업을 그래보드 상단에 통합

편집기 내부 파일 메뉴와 이름 입력란을 데스크톱·모바일에서 숨겼습니다. 목록과 상세에서 **새 자료**를 만들면 빈 팀 파일을 즉시 서버에 등록합니다. **다른 이름으로 저장**은 현재 편집 내용으로 새 팀 파일을 생성하고 그 사본에서 편집을 계속합니다. 새로 만들기·열기·저장·다른 이름으로 저장 단축키도 같은 동작을 사용합니다. 독립 실행한 편집기는 원래 파일 메뉴를 사용합니다.

Chromium·Firefox·WebKit 슬라이드 검사 42건을 통과했습니다. 데스크톱과 모바일에서 중복 파일 도구가 사라지는지, 사본의 다음 저장이 원본의 바이트나 버전을 바꾸지 않는지, 생성 응답이 두 번 유실된 뒤 다시 저장해도 파일 하나만 생기는지 확인했습니다. 공유 링크의 발표 전용·편집 가능 권한과 열람자 권한도 검사했습니다. 독립 실행 모드의 데스크톱·모바일 파일 메뉴와 120자 제목의 이모지 경계에서도 기본 사본 이름이 유효함을 확인했습니다.

### CanvaSlide 초안과 팀 자료 카드

**새 자료**는 목록·상세·단축키에서 모두 빈 제목의 편집기를 엽니다. 제목 없이 그린 도형, 첫 저장 중 이름 입력 취소, 저장 후 목록 이동과 다시 열기, 저장하지 않고 이동, 응답 유실 후 재시도를 실제 편집기에서 검증했습니다. 카드의 생성 시각은 목록 API의 `createdAt`을 사용합니다. 320~1280px에서 파일 크기와 작업 버튼을 함께 확인했고, 열린 목록에서 12시간이 지나면 `new`가 사라지는지 확인했습니다. Chromium·Firefox·WebKit에서 슬라이드 시나리오 45건과 공통 새 업무 표시 회귀 검사 9건이 통과했습니다.

썸네일은 고정 버전의 첫 발표 프레임을 Chromium에서 JPEG(품질 0.8)로 추출해 확인했습니다. `flowchart.canvaslide`는 320×135px에 5,369바이트, 이미지가 포함된 `freefall.canvaslide`는 320×180px에 11,873바이트였습니다. Firefox에서도 두 예제를 그렸습니다. WebKit에서 Freefall은 반복 실측 첫 두 출력(각 6,222바이트)에 배경 사진 일부가 빠졌고, 세 번째 출력(20,929바이트)에 배경이 보였습니다. 실제 카드 목록에는 메타데이터를 표시합니다.

### CanvaSlide 저장 후 복구 대화상자와 썸네일

복구 기록이 있는 무제 초안에서 목록을 눌러 이름을 정하고 저장할 때, 지연된 IndexedDB 트랜잭션이 프레임과 함께 종료돼 다음에 열면 같은 자료를 복구할지 묻던 문제를 수정했습니다. 수정 전에는 일부러 트랜잭션을 지연시킨 뒤 재열기 시 복구 기록 1건이 남았습니다. 정상 종료는 현재 문서의 변경 여부를 확인하고 복구 기록 정리를 기다리며, 무편집 초안은 저장 질문 없이 닫힙니다.

기여자는 목록의 첫 **+ 새 자료** 카드에서 작성합니다. 나머지 카드는 고정 배포본의 전용 렌더러로 첫 프레임 또는 프레임 없는 캔버스의 축소 이미지를 표시합니다. 사진을 직접 디코딩해 WebKit의 첫 출력 배경 누락을 해결했습니다. 브라우저 3종에서 총 51건이 통과했습니다. 각 엔진에서 캐시가 비어 있을 때 Freefall의 사진 픽셀을 확인하고 다른 계정이 동일 썸네일을 원본 다운로드 없이 여는지 검사했습니다. 지연된 복구 정리, 실제 비정상 종료 복구, 빈 초안 닫기와 자유 캔버스 미리보기도 검증했습니다. 세로형·가로형 이미지 모두 카드 칸 안에 전체가 보이도록 그리드 행의 최소 크기를 지정하고 이미지와 표시 영역 크기를 비교했습니다.

### CanvaSlide 목록 카드 간소화

**새 자료** 버튼을 CanvaSlide 제목 오른쪽에 배치하고 자료 카드를 136px 높이로 고정했습니다. 기본 화면에는 썸네일과 제목 한 줄이 보입니다. 카드에 마우스를 올리거나 키보드 포커스를 두거나 터치로 길게 누르면 생성·수정 시각, 파일 크기와 작업 버튼이 나타납니다. 저장한 사람은 카드에서 제외했습니다.

브라우저 회귀 검사에서 320~1280px의 다섯 화면 폭으로 긴 제목의 말줄임, 옆 카드와의 높이 일치, 상세 정보를 펼쳤을 때 크기와 버튼의 배치를 확인합니다. 키보드 이동과 Esc, 터치 길게 누르기와 탭, 열람자의 작업 범위도 검사합니다.

### CanvaSlide 카드 툴팁과 상세 파일 작업

카드의 기본 너비를 172px에서 210px로, 높이를 136px에서 168px로 늘렸습니다. 제목은 두 줄까지 표시합니다. 전체 제목·생성 일시·수정 일시·파일 크기를 공통 툴팁에 표시해 자료 위에 마우스를 올려도 썸네일이 보입니다.

내려받기와 삭제를 저장된 팀 파일의 상세 화면으로 옮겼습니다. 내려받기는 서버의 저장본을 사용합니다. 삭제를 확인하면 해당 파일과 편집기의 복구본을 정리하고 목록으로 돌아갑니다. 삭제 취소 또는 서버 오류 시 편집을 이어갈 수 있습니다. 이름 변경과 사본 작성에는 기존 제목 입력과 **다른 이름으로 저장**을 사용합니다.

Chromium·Firefox·WebKit에서 슬라이드 검사 60건과 기존 공통 툴팁 검사 3건이 통과했습니다. 320~1280px에서 툴팁과 카드 영역이 겹치지 않는지 확인했습니다. 격리된 팀 파일로 내려받은 바이트를 저장본과 대조했고, 삭제 요청 실패와 응답 유실 후 재시도, 사본 삭제 뒤 원본 보존과 복구 기록 정리를 확인했습니다.

### CanvaSlide 카드 제목 띠와 NEW 태그

썸네일을 카드의 전체 높이로 표시하고 하단 반투명 띠에 흰색 제목을 두 줄까지 표시합니다. 생성 후 12시간 동안 카드 오른쪽 위에 **NEW** 태그를 붙입니다. 상세의 **내려받기**와 **삭제**는 다른 파일 작업과 같은 크기의 아이콘을 사용합니다.

브라우저 회귀 검사에서는 다섯 화면 폭에서 제목 띠와 썸네일 하단이 일치하는지, 마우스를 올리기 전에도 태그가 오른쪽 위에 보이는지, 12시간 경계에서 사라지는지와 상세의 두 아이콘을 확인합니다.

### CanvaSlide 카드 생성일 정렬

팀 자료 목록을 생성 시각이 최신인 순으로 표시합니다. 사내 SQLite와 외부 PostgreSQL의 목록 조회에서 수정 시각 대신 생성 시각을 사용합니다. 두 자료를 만든 뒤 오래된 자료의 본문과 제목을 바꾸는 API 검사와, 상세에서 저장하고 목록으로 돌아오는 브라우저 검사로 카드 위치를 확인합니다.

### CanvaSlide 상세 도구 모음과 썸네일 맞춤

**새 자료** 버튼은 목록 제목 옆에 표시합니다. 상세에서는 기존 **Ctrl/Cmd+N** 단축키로도 새 자료를 열 수 있습니다. 저장된 썸네일을 카드에 표시할 때 가로·세로 비율을 유지한 채 가운데를 기준으로 채웁니다. 브라우저 검사에서 이미지와 표시 칸의 크기 일치, 데스크톱·모바일 상세의 버튼 구성, 목록에서의 생성과 단축키 동작을 확인합니다.

### CanvaSlide 화면 이동 전에 사본 저장

미저장 변경 대화상자 맨 오른쪽에 **다른 이름으로 저장**을 추가했습니다. **저장 후 이동**만 기본 강조색으로 표시합니다. 편집한 본문을 다른 이름으로 저장한 뒤 목록으로 돌아가는 흐름, 원본의 내용과 버전 보존, 이름 입력 취소와 저장 실패 후 편집 재개를 실제 편집기로 검사합니다.

삭제 확인창의 **취소**와 **삭제**에는 공통 대화상자 버튼 크기를 적용했습니다. 도구 모음의 작은 버튼 스타일이 확인창까지 적용되던 범위를 바로잡았습니다. 팀 자료가 없으면 CanvaSlide 공식 사이트의 가오리 그림(`website/public/brand/ray-master.png`, 원본 커밋 `0de6fc3`)을 표시합니다.

### CanvaSlide 모바일 상세 도구 모음

좁은 화면에서 목록과 파일 작업 버튼을 아이콘으로 표시해 제목을 같은 줄에서 편집할 수 있게 했습니다. 320·390·600px에서 다섯 버튼과 제목의 위치, 768px에서 버튼의 텍스트 표시, 편집기 배포본이 없는 상세 화면의 목록 아이콘을 브라우저 검사에 추가했습니다.

### CanvaSlide 카드형·목록형 보기

**새 자료** 오른쪽에 보기 전환 아이콘을 배치했습니다. 목록형은 같은 팀 파일을 생성일 순서로 보여 주며 제목·생성일·수정일·크기를 표시합니다. 열람자도 보기 방식을 선택할 수 있습니다. 제목을 눌러 파일을 열고 돌아오거나 브라우저를 새로 고쳤을 때 선택한 보기가 유지되는지 검사합니다.

Firefox에서 카드의 기본 아이콘을 누르고 있는 사이에 썸네일이 로드되면 클릭이 취소되는 현상을 재현했습니다. 썸네일 위치의 입력은 카드 버튼이 받도록 했고, 마우스를 누른 뒤 이미지를 로드하고 뗄 때도 해당 파일이 열리는지 검증합니다.

## 2026-11-21 — 문서 이미지 전체 화면과 링크 툴팁

문서의 이미지를 더블클릭하거나 **이미지 크게 보기**를 누르면 전체 브라우저 창에서 열립니다. **실제 크기**에서는 손바닥 커서로 이미지를 끌어 가로·세로로 이동합니다. 편집·원본·크기 버튼은 제목줄에서 닫기 바로 왼쪽에 모으고, 좁은 화면에서는 아이콘으로 표시합니다. 공통 이미지 뷰어가 작업 공간에 대화상자를 띄워 연간 표의 확대 배율이나 문서 너비 설정이 이미지 크기에 영향을 주지 않습니다.

편집기의 링크 툴팁은 마우스로 가리킨 링크에 열립니다. 툴팁의 버튼으로 마우스를 옮겨도 열기·복사·수정·제거를 수행할 수 있습니다. 가리키는 동안 입력 커서를 유지하고, 수정·제거를 실행할 때 해당 링크를 식별합니다. 키보드 사용자는 툴바의 링크 입력 폼에서 수정하거나 제거할 수 있습니다.

수정 전 기준 커밋 37a8702에서 회귀 검사를 실행해 입력 커서만으로 링크 도구가 열리고 이미지 뷰어가 창을 채우지 않는 것을 확인했습니다. 수정 후 맥북의 로컬 서버에서 편집본·원본·크기 전환·닫기가 폭 1366px, 390px, 320px 모두 높이 45px의 제목줄에 배치되는 것을 확인했습니다. Chromium·Firefox·WebKit의 이미지·링크·모바일·발표 관련 검사 30건과 나머지 문서 링크 검사 69건, Node·PostgreSQL 17 전체 860건, 프런트엔드·Edge 빌드와 구조·import 경계 검사를 통과했습니다.

후속 확인에서 문서 전체보기 헤더는 61px, 이미지 크게 보기 헤더는 45px였고, 이미지 제목에만 적용된 `overflow: hidden`이 글자 상자의 위아래로 나오는 한글 획을 잘랐습니다. 두 화면이 헤더 여백과 동작 버튼 높이를 공유하도록 하고 제목을 자르던 스타일을 제거했습니다. 맥북에서 두 헤더 높이(61px)와 제목 시작 위치(24px)가 일치했고, 폭 320px에서도 제목과 세 도구가 닫기 왼쪽 한 줄에 표시됐습니다. 이전 코드에서 높이 비교 검사가 실패했고, 수정 후 Chromium·Firefox·WebKit의 문서·시크릿 일정·원본 및 사본 발표 관련 24건이 통과했습니다.

## 2026-11-20 — 터치 화면에서 문서 이미지 도구가 항상 보여 내용을 가리던 문제

- 문서 본문 이미지의 오른쪽 위 버튼(편집·원래 크기·크게 보기)과 크기 손잡이는 `task-document.css`의 `@media (hover: none)`이 터치 화면에서 항상 표시해 이미지 내용을 가렸습니다. 숨긴 상태도 `opacity: 0`뿐이어서 보이지 않는 버튼이 탭을 받았습니다.
- 터치 화면에서는 처음에 숨기고 이미지를 한 번 탭하면 그 이미지에만 표시합니다. `documentImageView`가 이미지의 click에서 `tools-shown` 클래스를 붙이고, 이미지 바깥의 pointerdown에서 뗍니다(표시 중에만 등록하는 캡처 단계 document 리스너 하나, NodeView 제거·다른 이미지 인계 시 정리). 탭 뒤에 남는 hover와 선택은 터치 화면의 표시 조건에서 뺐고 키보드 초점과 크기 조절 중 표시는 유지했습니다. 숨은 도구는 `pointer-events: none`이라 버튼 자리의 첫 탭은 이미지에 전달되어 도구만 보입니다. PC의 hover·선택·키보드·끌기·크기 조절·더블클릭 확대 규칙은 바꾸지 않았습니다. 업무·메모·일정·시크릿 문서와 읽기 전용 문서가 같은 NodeView를 쓰므로 함께 적용됩니다. 안내·버튼·확인 단계와 DB·저장 형식은 추가하거나 바꾸지 않았습니다.
- 검증: `task-documents.spec.ts`에 터치 컨텍스트(`hasTouch`, 390px) 검사 2건을 추가했습니다. 실제 탭으로 초기 숨김, 숨은 버튼 자리 첫 탭의 표시만(확대·편집 창 미실행), 이후 크게 보기·편집 실행, 다른 이미지·바깥 탭의 숨김, 크기 변경 없음과 열람자(읽기 전용)의 같은 흐름을 확인합니다. 수정 전 코드에서는 3개 엔진 6건이 모두 실패(`opacity` 기대 0, 실제 1)했고 수정 후 6건이 통과했습니다. 처음 작성한 검사는 Firefox에서 1건 실패했는데, 편집 창을 닫으면 초점이 편집 버튼으로 돌아가 도구가 남는 동작(키보드 초점 표시)이어서 검사에서 바깥을 한 번 탭하도록 고쳤습니다.
- Node 22·PostgreSQL 17 전체 860건 통과(실패·취소·skip 0), 프런트엔드·Supabase Edge 빌드, 구조 오류 0·import 경계 위반 0. `task-documents`·`document-editor-blocks`·`mobile` spec의 3개 엔진 372건은 347 통과·8 실패·17 skip이었습니다. 8건 중 6건(`mobile:482`, `mobile:1328` × 3개 엔진)은 수정 전 코드에서도 같게 실패했습니다. Firefox `task-documents:1750`과 WebKit `task-documents:4400`은 3개 엔진 3회 반복 재실행 18건에서 모두 통과했습니다. 시크릿 일정·블록 손잡이 spec(`secret-calendar`·`document-block-handle`) 3개 엔진 132건은 131 통과·1 실패였습니다. 실패한 WebKit `secret-calendar:1950`은 새로고침에 끊긴 캘린더 조회를 WebKit이 페이지 오류로 보고하는 간헐 실패로, 반복 실행에서 수정 후 29회 중 6회, 수정 전 코드 35회 중 3회 실패했습니다. 운영 데이터·main·release 배포는 변경하지 않았습니다.

## 2026-11-20 — 개인 월간에서 구성원 이름을 누르면 오늘로 이동

- 요청(2026-11-20, 사용자): 캘린더를 처음 열 때 내 월간 일정의 오늘 주로 가는 것처럼, 이전 달·다음 달 옆의 다른 구성원이나 내 이름을 누를 때도 오늘로 가야 합니다. 이전에는 다른 구성원을 고르면 지금 표시된 달의 첫 주부터 다시 표시했고(`restart()`), 이미 선택된 이름은 눌러도 아무 일도 하지 않았습니다.
- 수정: `src/calendar/Calendar.tsx`의 구성원 이름 버튼이 처음 열기·보기 전환과 같은 `months.open()`을 부른 뒤 구성원을 바꿉니다. 선택된 이름을 다시 눌러도 `open()`을 부르므로 오늘 달부터 다시 표시하고 오늘 주를 머리글 아래로, 오늘 열을 주 열 오른쪽으로 옮깁니다. 유일한 호출 위치가 없어진 `useCalendarMonthRange`의 `restart`는 지웠습니다. 새 안내·확인 UI는 없습니다.
- 기존 동작에 대한 영향: 이전 달·다음 달·연월 선택·오늘·팀 월간·팀 주간·스크롤로 달 이어 붙이기는 코드가 바뀌지 않았습니다. 다른 달을 보던 중 구성원을 바꾸면 그 달이 아니라 이번 달로 돌아갑니다(요청한 동작). DB·저장 형식·API 변경은 없고 사내·외부 사이트가 같은 화면 코드를 씁니다.
- 테스트: `calendar-month-scroll.spec.ts`에 "개인 월간에서 팀원이나 내 이름을 누르면 오늘 주로 이동한다"를 추가했습니다. 2026-11-26 고정 시계에서 10월로 옮긴 뒤 다른 구성원·내 이름·선택된 내 이름을 차례로 눌러 11월 표시, 오늘 주(11-22)가 머리글 바로 아래, 그 사람 달력의 오늘 표시(`aria-current`)를 확인합니다. `monthly-calendar.spec.ts` "드래그 취소·키보드 이동·읽기 전용…"은 10월로 옮긴 뒤 이름을 눌러 10월 일정을 확인하던 순서라 새 동작에서 실패했고, 이름을 먼저 누르고 10월로 옮기도록 순서만 바꿨습니다.
- 검증(macOS 27.0.1·Node.js 22.23.1, `E2E_PORT=4331`, 로그는 로컬 `draft/calendar-member-today/`): 새 테스트는 수정 전 빌드의 Chromium에서 표시 월이 `10`에 머물러 실패했고(`regression-before.log`) 수정 후 통과했습니다. `calendar-month-scroll`·`calendar-controls`·`calendar-improvements` 3개 spec을 Chromium·Firefox·WebKit에서 실행해 69건 모두 통과했습니다(실패·skip 0, `browser-calendar.log`). 구성원 이름 버튼을 누르는 `monthly-calendar`·`calendar-tags`·`secret-calendar`를 Chromium에서 실행해 99건 중 97건 통과·2건 실패였습니다(`browser-member-click-after.log`). 실패 중 `monthly-calendar.spec.ts:3909`는 위 순서 변경 뒤 세 브라우저에서 통과했습니다. `monthly-calendar.spec.ts:1586`(Tab 순서의 **시크릿 일정 숨기기** 버튼을 찾지 못함)은 세 브라우저에서 계속 실패하며, 수정 전 소스로 다시 빌드한 Chromium에서도 같은 위치에서 실패하는 기존 실패입니다(`browser-1586-baseline.log`). 이 PR에서 고치지 않았습니다. 전체 브라우저 검사는 실행하지 않았습니다.
- `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test`: 860건 모두 통과(실패·취소·skip 0, 약 856초, `npm-test.log`). 첫 실행은 실행 명령에 건 10분 제한으로 618건 통과·실패 0인 채 중단돼(`npm-test-killed-at-10min.log`) 제한을 늘려 처음부터 한 번 다시 실행한 결과입니다. `npm run build`·`npm run build:edge`·`check:structure`(오류 0)·`check:architecture`(위반 0)·변경 코드 Prettier·`git diff --check`를 통과했습니다.

## 2026-11-20 — 저장된 필터를 변경 사항 저장 버튼으로만 업데이트

- 사용자 요청(2026-11-20): 저장된 필터를 선택한 뒤 열 머리글에서 조건을 더 고르면 저장된 필터가 자동으로 덮어써졌습니다. 명시적인 저장 버튼으로만 업데이트하고, 조건을 고를 때마다 뜨던 토스트는 없애며, X로 닫을 때는 되묻지 않고 닫도록 요청했습니다.
- 변경: `src/sheet/useSavedFilters.ts`의 `change()`가 더 이상 `PATCH /api/filters/:id`를 보내지 않고 선택 상태만 유지합니다. 새 `commit()`이 현재 조건을 저장하고, `isChanged()`가 저장본과 화면 조건을 비교합니다(값이 없는 속성과 기본 일치 모드는 같은 조건으로 봄). `App.tsx`의 필터 표시줄 오른쪽 버튼 영역 맨 앞에 **변경 사항 저장** 버튼을 두었고 달라졌을 때만 켜집니다. 사본과 읽기 전용 공용 필터에는 두지 않습니다. 토스트 "필터 변경사항이 업데이트되었습니다."·"해제한 필터는 저장된 필터에서 제외됩니다."를 없애고, 버튼으로 저장했을 때만 "필터 변경사항을 저장했습니다."를 띄웁니다. 저장에 실패하면 화면의 저장본을 이전 정의로 되돌려 버튼이 다시 켜집니다. 목록 재조회(`refresh`)는 저장본 자체가 바뀐 경우에만 화면 조건을 덮어써, 이름 변경 등으로 저장하지 않은 조건이 사라지지 않습니다.
- 저장하지 않은 변경의 수명: 연도 이동에는 유지되고, 다른 필터 선택·X(필터 보기 종료)·새로고침에는 되묻지 않고 버려져 저장본으로 돌아갑니다. 새로고침 복귀는 서버가 선택된 필터의 저장본을 돌려주는 기존 동작(`currentFilterSelection`)을 그대로 쓴 것이며, 서버·API·DB·저장 형식은 바꾸지 않았습니다.
- 기존 동작에 대한 영향: 읽기 전용 공용 필터의 조건을 바꾸면 선택이 해제되는 동작, 사본에서의 필터 적용, 필터 저장·이름 변경·삭제·복원은 그대로입니다.
- 검증(Windows 11·Node.js 22.14.0·설치된 Chrome): `workspace.spec.ts`의 저장된 필터 테스트 8개를 명시적 저장에 맞게 고쳤습니다. 저장 전에는 기록·토스트가 없음, 저장 버튼의 활성·비활성, 저장 중 표시와 순서 보장, 저장 실패 후 재저장, 연도 이동 시 유지·새로고침 시 복귀, X로 닫을 때 버림, 다른 사용자의 공용 필터 반영을 확인합니다. 필터 관련 25건이 모두 통과했습니다. `tests/browser/sheet`·`sheet-clones`·`platform/mobile.spec.ts` 276건 중 270건 통과·6건 실패였고, 실패 6건(`mobile.spec.ts` 2건·`sheet-format-memo.spec.ts` 1건·`workspace.spec.ts`의 링크·발표 3건)은 변경 전 빌드에서도 똑같이 실패해 이 변경과 무관합니다. `npm run build`·`build:edge`·`tsc --noEmit`·`check:structure`(오류 0)·`check:architecture`(위반 0)·변경 코드 Prettier·`git diff --check`를 통과했습니다.
- 검증 한계: 이 장비에서는 Playwright 브라우저 다운로드가 차단되어 Firefox·WebKit을 실행하지 못했고, `npm test`는 고정 전환 의존성 설치 단계(`spawnSync npm ENOENT`)에서 멈춰 실행하지 못했습니다. 서버·공용 모듈은 바꾸지 않았습니다.

## 2026-11-20 — 연간 업무의 선택 기간 업무 필터

- 사용자 요청(2026-11-20): 상단에서 고른 월·주차에 업무 색상이 칠해진 업무만 추려 보는 기능이 필요했습니다. 켠 상태는 저장하지 않는 것으로 정했습니다. 버튼은 처음에 기간 선택 오른쪽에 두었으나 크기가 어색하고 업무 필터인지 모호하다는 의견에 따라 서식 툴바의 업무 표시 칩 오른쪽으로 옮겼습니다.
- 변경: 서식 툴바(`src/sheet/Toolbar.tsx`)의 업무 표시 칩 묶음 끝에 **선택 기간에 업무 표시가 있는 업무만 보기** 토글을 추가했습니다(`workFilter`). 아이콘은 표의 칸 일부가 칠해진 모양으로 직접 그렸습니다. 깔때기는 범용 필터로 읽히고 업무 색상을 채운 깔때기도 어색하다는 의견에 따라 후보를 비교해 정했습니다. 칩과 달리 편집 권한·선택 상태로 비활성화하지 않으며, 업무 색상이 없으면 칩 묶음과 함께 표시하지 않습니다. 켜면 `matchingTasks`가 열 필터를 통과한 업무 중 `taskHasWorkInWeeks`를 만족하는 업무만 남깁니다. 내보내기의 "선택 기간 수행 업무"와 같은 함수·같은 주차(`visibleWeeks`, 숨긴 주·접힌 월 제외)·같은 팀 업무 색상을 써서 기준이 일치합니다. 편집 중인 행은 기존 필터처럼 유지합니다. **모든 필터 초기화**가 함께 끄고, 행 추가·삽입·복제는 기존 필터 초기화와 같이 이 토글도 끕니다. 상태는 브라우저 메모리에만 두어 새로고침·팀 전환 시 꺼지며, 저장 형식·API·DB는 바뀌지 않습니다.
- 검증(Windows 11·Node.js 22.14.0·설치된 Chrome): 새 브라우저 테스트 `tests/browser/sheet/period-work-filter.spec.ts`가 업무 색상 미설정 시 버튼 없음, 업무 표시 칩 뒤 배치, 선택 기간의 직접·상속 업무 표시만 포함, 일반 배경색·기간 밖 업무 제외, 기간 변경 반영, 모든 필터 초기화, 새로고침 후 해제를 확인합니다. `tests/browser/sheet` 전체와 `insights-period.spec.ts` 263건 중 259건 통과·4건 실패였고, 실패 4건(`sheet-format-memo.spec.ts` 1건·`workspace.spec.ts`의 링크·발표 3건)은 변경 전 빌드에서도 똑같이 실패해 이 변경과 무관합니다. `npm run build`·`build:edge`·`tsc --noEmit`·`check:structure`(오류 0)·`check:architecture`(위반 0)·변경 코드 Prettier·`git diff --check`를 통과했습니다.
- 검증 한계: 이 장비에서는 Playwright 브라우저 다운로드가 차단되어 Firefox·WebKit을 실행하지 못했고, `npm test`는 고정 전환 의존성 설치 단계(`spawnSync npm ENOENT`)에서 멈춰 실행하지 못했습니다. 서버·공용 모듈은 바꾸지 않았습니다.

## 2026-11-20 — 캘린더 토·일 칸 배경 구분

- 사용자 요청(2026-11-20): 캘린더에서 토요일·일요일이 날짜 숫자 색으로만 구분되어 평일과 한눈에 나뉘지 않았습니다. 미리보기에서 농도를 비교한 뒤 10%로 정했습니다.
- 변경: `src/calendar/calendar.css`에 `--calendar-weekend`(칸 배경 `--calendar-sheet`에 글자색 `--ink`를 10% 섞은 색)를 추가하고 `.calendar-day[data-weekday="0"]`·`[data-weekday="6"]`의 배경으로 씁니다. 각 테마의 `--ink`·`--calendar-sheet`에서 계산하므로 밝은·어두운 테마와 다섯 팔레트에 값을 따로 두지 않습니다. 규칙을 `is-outside`·`is-today` 앞에 두어 흐리게 표시한 날짜와 오늘은 기존 배경을 유지합니다. 요일 머리글, 저장 형식, API는 바뀌지 않습니다.
- 검증(Windows 11·Node.js 22.14.0·설치된 Chrome): 새 브라우저 테스트 `calendar-theme.spec.ts` "토·일 칸은 밝은·어두운 테마에서 평일과 다른 배경이고 오늘 강조는 유지한다"가 두 테마에서 토·일 배경이 평일과 다르고 서로 같으며 오늘 배경과도 다름을 확인합니다. `tests/browser/calendar` 전체와 `platform/mobile.spec.ts` 156건 중 152건 통과·4건 실패였고, 실패 4건(`monthly-calendar.spec.ts` 2건·`mobile.spec.ts` 2건)은 CSS를 되돌린 같은 장비에서도 똑같이 실패해 이 변경과 무관합니다. `npm run build`·`build:edge`·`check:structure`(오류 0)·`check:architecture`(위반 0)·변경 코드 Prettier·`git diff --check`를 통과했습니다.
- 검증 한계: 이 장비에서는 Playwright 브라우저 다운로드가 차단되어 Firefox·WebKit과 번들 Chromium은 실행하지 못했습니다. `npm test`는 고정 전환 의존성 설치 단계(`spawnSync npm ENOENT`)에서 멈춰 전체 Node 목록을 실행하지 못했습니다. `tests/calendar`·`tests/tooling`을 직접 실행한 71건은 통과 62·실패 7·skip 2였고, 실패 7건은 모두 `tests/tooling`의 Git·고정 소스·수집기 검사로 이 장비의 환경 원인이며 변경과 무관합니다.

## 2026-11-19 — 사내에서 지운 주간 할 일을 다시 추가하면 충돌로 보관되던 문제

- 사용자 보고(2026-11-19, 사내 운영 서버): 다른 팀원의 주간 할 일 목록에서 이번 주 기준 가져오기를 실행하자 충돌 보관함에 "주간 항목 3개 · 같은 항목이 이미 있어 보관했습니다"가 생겼습니다. 먼저 수정 쪽은 `(삭제된 항목)`이었고, 가져오기를 누른 사람이 나중에 수정으로 기록됐습니다.
- 원인: 주간 항목의 키는 `사람/주/업무`로 고정이라 지운 항목을 다시 추가하면 같은 키가 됩니다. 지운 항목은 공유본에 삭제 기록으로 남지만 사내 SQLite는 행을 지우므로, 사내 캡처(`server/sync/node/capture.mjs`의 `record`)는 변경 전 값을 없음으로 읽어 `create` 명령을 만들었습니다. reducer는 삭제 기록이 있는 키의 `create`를 `Entity already exists`로 거절하고, 한 명령에 묶인 나머지 항목도 함께 보관했습니다. 외부 서버는 같은 경우를 이미 복원으로 처리합니다.
- 수정: `record`가 주간 항목의 사내 행이 없을 때 `removedRecord`로 삭제 기록을 찾아 변경 전 값(`deleted: true`)으로 씁니다. 그 항목의 미전송 명령이 있으면 그것이 삭제일 때만 그 base를, 없으면 `sync_entities`의 삭제된 행을 씁니다. 세대·버전은 기존 경로대로 미전송 명령 또는 공유본에서 가져오므로 `makeOperation`이 `restore`를 만들고 reducer의 복원 검사(`baseVersion`)를 통과합니다.
- 기존 동작에 대한 영향: 주간 항목 외 entity와 처음 추가하는 주간 항목(`create`)은 그대로입니다. DB 스키마·저장 형식·프로토콜·reducer·외부 서버는 바뀌지 않습니다. 이미 보관된 충돌은 보관함에서 덮어쓰기를 고르면 해결 경로가 공유본의 삭제 기록을 base로 `restore`를 만들어 반영합니다.
- 검증(Windows 11·Node.js 22.14.0): 새 테스트 `sync-capture.test.mjs` "a weekly item added again after its removal…"는 실제 Node API로 추가→게시→삭제→게시→재추가, 그리고 게시 전 삭제·재추가 반복(capture refresh 전후)을 실행하고 미전송 명령을 실제 reducer로 반영해 충돌 0건·`restore`·`baseVersion` 연결을 확인합니다. 수정 전 코드에서는 `create`가 만들어져 실패했습니다. Node 테스트 목록 전체를 `origin/main`(`52f36c7`)과 수정본에서 각각 실행해 수정 전 828건(통과 688·실패 70·skip 70), 수정 후 829건(통과 689·실패 70·skip 70)이었고, 실패 목록은 같으며 차이는 새 테스트 1건의 통과뿐입니다. 실패·skip은 앞선 기록과 같은 Windows 환경 원인이며, `TEST_PG_BIN`이 필요한 `worker-sync-integration.test.mjs`(사내·외부 왕복)는 이 장비에서 skip됐습니다. `npm run build`·`build:edge`·`check:structure`(오류 0)·`check:architecture`(위반 0)·변경 코드 Prettier·`git diff --check`를 통과했습니다.

## 2026-11-19 — 사본 문서 순서 정리 운영 실행과 일회성 도구 삭제

- 운영 실행(사용자, 2026-11-19 오전, 사내 운영 서버): 사내 서버(pm2 `graeboard`)를 멈추고 `release-2026-11-18-2`로 업데이트한 뒤 `npm run backup`(`graeboard-2026-11-19T00-50-20.730Z.sqlite`, 검증 완료)을 받고 `sync:sheet-clone-document-order --apply`를 실행했습니다. 결과는 대상 사본·행·문서 0건, 건너뜀 0건, 대기열 추가 없음이었습니다. 데이터 변경은 없었습니다. 개발 DB 사본의 점검 결과도 0건이었습니다.
- 주의(실행 중 확인): 처음 `--database`에 없는 경로를 적었을 때 도구는 그 경로에 빈 DB를 새로 만들고(`openDatabase`가 폴더와 파일을 만듦) 연결된 팀이 없어 아무것도 출력하지 않았습니다. 운영 DB에는 영향이 없었습니다. 운영 도구가 아무 출력 없이 끝나면 경로부터 확인하고, `--database`를 빼서 `.env`의 `DB_PATH`를 쓰는 편이 안전합니다.
- 삭제: 두 환경에서 할 일을 마친 `scripts/sync/sync-sheet-clone-document-order.mjs`와 그 검사, 2026-11-04 주간 할 일 시각 채우기 도구 `scripts/sync/sync-weekly-order.mjs`, 두 npm 명령을 지웠습니다. `worker-sync-integration.test.mjs`의 주간 할 일 구간은 옛 형식 기록을 심고 도구를 실행하던 준비 대신 사내 API로 두 업무를 추가하고, 두 사이트 순서 일치·양쪽 순서 변경·409 거절·삭제·충돌 없음 검사를 그대로 유지합니다. 다시 필요하면 `release-2026-11-18-2` 태그에서 꺼냅니다.

## 2026-11-18 — 이전 외부 사본의 문서 순서 정리 도구(일회성)

- 승인(2026-11-18, 사용자): [DB 변경 지침](DATABASE_CHANGES.md)의 기존 데이터 일괄 보정으로 계획을 제시하고 도구 구현·개발 환경 적용을 승인받았습니다. 운영 실행은 대상 환경·DB·팀을 정해 별도로 승인받습니다.
- 대상: 외부 사본 생성 수정(같은 날, PR #201) 전에 외부에서 만든 사본. 행의 문서 목록은 문서 ID 순이고 위치값은 원본 그대로여서 두 사이트의 탭 순서가 다를 수 있고, 사내에서 문서를 추가·이동하면 위치값이 섞였습니다.
- `scripts/sync/sync-sheet-clone-document-order.mjs`(`npm run sync:sheet-clone-document-order`): `sync-weekly-order`처럼 사내에서 공유본(`project(state, pending)`)을 읽어 정상 동기화 명령을 만듭니다. 기준 순서는 공유 위치 순(같으면 문서 ID, 외부의 `byDocumentPosition`과 같음)입니다. 사본마다 명령 하나로 행 기록(`sheetCloneTask`)의 `documents`를 그 순서로, 문서 `position`을 0부터의 위치로 바꾸며 base는 공유 기록 그대로입니다. 같은 트랜잭션에서 사내 `sheet_clones.data`의 목록을 바꾸고 capture에는 남기지 않습니다. 목록과 문서 집합이 다르거나 사내 목록이 공유본과 다른 행은 바꾸지 않고 `skipped`로 보고합니다(문서가 없는 행의 빈 기본 문서처럼 고칠 것이 없는 행은 제외). 프로토콜 3은 사본 전체가 한 기록이라 목록 하나를 바꿔도 사본 전체가 나가므로 거절합니다. 스키마·저장 형식·payload 형식은 바꾸지 않습니다.
- 검증: `tests/sheet-clones/sheet-clone-document-order.test.mjs` 3건. 프로토콜 4·5 공유본에 목록 [one, two, three]·위치 4·0·2인 행을 두고 점검 모드가 아무것도 쓰지 않는지, 적용한 명령이 실제 reducer에 충돌 없이 반영돼 위치 0·1·2와 목록 [two, three, one]이 되는지, 바뀐 필드가 위치와 목록뿐인지, 사내 목록과 사내 reader 값이 공유본과 같은지, 재실행이 0건인지, 서버 시작(capture 새로 읽기) 뒤 사본 삭제가 반영되는지 확인합니다. 프로토콜 3 팀은 거절하고 대기열을 남기지 않습니다. 개발 사내 DB의 사본에서 점검 모드는 대상 0건이었습니다(프로토콜 4 이상).

## 2026-11-18 — 사내에서 삭제한 사본이 다시 생기던 문제

- 사용자 보고(2026-11-18, 사내 서버): 사본 "2026-11-13의 사본 (2)-회의 백업"을 사내에서 삭제하면 잠시 뒤 다시 생깁니다.
- 확인(GraeBoardData `sync-v1`을 실제 reducer로 재생): 사내 삭제 두 건(10:05·10:10, 사본·행·서식·문서 501개 변경)이 모두 Git에 게시됐습니다. 첫 건은 `Delete conflicts with edit` 충돌로, 둘째 건은 첫 건에 의존해 `Failed dependency`로 기록돼 공유본에 사본이 남았습니다. 어긋난 것은 사본 문서 8개의 `position`입니다. 이 사본은 11-13에 외부 사이트(작성 서버 `8b155617…`)에서 만들어졌고, 문서 entity의 순서 값이 사본 목록 순서와 달랐습니다(20개 중 8개, 예: 목록 1번째 문서가 position 2). 사내는 순서를 목록 위치로 계산하므로 삭제 base가 공유본과 항상 달랐습니다. 화면의 문서 순서는 양쪽 모두 목록으로 표시하므로 그동안 드러나지 않았습니다.
- 결정(사용자 요청): reducer·명령·저장 형식은 그대로 두고 사내 캡처에서 base를 공유값에 맞춥니다. 외부 생성 경로가 어긋난 값을 쓴 원인은 별도 추적 대상입니다.
- 수정: `server/sync/node/capture.mjs`의 `sharedDocumentPlace`가 사본 문서 before-image의 `title`·`position`을 미전송 명령의 desired 또는 `sync_entities`의 값으로 바꿉니다. 원래의 사내 값은 같은 캡처 안에서만 기억합니다. after는 사내 값이 그대로면 공유값을, 바뀌었으면 새 사내 값을 씁니다. 공유본에 없거나 형식이 맞지 않는 문서는 이전과 같습니다.
- 기존 동작에 대한 영향: 사본 문서 외 entity는 바뀌지 않습니다. 사본 문서는 공유값과 사내 값이 다를 때만 달라집니다. 사본을 편집할 때마다 모든 문서의 before-image를 읽는 경로(`sheet_clones` 트리거)도 after가 공유값으로 돌아오므로 순서 변경 명령을 새로 만들지 않습니다. 이미 기록된 충돌 2건은 공유본에 그대로 남으므로 충돌 보관함에서 정리해야 합니다.
- 검증: `tests/sheet-clones/sheet-clone-sync-document-base.test.mjs` 2건(편집 뒤 삭제, 이름 변경과 이동). 수정 전 코드에서는 둘 다 실패하고 수정 후 통과합니다. 각 명령을 실제 reducer로 공유본에 적용해 `applied`인지, 사본·문서가 삭제되는지, 이동 뒤 공유본의 순서가 사내 목록과 같은지 확인합니다.

- 원인 수정(같은 날, 재검토): 외부 사본 생성(`postgres-sheet-clones.mjs`)은 원본 문서를 문서 ID 순(`ORDER BY entity_key`)으로 사본 목록에 넣고 원본의 `position`을 그대로 복사했습니다. 그래서 목록 위치와 `position`이 어긋났고, 외부는 탭을 `position`으로(`byDocumentPosition`), 사내는 목록으로 보여 줘 같은 사본 행의 탭 순서가 두 사이트에서 다를 수 있었습니다. 이제 원본 탭 순서(`position`, 같으면 ID)로 목록을 만들고 `position`을 목록 위치로 씁니다. 사내 사본 생성(`ORDER BY position,id`)·사본 저장·사내 reader와 같은 규칙입니다. `sheet-clone-storage-contract.test.mjs`에 ID 순과 탭 순서가 다른 문서 세 개로 만든 사본의 목록·위치 검사를 더했습니다(수정 전 실패, 수정 후 통과). 이미 어긋난 사본의 정규화는 DB 변경 지침에 따라 별도 승인 후 진행합니다. CodeRabbit이 지적한 추가·이동 시 위치 섞임은 그 정규화로 해소합니다.

## 2026-11-18 — 상대가 주기 도중 올린 커밋으로 사내 동기화가 실패하던 문제

- 사용자 보고(2026-11-18, 사내 서버): `동기화 오류: Git operation failed (128, merge-base)`가 자주 표시되고 기다리면 사라집니다. 로그의 실패 주기는 137초가 걸렸고 `git merge-base --is-ancestor 60925e7… 5be8593…`이 `fatal: Not a valid commit name 5be8593…`로 끝났습니다. 원인은 2026-11-13 기록과 같습니다. 사내가 `sync-v1`을 받은 뒤 외부가 새 커밋을 올리고 상태에 알리면, 주기 마지막 상태 확인이 사내 clone에 없는 커밋으로 조상 관계를 묻습니다. 주기가 길수록 잦아집니다.
- 결정(사용자 요청): 문구 대신 동작을 고칩니다. 상태 확인 단계만 바꾸고 받기·올리기·충돌 처리와 DB·저장 형식은 바꾸지 않습니다.
- 수정: `GitCliTransport.hasCommit`(`git rev-parse --verify --quiet <oid>^{commit}`, 40자 소문자 ID만 허용)을 추가했습니다. `SyncService.peerReachable`은 상대 head가 없으면 `readHead()`로 `sync-v1`을 한 번 받고 다시 확인합니다. 그래도 없거나 받기가 실패하면 `verified: false`로 저장하고 주기는 성공으로 끝냅니다. 중단 오류는 그대로 전달합니다. `hasCommit`이 없는 전송(외부 GitHub API·테스트 대역)은 이전과 같이 바로 `verifyReachable`을 호출합니다. 외부는 사내가 올린 뒤에 상태를 알리므로 GitHub에 항상 그 커밋이 있어 해당하지 않습니다.
- 기존 동작에 대한 영향: 경합이 없으면 Git 명령이 `rev-parse` 한 번 늘어날 뿐 판단은 같습니다. 경합이면 받기(`ls-remote`·`fetch`) 한 번이 더해집니다. 받은 커밋은 `refs/remotes/origin/sync-v1`만 옮기며 연결의 `canonical_head`는 다음 주기의 수신이 바꿉니다. 화면의 외부망 반영은 상대 head가 사내 head와 같아야 "완료"이므로 이 경우 "대기"로 보입니다. 무관한 이력의 head는 계속 미확인이고, 이력 재작성은 수신 단계가 계속 오류로 알립니다. 다른 `verifyReachable` 호출(수신·체크포인트·보관·디렉토리·설정 키)은 바꾸지 않았습니다.
- 검증: `tests/sync/transport/sync-log.test.mjs`에 실제 Git 저장소 두 개로 경합을 재현하는 검사와 `hasCommit` 입력 검사를 추가했습니다. 수정 전 코드에서는 운영과 같은 `Git operation failed (128, merge-base)`로 실패하고 수정 후 통과합니다. 받은 뒤 확인·원격에 없는 커밋·받기 실패·중단 전달·무관한 이력과 실패 Git 명령 기록이 없는지 확인합니다.
- CodeRabbit 리뷰 반영(같은 날, PR #200): 상대 상태의 유효 기간(180초)은 `peerReachable` 전에만 검사했습니다. 그 사이 받기가 오래 걸리면 만료된 상태가 `verified: true`로 저장될 수 있어, 확인 뒤 한 번 더 검사합니다. 읽는 쪽(`node-status.mjs`·화면·`syncVerification`)은 시각을 다시 보므로 표시 오류는 없었고 동기화 로그의 `peerVerified`만 해당했습니다. 받기 도중 만료되면 미확인으로 저장하는 검사를 추가했고, 재검사를 빼면 실패합니다.
- 병합 전 검증(macOS·PostgreSQL 17): 최신 main과 합친 상태에서 `sync-integration.test.mjs`의 동기화 로그 검사가 실패했습니다. 이 검사는 상대가 올리지 않은 커밋을 상태로 알릴 때의 `merge-base` 128 실패를 "실패한 Git 단계 기록"의 예로 썼는데, 이번 수정으로 그 주기는 성공합니다. 검사를 두 부분으로 나눴습니다. 같은 경합에서는 주기가 성공하고 `lastError`가 비며 상대 상태만 미확인이다가, 그 커밋이 확인되면 확인됨으로 바뀝니다. 실패 기록·회복 표시는 공유 저장소(`remote.git`)를 한 주기 동안 치워 생기는 실제 Git 128 실패로 확인합니다(명령·코드·stderr·다음 주기의 회복). 고친 검사는 main의 `service.mjs`로는 `Git operation failed (128, merge-base)`로 실패하고 이 PR의 코드로는 통과합니다. 최신 main(`dccc4c5`)과 합친 상태에서 Node 22·PostgreSQL 17 전체 856건이 통과했습니다(실패·취소·skip 0).

## 2026-11-18 — 신규 업무 new 표시(12시간)

- 새로 등록한 업무에 등록 후 12시간 동안 빨간 `new`를 표시합니다. 연간 업무·사본 표(휴대폰 포함)는 작업명 셀의 문서 버튼 왼쪽, 업무 상세는 제목 줄의 **업무 상세** 오른쪽, 캘린더 주간 할 일은 업무 제목 뒤에 둡니다. 등록자를 포함한 모든 사람에게 보이고 엑셀 가져오기로 만든 업무는 제외합니다(사용자와 협의해 정함).
- 등록 시각은 기존 업무의 `createdAt`(`tasks.created_at`, 외부 task payload)을 씁니다. 동기화가 원래 시각을 그대로 옮기므로 사내·외부의 판단이 같습니다. 주간 할 일 응답에만 원본 업무의 `taskCreatedAt`을 더했고(SQLite·PostgreSQL, 조회 불가 항목은 `null`) DB·저장 형식·동기화 payload는 바꾸지 않았습니다.
- 가져온 업무는 가져오기가 만드는 UUID 버전 5 ID(`stableId`)로 구분합니다. 화면 추가·복제는 버전 4입니다. 판단은 `serverNow()`(마지막 `X-Server-Time` + `performance.now`) 기준이며, 새 업무만 만료 타이머를 갖고 시계 재보정으로 일찍 깨면 남은 시간만큼 다시 기다립니다. 글자는 CSS `::before`로 그려 셀 텍스트·복사·검색·내보내기에 섞이지 않습니다.
- 회귀 확인 중 두 건을 고쳤습니다. 표시 span이 셀 첫 `span`이 되어 제목 글자를 읽는 검사(`workspace.spec.ts:7705`)가 깨져 표시를 셀 내용 뒤로 옮겼습니다. 방금 만든 검사용 업무는 `new` 공간까지 확보하므로 작업명 오른쪽 여백 기대값을 24px에서 48px로 바꿨습니다(`:6659`).
- 검증: Node 22·PostgreSQL 17 전체 854건 통과(실패·취소·skip 0), 프런트엔드·Supabase Edge 빌드, 구조 오류 0·import 경계 위반 0. Chromium 전체 807건은 792 통과·14 실패·1 skip이었습니다. 14건 중 6건(`monthly-calendar:1533`, `document-toc:380`, `color-picker:486`, `mobile:482`, `mobile:1328`, `sheet-format-memo:158`)은 `origin/main` `34c7a47`에서도 같게 실패했고, 6건은 다른 워크트리의 브라우저 검사와 겹친 실행이었으며 단독 재실행에서 통과했습니다. 남은 2건이 위 수정 대상입니다. 수정 후 핵심 묶음(`test:e2e:core` 8개 spec)·주간 할 일·새 검사를 3개 엔진에서 실행해 334 통과·2 skip, 이후 표시 위치를 아이콘 기준 `top`으로 바꾼 뒤 새 검사 9건을 두 번, `workspace.spec.ts`의 해당 검사를 다시 통과했습니다. 새 검사는 시트·상세·주간 할 일 표시, 11시간 59분 유지·12시간 후 새로고침 없는 해제, 상세의 만료, 사본·휴대폰 위치, 실제 XLSX 가져오기 제외를 확인합니다. 운영 데이터·main·release 배포는 변경하지 않았습니다.
- main 통합(#204·#202 병합 후): 최신 main에 #205·#202·#200을 합친 상태에서 Node 856건 중 855건이 통과했습니다. 실패 1건(`sync-integration.test.mjs:1352`)은 #200 때문이며 #200을 빼면 17건이 모두 통과해 #200은 제외했습니다. #205·#202 관련 spec과 핵심 묶음의 3개 엔진 519건은 505 통과·6 실패·8 skip이었습니다. #202가 추가한 머리 배치 비교(`detail-emoji-copy.spec.ts`)는 업무 상세의 제목→링크 간격을 재므로, 새 업무의 `new`가 끼면 34.8px가 되어 실패했습니다. 링크 앞 요소를 `new` 표시가 있으면 표시로 잡도록 고쳐 3개 엔진 18건이 통과했습니다. 새 검사의 서버 시각 보정은 요청 시점이 아니라 응답 시점에 적용해 Firefox·WebKit의 경합 실패를 없앴고(9건 통과), WebKit `task-documents:2262`는 단독 재실행에서 통과했습니다.
- CodeRabbit 지적 4건 반영: 사본 편집 명령의 시각(`at`, 사본에서 추가한 행의 `createdAt`)을 기기 시계 대신 `serverNow()`로 정합니다. 서버 시각 재보정·절전 복귀에도 늦지 않도록 만료 확인을 최대 1분 간격으로 다시 합니다. 시트 셀·주간 항목의 `aria-description`에 `새 업무`를 덧붙이고(기존 접속자·문서 설명 유지) 업무 상세의 표시는 `새 업무` 이름의 이미지로 읽힙니다. 시트 셀의 글자에는 흰 테두리 그림자를 줘 셀 배경이 같은 빨강이어도 읽힙니다. `aria-description`을 정확히 비교하던 `sheet-presence.spec.ts`·`calendar-weekly-tasks.spec.ts` 기대값을 새 업무 설명을 포함하도록 고쳤습니다.

## 2026-11-18 — 꼬리 메모 전체 페이지 헤더·탭을 업무 상세와 통일

- 꼬리 메모 전체 페이지는 회색 배경 헤더 오른쪽에 테두리 있는 접기·전체 너비·닫기 버튼만 있었고, 링크 복사는 탭 줄 오른쪽 끝, 탭은 화면 왼쪽 끝에서 시작해 업무 상세 전체 페이지와 배치가 달랐습니다. 이모지 복사도 없었습니다.
- 헤더를 업무 상세와 같게 흰 배경, 왼쪽 **꼬리 메모**·링크 복사·전체 페이지 토글, 오른쪽 전체 너비·이모지 복사·닫기 순서로 바꾸고 테두리 없는 아이콘 스타일을 `Modal` 헤더 규칙과 공유합니다. 링크 복사는 `DocumentPanel`이 헤더 자리에 portal로 렌더링합니다. 탭 줄은 툴바·본문과 같은 가운데 폭으로 정렬합니다. 저장·초안·닫기 흐름과 DB 형식은 바꾸지 않았습니다.
- 회귀 검사 `detail-emoji-copy.spec.ts`의 꼬리 메모 전체 페이지 항목이 같은 화면 폭의 업무 상세와 제목 위치·글자 크기, 링크·토글 간격, 오른쪽 버튼 위치, 버튼 테두리·색·여백, 첫 탭·툴바 시작 위치를 비교하고 이모지 복사·Esc 순서를 확인합니다. 390px에서도 두 헤더의 여백·제목·링크·이모지·닫기 위치가 같고 펼치기·전체 너비 버튼이 숨는지 확인합니다.
- 검증: PostgreSQL 17 포함 Node 전체 854건 통과(실패·취소·skip 0), 프런트엔드·Supabase Edge 빌드, 구조 오류 0·import 경계 위반 0. 관련 브라우저 spec 5개(`detail-emoji-copy`·`annual-memos`·`document-links`·`task-documents`·`workspace-improvements`)를 Chromium·Firefox·WebKit에서 실행해 396건 통과·8건 skip·1건 실패였습니다. 실패는 WebKit `document-links.spec.ts:1317` 원본 메모 주소 제목 검사가 페이지 정리 중 `/api/presence` 접근 제어 오류를 기록한 것으로, 같은 검사를 WebKit에서 원본·사본 5회씩 반복한 10건이 모두 통과해 재현되지 않았습니다. 리뷰 반영 후 재빌드에서 `detail-emoji-copy` 전체와 해당 검사를 3개 엔진에서 다시 실행해 24건 모두 통과했습니다.

## 2026-11-18 — 월간 보기에서 팀 주간으로 바꿀 때 스크롤 위치 초기화

- 개인 월간에서 **팀 주간 일정 보기**로 바꾸면 내 주간 일정이 맨 위에 있는데도 화면이 중간 팀원부터 보였습니다. 두 보기가 같은 `.calendar-scroll` 요소를 재사용해, 월간 보기가 오늘 주로 옮긴 `scrollTop`이 팀 주간에 그대로 남았습니다.
- `Calendar.tsx`가 보기가 팀 주간으로 바뀔 때 레이아웃 단계에서 세로 스크롤을 0으로 옮깁니다. 월간 jump가 꺼 둔 `overflow-anchor`는 격자 위 입력에서만 다시 켜져 버튼으로 바꾸면 팀 주간까지 남았으므로 같은 시점에 지웁니다. 가로 위치·월간 보기의 오늘 이동·팀 주간 안의 주 이동은 바꾸지 않으며 DB·저장 형식 변경은 없습니다.
- 회귀 검사 `monthly-calendar.spec.ts`의 **개인 월간 보기에서 팀 주간 일정 보기로 바꾸면 맨 위의 내 주간 일정부터 보인다**는 팀원 6명·높이 700px에서 월간 격자를 400px 내린 뒤 전환해 스크롤 0, 남은 `overflow-anchor` 없음, 내 구역 머리글 노출을 확인합니다. 수정 전 Chromium에서 `scrollTop` 400으로 실패했고 수정 후 3개 엔진에서 통과했습니다.
- 검증: `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 854건 통과(실패·취소·skip 0), `npm run build`·`npm run build:edge`, `check:structure`·`check:architecture` 통과. `tests/browser/calendar/` 3개 엔진 390건 중 385건 통과·2건 skip, 실패 3건은 **늦은 팀원/기간 응답은 현재 범위에 섞이지 않으며 모바일은 모든 요일을 표시한다**의 시크릿 버튼 탭 이동으로, 수정을 뺀 기준 소스에서도 같은 위치에서 실패합니다. 새 검사는 3개 엔진에서 3회씩 반복 통과했습니다.

## 2026-11-18 — 새 Claude 아티팩트 공유 주소의 실제 제목 조회

- `/artifact/Bsxkr6atfFSNs6MpuJKoyF`를 붙여넣으면 실제 이름 대신 HTML의 `Claude Artifact`가 표시됐습니다. 기존 코드는 `/public/artifacts/:uuid`만 처리했습니다. 공개 페이지의 루트 `data-frame-uuid`와 실제 `/api/frame/:uuid` 응답을 확인해 새 `/artifact/:id`·`/code/artifact/:id` 주소를 지원합니다.
- 공통 HTML 파서가 유효한 UUID로 고정 HTTPS API 주소만 만들고, Node·Edge가 같은 공개 조회 헤더를 사용합니다. 로그인 쿠키·토큰 없이 제목을 조회하며 기존 DNS/IP 검사·고정 IP 접속·전체 5초 제한·응답 256KiB 상한을 유지합니다. 실패하면 기존 HTML 제목/URL을 사용하고 편집·실행취소·저장 동작과 DB 형식은 바꾸지 않습니다.
- 실제 사용자 URL은 Node 22.23.1의 공통 서비스와 Deno 2.9.6의 `requestEdgeLinkTitle` 경로에서 모두 **실내 공기질 기록**을 반환했습니다. Node 한 번의 로컬 조회는 약 0.5초였습니다. 초기 작업 공간의 Node 22.17.1에서는 같은 API가 Cloudflare 403으로 거절됐으므로 모든 실행 환경에서의 제공자 접근을 보장하지 않습니다. 실제 Supabase 배포 후의 동작은 별도입니다.
- 회귀 입력은 실제 공개 HTML/API 구조를 바탕으로 최소화했습니다. 기존 코드에서 Node 서비스·인증된 Node API·Edge 전송의 새 주소 검사가 실패하고 수정 후 통과했습니다. 추가로 유사 호스트·다른 경로·주석/스크립트·잘못된 UUID·사설 IP·조회 실패·시간 초과·중첩 후속 조회 차단을 확인했습니다. 관련 Node 검사 12건 통과.
- 최종 검증: Node 22.23.1·PostgreSQL 17 전체 854건 통과(실패·취소·skip 0), 프런트엔드·Supabase Edge 빌드, 구조 오류 0·import 경계 위반 0. Node 24.18.0으로 Chromium·Firefox·WebKit의 붙여넣기·비동기 수정/삭제·선택 글자·실행취소 관련 15건을 모두 통과했습니다. 별도 임시 DB와 Node 22.23.1 서버의 Orca 브라우저에서 실제 주소를 붙여넣기 이벤트로 입력해, 대역 없는 `/api/link-title` 조회 뒤 **실내 공기질 기록** 링크가 표시되고 원래 주소가 보존되는 것을 확인했습니다. 운영 데이터·main·release 배포는 변경하지 않았습니다.

## 2026-11-18 — PR #178·#179·#180·#181의 최신 main 통합

- 사용자 지시에 따라 #110은 제외하고 변경 이력 날짜 표시(#178), 붙여넣기 링크 제목(#179), 시크릿 일정 배지·3단 보기(#180), 꼬리 메모 전체 화면 탭(#181)을 기준 main `11d2c17`의 별도 작업 공간에 통합했습니다. 각 PR의 원래 커밋을 개별 merge commit의 부모로 보존했습니다.
- 충돌은 개발 안내·개발 변경 이력의 추가 문단에서만 발생해 양쪽 내용을 유지했습니다. 비문서 파일 22개 중 21개는 원래 PR과 바이트 단위로 동일하며, 공통 `tests/site/team-site.test.mjs`에는 최신 main의 외부 동기화 로그 검사와 #179의 링크 제목 검사를 모두 보존했습니다. #110의 커밋은 통합 이력에 포함하지 않았습니다.
- 실제 호출 경로의 링크 제목 전송·응답 처리, 같은 목록 메모 링크의 저장 후 탭 선택, 브라우저 제목 소유, 시크릿 0개 구간의 보기 복귀와 월요일 저장 키·금요일 이력 표시를 재검토했습니다. Claude 실제 API 응답이 차단돼 제목 형식을 확인하지 못했다는 #179의 기존 검증 한계는 유지합니다.
- 통합본에서 Node 22.23.1·PostgreSQL 17로 전체 `npm test` 852건, 프런트엔드·Supabase Edge 빌드, 구조·아키텍처 검사와 `git diff --check`를 통과했습니다. 검증 중 소스·테스트·빌드 산출물을 고정하고 서버 검사와 브라우저 검사를 순차 실행했습니다.
- 관련 Chromium·Firefox·WebKit 검사 261건의 최초 실행은 258건 통과·기존 WebKit 전용 스크롤바 조건부 건너뜀 2건·실패 1건이었습니다. 실패는 WebKit에서 원본 메모의 다른 시트 링크 클릭 후 두 번째 목록이 열리지 않은 경우입니다. 실행 기록에는 해당 링크를 여는 서버 요청이나 JavaScript 예외가 없었고, 코드를 바꾸지 않은 동일 항목 5회 반복 및 WebKit 문서 링크 전체 24건 재검증은 모두 통과했습니다. 최초 실패 원인은 확정하지 못했으므로 간헐적 실패 이력을 보존하며, 수정 완료나 최초 전체 실행 통과로 간주하지 않습니다.

## 2026-11-17 — 외부 로그 연결 오류 원인 표시와 설정 안내 보완

- Supabase가 처리된 오류 응답에도 붙이는 `sb-error-code: EDGE_FUNCTION_ERROR` 때문에 로그 연결 미설정(503)과 토큰 권한 오류(502)가 일반 서버·DB 장애 안내로 바뀌는 문제를 수정했습니다. 정확한 외부 로그 GET 경로에서 승인된 고정 안내만 표시하며 HTTP 상태·요청 ID를 유지합니다. 알 수 없는 본문, 다른 API 경로, 실제 CPU·함수 시작·요청 제한 코드는 기존 분류를 유지합니다. 서버 조회·동기화 처리·DB 형식은 바꾸지 않았습니다.
- 실제 로그 handler의 미설정 응답에 Supabase 헤더를 붙인 검사와 토큰·요금제·조회 한도 검사가 수정 전 실패하고 수정 후 통과했습니다. 브라우저 회귀도 오류 헤더와 요청 ID를 포함하도록 보완했습니다.
- 기존 GitHub Secret 원문을 읽을 수 없는 경우 `TEAM_SITE_SECRETS`를 덮어쓰지 않고 Supabase Edge Secrets에 로그 토큰·프로젝트·함수 UUID를 직접 등록하도록 설정 안내를 고쳤습니다. 원본 JSON을 보관한 자동 관리 방식과 같은 커밋의 강제 재배포 조건도 구분했습니다.
- 검증(기준 main `871d7f8`): Node 22.23.1·`TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 850/850 통과(실패·취소·skip 0), 프런트엔드·Edge 빌드, 구조 오류 0·import 경계 위반 0. `sync-log.spec.ts` 21/21이 Chromium·Firefox·WebKit에서 통과했습니다(`E2E_PORT=4441`). 개발 외부 사이트의 실제 로그 조회는 해당 Supabase 프로젝트의 전용 토큰 등록 후 별도 확인이 필요합니다.

## 2026-11-17 — 외부 Supabase 동기화 로그 조회

- 외부에서도 기존 **동기화 로그** 팝업을 열어 CPU·메모리·시간 한도 종료, 실행 실패, 동기화 HTTP 오류와 제공된 실행 ID·CPU 사용 시간을 확인합니다. 팀장·시스템 관리자 권한을 매번 확인하고, 조회 오류를 빈 기록으로 숨기지 않습니다. 사내 파일 로그·기록 수준·내려받기 동작은 유지합니다.
- Supabase Management Logs API 조회와 가공은 기존 Supabase Edge Function에서 처리합니다. Cloudflare gateway의 전달 코드는 유지합니다. Edge 로그 경로는 Git·공유본·미전송 명령을 읽거나 동기화를 예약하지 않습니다. 최근 24시간, 50+1행, 메시지 1,200자, 응답 256KiB·8초, 인스턴스별 15초·8쪽 캐시/동시 요청 병합/최소 3초 간격으로 제한하고 UI의 자동 조회는 추가하지 않았습니다. 기존 Supabase 기록만 읽으며 DB 스키마·저장 형식은 변경하지 않았습니다.
- 선택 Secret `GRAEBOARD_LOGS_TOKEN`은 Supabase Edge에만 전달하고 배포용 토큰을 대체값으로 사용하지 않습니다. 배포 때 graeboard 함수 UUID·프로젝트를 설정하며 Actions 출력에서 선택 토큰도 마스킹합니다. 외부 토큰 발급·연결·교체·폐기와 조회 범위는 사용·운영·클라우드·개발 안내에 반영했습니다. 기존 진단의 `failed` 단계와 팀 디렉터리 동기화 오류도 오류 조회에 포함합니다.
- 운영 Supabase의 공개 Logs API를 로그인된 관리자 세션에서 읽기 전용으로 확인했습니다. 첫 쿼리에서 ClickHouse 시간 열과 출력 별칭의 충돌을 발견해 `timestamp_text`로 고쳤습니다. 수정한 쿼리는 CPU 사용 2,000ms를 포함한 오류 3건을 반환했고, 전체 기록의 첫 50건과 다음 50건을 중복 없이 조회했습니다. 운영 데이터·설정·토큰을 바꾸거나 이 기능을 배포하지 않았습니다. 전용 최소 권한 토큰으로 배포한 뒤의 화면 확인과 실제 운영 CPU 측정은 별도입니다.
- 로컬 Deno 2.9.6 수동 검사에서 4바이트 문자로 채운 256,593바이트 응답을 매번 캐시 없이 50회 처리했습니다. 첫 실행 18.43ms·중앙값 1.34ms·최대 18.43ms였고, 마스킹 정규식에 부담을 주는 `token` 반복 문자열은 중앙값 9.06ms·최대 11.10ms였습니다. 모두 50건으로 제한해 반환했습니다. 합성 응답의 로컬 경과 시간이며 인증·네트워크·운영 동시 부하를 제외하므로 Supabase의 실제 CPU 한도 보장 수치는 아닙니다.
- 최종 검증(기준 main `7f167e5`): Node 22.23.1·`TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 848/848 통과(실패·취소·skip 0). 프런트엔드·Edge 빌드, 생성된 Edge 함수의 `deno check`, 구조 오류 0·import 경계 위반 0을 확인했습니다. `sync-log`·`data-sync` 브라우저 81/81이 Chromium·Firefox·WebKit에서 통과했습니다(`E2E_PORT=4439`). 외부 오류 상세·페이지 이동·좁은 화면·자동 조회 없음·조회 실패 표시와 기존 사내 로그·동기화 흐름을 확인했습니다. 실제 API 권한·배포 설정·호출 경로를 자체 검토했고 추가 차단 결함은 발견하지 못했습니다. 로그는 `/tmp/graeboard-log-*.log`, 화면은 `/tmp/graeboard-log-browser-results/`에 남겼습니다.

## 2026-11-17 — 운영자 PC의 프로토콜 5 전환 준비

- 미병합 #162의 외부 운영자 전환 기능을 최신 main에 통합했습니다. 외부는 PC의 Node에서 기존 `SyncService.upgrade`로 PostgreSQL·Git을 전환하고 사내는 같은 전환 커밋을 받습니다. `--upgrade` 기본은 읽기 전용이며 `--execute`와 전환 전 head/hash가 필요합니다. 이미지 비밀값은 전환에서 요구하지 않고 혼합 CLI 실행 옵션은 설정 파일을 열기 전에 거절합니다.
- 실제 자료의 큰 충돌 보관 원문 때문에 64MiB 해제 한도를 넘었습니다. Node와 운영자 전환·가져오기·이어받기에만 512MiB 해제 한도를 적용했습니다. Git 압축 객체와 외부 Edge 해제 한도 64MiB, canonical JSON/gzip·전환 봉투·DB 스키마는 그대로입니다. Node bootstrap·전환 수신·checkpoint 생성/가져오기를 함께 연결했습니다. checkpoint 가져오기도 기존 이미지 지연 옵션을 따르도록 누락 경로를 수정했습니다. 일반 가져오기의 이미지 검증은 유지합니다.
- Git 게시 후 응답을 잃으면 기존 head/hash로 재실행합니다. DB까지 반영한 경우에도 정확한 직계 전환·이전 hash·현재 결과 hash와 paused 상태가 일치해야 완료로 인정합니다. 다른 head/hash나 미전송·미해결 충돌은 거절합니다. 운영자 Git 요청만 120초, Edge 기본은 20초입니다.
- 운영 자료를 복제한 격리 PostgreSQL·SQLite·로컬 Git에서 검증했습니다. 외부 전환 중 Git 게시 응답 유실을 주입하고 같은 명령으로 수신 재개 및 완료 뒤 재실행을 확인했습니다. 외부 실행(조회·실패 주입·재시도 포함) 151.8초/최대 RSS 7.14GiB, 실제 사내 Node worker 수신 110.8초/7.08GiB였습니다. 같은 hash의 프로토콜 5 표준 checkpoint를 만든 뒤 빈 외부 DB로 가져오기 48.3초/6.04GiB를 확인했습니다. 이 수치는 48GiB MacBook과 로컬 DB/Git, Node heap 8GiB에서 측정했으며 운영 네트워크·Linux 성능 보장은 아닙니다.
- 전환 전·후 snapshot은 압축 48,693,712/49,550,333바이트, 해제 490,437,311/494,503,681바이트였습니다. 기존 충돌 원문 114건·receipts 7,359건·outbox 원문 3,597건은 모두 동일했고, 표시용 공유 사전을 풀어 비교한 업무 레코드 33,734개의 내용·삭제 상태·세대를 보존했습니다. 내부 SQLite 무결성·외래 키 검사를 통과했습니다. 실제 운영 DB·Git의 전환이나 사내 서버 재시작은 실행하지 않았습니다.
- 회귀·빌드의 최종 결과는 이 변경의 PR에 기록합니다. 맥북 외부 설정, 사내 `/GraeBoard`·`/GraeBoardData/weekly-plan.sqlite`·PM2 3번, 메모리 준비와 원래 확인값으로 재실행하는 명령을 운영 안내에 정리했습니다.

## 2026-11-16 — 큰 충돌 해결 요청의 Edge 실행량 축소

- 운영의 충돌 해결 POST가 HTTP 546으로 실패했고 같은 시각 함수 로그의 `CPU Time exceeded`를 확인했습니다. 이전 수정은 목록·수신 조회를 복구했지만, 큰 사본의 연속 해결 저장은 검증 범위에서 빠졌습니다.
- 외부 해결 경로를 `worker/sync/sync-resolve.mjs`로 분리했습니다. 선택한 수정의 desired만 읽고 이전 충돌은 팀·저장소·해결 상태만 읽습니다. outbox 중복 확인을 원문 읽기보다 먼저 수행하고, 덮어쓰기 사전 적용 결과를 화면 반영에 재사용합니다. 먼저 수정 유지는 변경·의존성이 없는 해결 명령이므로 다른 pending 업무 원문과 화면 자료를 재처리하지 않습니다. DB 구조·기존 원문·Git 형식·충돌 거절 기준은 유지합니다. 사내 SQLite 업데이트는 이 외부 실행량 수정의 선행 조건이 아닙니다.
- 신규 PostgreSQL 회귀 검사는 9MiB 초과 합성 사본 충돌 17건으로 저장 실패의 전체 롤백·재시도, 선택 값 보존, 중복·stale head·진짜 재충돌 거절, 연속 유지, canonical 원문 보존과 공유 반영 후 목록 0건을 확인했습니다. 이전 운영 코드에서 이 검사가 실패하고 수정본에서는 통과했습니다.
- 별도 운영 복제본과 `supabase/edge-runtime:v1.77.9`에서 CPU hard limit 2,000ms·메모리 256MiB를 적용했습니다. 약 9.2MB 충돌의 첫 덮어쓰기 저장은 200, 같은 사본의 양립 불가 수정 36건은 의도한 409, 나머지 36건의 먼저 수정 유지는 모두 200이었고 자원 한도 오류가 없었습니다. 이 검증의 저장·선택은 격리 복제본에서만 수행했습니다. 운영 화면의 충돌을 대신 해결하지 않았습니다.
- 같은 제한 환경에서 공유 게시 후 로컬 반영이 중단되는 사례도 재현했습니다. 원인은 전송 명령만으로 실행량을 계산해 작은 유지 명령들이 참조하는 큰 충돌 원문을 한꺼번에 적재한 것이었습니다. 게시 후보·수신 예산에 참조 원문 크기를 반영하고 화면 projection·pending coverage에는 참조 정보만 읽도록 수정했습니다. 중단된 첫 게시의 수신 복구 후 나머지 36건도 모두 게시·로컬 반영되어 격리 복제본의 pending·미해결이 각각 0건이 됐습니다. 운영 선택을 대신 수행한 결과가 아닙니다.
- 관련 Chromium 브라우저 검사 10건, 앱·Edge 빌드, 코드 배치·import 경계 검사 통과. 전체 Node/PostgreSQL 회귀 831건(skip 0, 약 15분), 추가 프로토콜·projection·slice 해시 22건과 최종 구조 CI 동등 검사 39건을 통과했습니다. 운영 복제본의 기존 충돌 114건은 해결 표시 외 원문이 같고, 기존 outbox 3,560건의 payload도 같음을 비교했습니다.

## 2026-11-16 — 외부 충돌 목록 요약 저장소와 해결 후 수신 복구

- 운영 로그에서 12:53:47(KST)의 충돌 해결 POST는 200이었지만, 이후 약 6.2MB outbox의 해결 대기 조회가 PostgreSQL statement timeout으로 실패하고 bootstrap에는 연결 시간 초과가 발생했음을 확인했습니다. Git 게시 이후 로컬 적용 복구에서도 CPU Time exceeded가 관찰됐습니다. 앞선 목록 조회 수정과 한 건씩 표시하는 8MiB 제한은 해결 후 흐름을 보장하지 못한 임시 조치였습니다.
- 사용자가 Supabase GraeBoardData(`hzwlnajhrkpggkpnmryq`)의 요약 저장소 추가·검증·운영 적용을 명시적으로 승인했습니다. 외부 team v3→v4는 충돌·outbox 목록용 파생 테이블 두 개와 원문 변경 시 무효화 트리거를 추가합니다. 원문과 업무·이력·권한·이미지, Git 프로토콜과 사내 SQLite는 변환하지 않습니다. 요약의 원하는 값은 SHA-256으로 비교하며 목록에서 큰 원문을 읽지 않습니다. 원문·요약 저장은 같은 트랜잭션이고 논리 복원·프로필 이동도 요약을 생성합니다. 이전 team v3는 제한된 호환 조회를 유지합니다.
- 이름 중복 검사에서 이미 읽은 사본을 다시 SQL로 파싱하지 않고 나머지 이름만 한 번 추출합니다. 게시 후 로컬 commit 중단 시 이미지 수신은 receipt와 outbox 해시를 대조해 이미 반영된 명령의 재검증을 생략합니다. 실제 acknowledge·충돌 상태·미전송 이미지 참조는 기존 트랜잭션에서 보존합니다. 내부·외부 공통 해결 방법 비교는 큰 JSON 문자열을 만들지 않고 같은 JSON 값을 직접 비교합니다.
- 실제 PostgreSQL의 이전 버전 업그레이드·신규 초기화 일치·실패 롤백·재실행·원문 해시 보존·해결 저장 롤백·논리 복원·프로필 이동과 대용량 목록·상세 재조회, 게시 후 로컬 commit 중단·복구를 검증했습니다. 수정 전 코드에서 게시 후 중단 복구의 중복 재검증 테스트가 실패함도 확인했습니다. Chromium·Firefox·WebKit 충돌 화면 검사 9건이 통과했습니다. 전체 Node 테스트 830건(건너뜀 0), 논리 이관·복구 집중 검사 3건과 외부 프로필 이동 API 검사 1건이 통과했습니다. 프런트엔드·Edge 빌드, 코드 배치·의존 방향 검사와 `git diff --check`가 통과했습니다. 운영 원문 복제본의 충돌 114건·outbox 3,560건은 v3→v4·실패 롤백·재실행·v3 되돌림 후에도 원문 해시가 같았습니다. 복제본 전환 4.667초, 미해결 37건 API 20건/17건은 각각 5ms/2ms·14,607/12,392바이트였습니다. 로컬 PostgreSQL 측정이며 운영 네트워크 시간을 포함하지 않습니다. 운영 백업에서는 기존 문서 4개의 이미지 참조 11개가 이미 R2 및 Git에서 조회되지 않아 파일을 확보하지 못했습니다. 원문 참조와 조회 가능한 이미지 2,292개는 보존하며 이번 migration은 이미지 저장소를 쓰지 않습니다.

## 2026-11-16 — 외부 운영 충돌 목록의 PostgreSQL 시간 초과 수정

- 운영 `graeboard.pages.dev`에서 미해결 38건의 목록이 HTTP 500으로 실패했습니다. Supabase 함수·PostgreSQL 로그를 읽어 `57014 / canceling statement due to statement timeout`과 실패한 `CONFLICT_SUMMARIES` 조회문을 확인했습니다. 읽기 전용 집계에서 38건 합계 352,829,026바이트, 최대 9,286,806바이트였습니다. 20건 제한만으로는 약 186MB를 한 조회에서 처리하게 됩니다.
- 외부 목록은 기존 키 순서와 상태 필터로 최대 21건의 ID·본문 바이트 수만 먼저 읽고, 최대 20건·합계 8MiB에 해당하는 항목만 요약합니다. 한 건이 예산을 넘으면 그 한 건을 온전히 반환합니다. `next`는 실제 반환한 마지막 ID이므로 **더 보기**로 누락·중복 없이 계속 읽습니다. 내부 목록과 단건 상세, 해결·저장 흐름은 그대로입니다.
- PostgreSQL 요약은 큰 본문 전체를 `jsonb`로 변환한 뒤 값을 제거하던 방식에서 `json_to_record`로 목록에 필요한 필드만 추출하는 방식으로 바꿨습니다. 운영의 같은 미해결 한 건에 대한 읽기 전용 `EXPLAIN ANALYZE`는 기존 6,104.652ms, 변경 조회 951.511ms였습니다. 이는 SQL 한 건의 측정이며 배포된 HTTP 응답 시간 보장이 아닙니다.
- 회귀 검사는 9MB 이상 충돌, 다음 쪽의 읽으면 실패하는 JSON, 8MiB 아래 항목들의 누적·한글 바이트 경계, 마지막 커서, 전체 상세 보존과 목록·상세 메타데이터 일치를 포함합니다. 수정 전에는 다음 쪽 JSON까지 해석해 500으로 실패했고 수정 후 통과했습니다. 운영 충돌의 해결·삭제나 DB 스키마·영속 형식 변경은 수행하지 않았습니다.
- 최종 검증: Node 22.23.1·PostgreSQL 17 전체 826/826 통과(실패·취소·skip 0, 약 14분 18초), 관련 검사 8/8 통과, 프런트엔드·Edge 빌드 성공, 구조 오류 0·import 경계 위반 0. Node 24.18.0·`E2E_PORT=4449`에서 Chromium·Firefox·WebKit의 충돌 목록 이어 읽기·완료 내역·큰 사본 비교/선택 9/9 통과. Node 22의 기존 Playwright 수집 오류(`Unexpected module status 3`)는 설치된 Node 24 실행기로 우회했으며 의존성·런타임 설정은 바꾸지 않았습니다. 포맷·`git diff --check`와 실제 호출 경로 자체 검토도 통과했습니다.

## 2026-11-16 — 연간 변경 이력의 금요일 날짜 표시 분리

- 연간 머리글과 변경 이력이 `annualWeekDate`를 공유해 월요일 키 `2026-11-16`은 `2026-11-20(금)`, 연말 키 `2026-12-28`은 `2027-01-01(금)`으로 표시합니다. 셀·원본 이력의 월요일 키와 복원 요청은 유지하고, 날짜 셀이 없는 사본 편집 이력의 개수/revision 요약은 바꾸지 않습니다. DB 스키마·영속 형식 변경은 없습니다.
- 합본 PR #177에서 이 기능만 공통 base `ecfb556b32762c0d6121b840739ced186e01e02c`의 독립 브랜치로 분리했습니다. `shared/domain.js`, `src/Panels.tsx`, `tests/browser/sheet/history-dates.spec.ts`는 1차 리뷰 보완까지 포함한 최종 소스 `9420992e56d978f9bf8889c204e3caddd5465b96`와 동일합니다. 해당 리뷰의 수정은 다른 기능에 한정되어 이 기능의 추가 수정이나 독립성 보정은 없으며, 개발·사용 안내도 이 기능의 문단만 가져왔습니다.
- 독립 검증: Node 22.23.1·PostgreSQL 17.11에서 `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 826/826 통과(실패·취소·skip 0). 기존 날짜·기간 검사에서 월·주 이동, 2000~2100년의 연말 주차 중복 방지, 인사이트의 표시 월 경계, 다음 연도 공통 서식도 확인했습니다. `npm run build`, `npm run build:edge`, `npm run check:structure`(722개 파일·오류 0·기존 검토 알림 38), `npm run check:architecture`(447개 모듈·위반 0)가 통과했습니다. 프런트 빌드에는 기존 700kB 초과 청크 경고가 남습니다.
- `E2E_PORT=4445 npm run test:e2e -- tests/browser/sheet/history-dates.spec.ts`를 Chromium·Firefox·WebKit에서 실행해 3/3 통과했습니다. 실제 금요일 머리글·변경 이력·연도 경계와 월요일 복원 요청·원본 이력 키를 확인했습니다. 임시 DB·이미지만 사용했으며 운영 데이터 변경·푸시·PR 생성·병합·배포는 수행하지 않았습니다. 이번 826건과 브라우저 3건은 독립 실행 결과이며 과거 합본의 검증 건수를 포함하지 않습니다.

## 2026-11-16 — 붙여넣기 링크 제목 독립 분리

- 기준 `ecfb556b32762c0d6121b840739ced186e01e02c`에서 `fix/pasted-provider-titles`를 시작해 합본 최종 소스 `9420992e56d978f9bf8889c204e3caddd5465b96`의 링크 제목 소스·검사 4개만 옮겼습니다. 해당 파일은 원본과 바이트 단위로 동일하며, 개발·사용 안내도 URL 붙여넣기 문단만 반영했습니다. DB 스키마·영속 저장 형식과 편집기 구현은 변경하지 않았습니다.
- 기존 `DocumentLinkTitle` → 인증된 제목 API → 공통 서비스 → Node/Edge 전송 경로를 재사용합니다. YouTube는 고정 oEmbed 주소, Claude 공개 Artifact는 고정 공개 메타데이터 주소를 먼저 조회하고 실패하면 기존 HTML/URL 동작으로 돌아갑니다. DNS/IP·리다이렉트 검사, IP 고정 접속, 256KiB 응답과 총 5초 제한을 유지합니다. 일반 HTML의 제목 우선순위를 보존하고 일반 서비스명인 `YouTube`·`Claude Artifact`에만 OG 제목을 우선하는 기존 보완도 포함했습니다.
- 리뷰 보완 범위: 첫 리뷰 수정 커밋은 이 4개 소스·검사 파일을 변경하지 않았습니다. 리뷰에서 정정한 Claude 근거 범위는 유지합니다. 공개 HTML의 API 경로는 확인했지만 API는 Cloudflare 차단 응답이었고, `artifact.title`·`data.title` 구조는 실제 공개 응답/클라이언트에서 확인하지 못한 추정 fixture입니다. fixture 기반 Node·Edge·API 처리를 검증한 것으로, 실제 Claude 제목 조회 성공은 미검증입니다. 공개 YouTube 단축 URL의 실제 서비스 조회 성공은 기존 부모 검증 근거이며 이번 실행에서 다시 조회한 결과로 세지 않습니다. 사용자 이미지의 특정 URL도 제공되지 않았습니다.
- 이번 독립 Node 검증: Node 22.23.1·PostgreSQL 17.11에서 `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test`로 828건 통과, 실패·취소·skip 0건(854080ms). 링크 제목 10건과 실제 PostgreSQL을 사용하는 `team-site` 4건을 포함합니다. team-site의 제목 전송은 fixture이며 실제 제공자 응답 성공을 대신하지 않습니다. 과거 합본의 828건·리뷰 99건을 이번 실행으로 재집계하지 않았습니다.
- `npm run build`, `npm run build:edge`, `npm run check:structure`, `npm run check:architecture`와 변경 소스·검사 4개의 Prettier 검사가 통과했습니다. 구조 721개 파일·오류 0·기존 검토 알림 38건, import 경계 447개 모듈·위반 0건이며 기존 700kB 초과 번들 경고는 남아 있습니다.
- 브라우저 검증: `E2E_PORT=4444 npx playwright test tests/browser/documents/document-input.spec.ts --grep '외부 URL은|조회 중 고친 URL|링크 앞 문단 편집|제목 조회 중 링크|제목 조회 속성이'`로 Chromium·Firefox·WebKit 15건 모두 통과(실패·skip 0건). URL 즉시 링크화, 제목 변경 undo/redo, 조회 중 수정·삭제, 실패 시 보존, 선택 글자·코드·원문 붙여넣기, 앞 문단 편집 후 위치 추적과 제목 조회 비활성화를 확인했습니다. 임시 DB·이미지와 독립 포트만 사용했으며 로그·상세 보고서는 `/tmp/graeboard-split-link-*`에 기록했습니다.

## 2026-11-16 — 시크릿 일정 배지와 3단 보기 독립 분리

- 합본의 최종 소스 `9420992`에서 시크릿 일정 기능만 공통 base `ecfb556` 기반 `feat/secret-calendar-view-modes`로 분리했습니다. `Calendar.tsx`·`secret-calendar.css`·`secret-calendar.ts`·`useSecretCalendar.ts`·`secret-calendar.spec.ts`는 원본과 바이트 단위로 동일하며, 개발·사용 안내는 해당 기능 문단만 반영했습니다.
- 현재 개인 월간의 상단 표시 월 범위 또는 본인의 주간 기간과 겹치는 시크릿 일정 개수를 배지로 표시하고 숨기기 → 시크릿만 보기 → 전체 보기로 전환합니다. 기존 버튼·로컬 저장·storage 이벤트·삭제·실행취소 경로를 재사용합니다. 일정 v2·IndexedDB·서버 DB 형식은 유지하고 보기 선호만 별도 사용자별 localStorage 키에 기억합니다.
- 1차 리뷰의 `only + 현재 범위 0개` 잠금 수정을 포함합니다. 0개일 때 버튼은 비활성화하되 표시용 모드만 전체 보기로 바꿔 일반 일정을 보여 주고, 저장된 only 선호는 보존합니다. 마지막 일정 삭제·빈 주/월·팀 이동·다른 탭·새로고침에서 일반 일정이 표시되고, 시크릿이 있는 범위로 복귀하거나 삭제를 실행취소하면 only로 돌아오는 회귀를 유지했습니다.
- 독립 검증: Node 22.23.1·npm 10.9.8에서 `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` **826/826 통과**(실패·취소·skip 0). `npm run build`·`npm run build:edge` 성공, `npm run check:structure` 오류 0(기존 역할 검토 안내 38건), `npm run check:architecture` 위반 0을 확인했습니다. 프런트 빌드의 700kB 초과 청크 안내는 남아 있습니다.
- `E2E_PORT=4446 PLAYWRIGHT_JSON_OUTPUT_FILE=/tmp/graeboard-split-secret-browser.json npx playwright test tests/browser/calendar/secret-calendar.spec.ts --reporter=list,json --output=/tmp/graeboard-split-secret-browser-results` **87/87 통과**(Chromium·Firefox·WebKit 각 29건, 실패·skip 0). 범위 겹침·3단 모드·0개 비활성/일반 일정 표시·검색·선호 보존·다른 탭·팀 전환·삭제복원과 기존 문서/이미지·소유자 격리 회귀를 실행했습니다. 생성된 390px 모바일 배지와 팀 주간 화면도 확인했습니다.
- 그래프 MCP가 세션에 노출되지 않아 `rg`·파일 읽기로 실제 호출 경로를 확인했습니다. Node/PG와 브라우저 검사는 이 워크트리 안에서 순차 실행하고 임시 DB·이미지만 사용했습니다. 이번 독립 실행 수치만 기록하며 과거 합본의 검증 수치를 재사용하지 않습니다. 푸시·PR·병합·배포와 운영 화면 검증은 수행하지 않았습니다. 실행 로그·원본 해시·최종 커밋 보고서는 `/tmp/graeboard-split-secret-*`에 보존했습니다.

## 2026-11-16 — 꼬리 메모 전체 화면 탭 독립 분리

- 공통 기준 `ecfb556b32762c0d6121b840739ced186e01e02c`에서 메모 기능을 독립 분리했습니다. source/test 10개는 합본의 리뷰 보완을 포함한 `9420992e56d978f9bf8889c204e3caddd5465b96`과 동일하며, 현재 개발·사용 안내에는 메모 관련 문단만 반영했습니다.
- 전체 화면은 고정 **꼬리 메모** 제목 아래 기존 문서 탭과 선택 본문을 표시합니다. `AnnualMemoPanel`이 하나의 dialog를 소유하고 `AnnualMemoDocumentPanel`·`DocumentPanel`의 편집기·선택·초안·저장·실행취소 경로를 공유합니다. 원본·사본 링크, 읽기 전용·발표, 모바일 전환도 같은 목록을 사용합니다.
- 1차 리뷰에서 확인된 메모 주소의 탭 이동 후 React #185와 최초 메모 링크 무시를 보완한 상태입니다. 브라우저 제목은 `DocumentPanel`만 보고하며, 메모 이름이 `문서 1`이어도 실제 이름을 우선합니다. 같은 팀·연도 또는 사본의 링크는 기존 목록의 탭을 선택하고, 중첩 패널은 저장 후 닫습니다. 저장 실패 시 선택과 입력을 보존하며 다른 팀·연도·사본은 별도 패널로 엽니다.
- 독립 검증: Node 22.23.1·npm 10.9.8·PostgreSQL 17.11에서 `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 826/826 통과(실패·취소·skip 0). `npm run build`·`npm run build:edge` 성공(기존 700kB chunk 경고 유지), `npm run check:structure` 오류 0·검토 알림 38, `npm run check:architecture` 위반 0, 변경 source/test 10개 Prettier 통과.
- 독립 브라우저 검증: `E2E_PORT=4447`의 임시 SQLite·이미지 서버에서 Chromium·Firefox·WebKit 156건 중 154통과·2건너뜀·실패 0(재시도 0). `annual-memos`·`document-links` 전체, `document-browser` 꼬리 메모, `task-documents` 전체 페이지·열람자, `workspace-improvements` 메모·모바일, `sheet-format-memo` 발표 회귀를 실행했습니다. Chromium·Firefox는 각 51통과·1건너뜀, WebKit은 52통과이며 건너뜀은 기존 WebKit 전용 일반 스크롤바 검사입니다. 원본·사본의 제목 단일 소유와 `문서 1` 이름, 같은 목록 링크 이동·저장 실패·재시도·중첩 닫기, 다른 목록 분리도 포함합니다. 전체 화면·390px 모바일 스크린샷을 직접 확인했습니다.
- 검증 후 추가 source/test 변경 없이 분리 범위와 원본 일치를 확인했습니다. 정확한 명령·집계·제약·파일 비교는 `/tmp/graeboard-split-memo-report.json`, 실행 로그와 브라우저 화면은 `/tmp/graeboard-split-memo-*`에 보존합니다. 실제 모바일 기기·운영 배포 검증은 수행하지 않았습니다.
- DB 스키마·영속 저장 형식·서버 API 변경은 없습니다. 메인·원본 워크트리는 읽기만 했으며, 의존성은 메인의 `node_modules` 심볼릭 링크를 사용합니다. 그래프 도구가 세션에 노출되지 않아 Git diff·`rg`·소스 읽기로 실제 호출 경로와 기존 회귀를 확인했습니다. 과거 합본 검증 수치는 이번 독립 실행 결과로 계산하지 않습니다.

## 2026-11-15 — JSON 파일명에 선택 주차 표시

- 현재 보기·선택 기간 수행 업무의 두 JSON 형식에 화면과 같은 월별 주차 범위를 넣었습니다. 업무 데이터는 `graeboard-2026년-10월1주~11월4주-tasks.json`, 상세 보관은 같은 이름에서 `-tasks`를 뺍니다. 한 주는 한 번만, 연말을 넘는 기간은 양쪽 연도를 표시합니다. 원본·사본에 동일하게 적용하고 전체는 기존 연도 기준 이름을 유지합니다.
- 기존 기간 표기와 `download`/`saveFile`을 재사용합니다. 별도 조회·업무 순회 없이 클릭 시 파일명만 정하며 서버 API·JSON 본문·DB·동기화에는 변경이 없습니다. 선택적 파일명을 전달하지 않는 CSV/XLSX·충돌 로그·가져오기 예외 다운로드는 기존 응답 헤더를 그대로 사용합니다.
- 최종 검증(구현 `a64cdf8`, 기준 main `89a1c94`): Node 22.23.1·`TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 826/826 통과(실패·취소·skip 0). Node 24.18.0 프런트·Edge 빌드 성공, 구조 오류 0·import 경계 위반 0. `export-work-period` 브라우저 검사 3/3이 Chromium·Firefox·WebKit에서 통과했습니다(`E2E_PORT=4433`). 두 JSON 형식과 원본·사본의 기간/전체 파일명, 한 주·연도 경계·0건, 기존 CSV와 JSON 내용을 확인했습니다. WebKit의 한글 파일명은 기존 문서 다운로드 검사처럼 NFC로 비교하고, 상세 JSON의 업무는 필터 설정 문자열이 아닌 `tasks`로 검증했습니다.
- 실제 호출 경로와 공통 다운로드의 다른 사용처를 자체 검토해 추가 차단 결함은 발견하지 못했습니다. 운영 파일·DB는 변경하지 않았으며 로그·브라우저 결과는 `/private/tmp/graeboard-export-week-filename.WW7R7r/`에 남겼습니다.

## 2026-11-15 — 업무 활용용 JSON 배열 내보내기

- 사용자 요청: 전체 반출 JSON이 약 9.4MB이며 업무별 속성·값 배열을 기대했으나 서식·설정·본문·이미지까지 포함돼 AI 활용이 어려웠습니다. 주차 칸의 짧은 입력 내용은 필요 없다고 확인했습니다.
- JSON 파일 형식에 **업무 데이터**를 먼저 제공하고 기존 v7은 **상세 자료 보관**으로 구분했습니다. 현재 보기·선택 기간 수행 업무·전체 모두 같은 업무 객체 배열을 사용합니다. 활성 속성 이름을 키로 쓰고 담당자·선택값은 이름으로 변환하며, 주차 칸·서식·문서·메모·이미지·내부 설정은 제외합니다. 단일/다중 값과 숫자 0·빈 값의 구분을 유지합니다.
- SQLite·PostgreSQL이 같은 순수 변환기를 사용합니다. 기존 권한·보관 제외·사본 revision 검사를 유지하고, 업무 데이터는 보관용 본문·이미지 읽기 전에 반환합니다. 사본도 문서 본문을 불러오지 않는 기존 셀·설정/revision 경로를 사용합니다. DB 스키마·영속 형식·동기화·기존 상세 보관 JSON은 바꾸지 않았습니다.
- 최종 검증(구현 `52b6128`, 기준 main `4a80a26`): Node 22.23.1·`TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 826/826 통과(실패·취소·skip 0). Node 24.18.0 프런트·Edge 빌드 성공, 구조 오류 0·import 경계 위반 0. 실제 SQLite·PostgreSQL HTTP와 순수 변환 검사 3/3, `export-work-period` 브라우저 검사 3/3이 Chromium·Firefox·WebKit에서 통과했습니다. 세 범위의 원본·사본 다운로드, 표시 속성·요청 순서·빈 배열·권한·사본 revision·기존 상세 JSON 보존을 확인했습니다.
- UI부터 서비스·저장소의 실제 내보내기 경로를 재검토해 추가 차단 결함은 발견하지 못했습니다. 합성 업무 10개와 본문을 넣은 자료에서 업무 데이터는 2,530바이트, 상세 보관은 SQLite 221,365바이트·PostgreSQL 222,344바이트였습니다. 운영의 9.4MB 파일을 측정한 결과는 아닙니다. 운영 자료는 변경하지 않았으며 로그·화면은 `/private/tmp/graeboard-json-task-data.zTWSMn/`에 남겼습니다.

## 2026-11-15 — 선택 기간 수행 업무 내보내기

- 연간 업무 내보내기에 **선택 기간 수행 업무**를 추가했습니다. 선택한 주차에 유효한 업무 표시가 한 칸 이상 있는 업무를 한 번씩 포함하며, 사용자 결정에 따라 행 필터·숨김을 무시합니다. 일반 배경·속성 열·기간 밖 표시는 제외하고 공통 서식에서 상속된 표시는 포함합니다. 옵션에 표시 월별 주차 범위와 업무 수를 함께 표시합니다.
- 원본·사본 모두 기존 `/export`의 현재 보기 경로로 대상 ID와 표시 열을 전달합니다. 사본에도 툴바와 같은 현재 팀의 업무 색 설정을 사용하며 저장 형식은 바꾸지 않습니다. 건수는 이미 불러온 업무에서 첫 해당 주차를 찾으면 멈추고 창 내에서 메모이제이션합니다. 추가 조회·문서 읽기 없이 계산합니다.
- 검증 항목: 원본·사본의 실제 CSV 내려받기에서 필터·숨긴 행 포함, 다중 주차 중복 제거, 일반 배경·기간 밖 제외, 상속 표시 포함, 기존 현재 보기·전체 동작, 빈 기간이 전체 업무로 대체되지 않는지를 검사합니다. 개발 중 사본 설정을 사용하면 업무 색 목록이 없어 0건으로 보이는 오류를 이 검사에서 발견해 현재 팀 설정으로 고쳤습니다.

- 최종 검증(`4feb51c`, 최신 main `ed03a61` 통합): Node 22.23.1·`TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 823/823 통과(실패·취소·skip 0). Node 24.18.0 프런트·Edge 빌드 성공, 구조 오류 0·import 경계 위반 0. `export-work-period`·`insights-period`·`rolling-period` 브라우저 60/60가 Chromium·Firefox·WebKit에서 통과했습니다(`E2E_PORT=4423`).
- 실제 진입점부터 원본·사본 데이터, 유효 서식, SQLite·PostgreSQL 내보내기 경로와 기존 저장 중 잠금을 재검토했고 추가 차단 결함은 발견하지 못했습니다. 합성 업무 10,000개·9주(10회) 건수 계산은 첫 실행 7.8ms·중앙값 3.7ms였으며 운영 성능 보장 수치는 아닙니다. 로그·화면: `/private/tmp/graeboard-export-work-period.mkLK6i/`.

## 2026-11-15 — PR #167 최신 main 통합 재검증

- PR #167의 `466c97f`에 최신 main `9eb47a4`를 통합했습니다. 개발 안내·변경 이력의 문서 충돌은 양쪽 내용을 보존했고, 재연결·복구·로그 읽기의 실제 호출 경로와 최신 충돌 보관함 변경과의 결합을 다시 검토했습니다. 추가 차단 결함은 발견하지 못했습니다.
- Node 22.23.1·`TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 822/822 통과(실패·취소·skip 0), Node 24.18.0 프런트·Edge 빌드 성공, 구조 오류 0·import 경계 위반 0. `sheet-clone-editing`·`data-sync`·`sync-log` 브라우저 105/105가 Chromium·Firefox·WebKit에서 통과했습니다(`E2E_PORT=4417`).
- 로그: `/private/tmp/graeboard-pr167-review.bgvzHb/`. 운영 DB·운영 복구 실행·외부 운영 사이트는 이번 검사에서 변경하지 않았습니다.

## 2026-11-15 — 문서 브라우저 꼬리 메모 제목으로 닫기

- 원본·사본의 꼬리 메모 제목을 다시 누르면 기존 `leave` 저장 경로를 거친 뒤 그 목록과 상세 선택을 함께 닫습니다. 개별 메모 선택과 화살표의 목록 펼침·접기는 기존 동작을 유지합니다.
- 저장 실패 시 입력과 열린 상태를 보존합니다. 휴대폰에서 목록으로 돌아온 뒤에는 제목으로 다시 상세를 열며, 화면을 넓혀 상세가 다시 보이면 제목으로 닫습니다. 닫기 여부는 실제 상세 표시 상태로 판단합니다.
- 회귀 확인: 수정 전 Chromium에서 원본·사본 제목을 다시 눌러도 `aria-expanded=true`로 남아 닫기 검사가 실패했습니다. 저장 직후 닫기·재열기와 실제 저장 본문, 저장 실패 후 입력 보존·기존 재시도 버튼, 모바일 목록 복귀와 화면 너비 변경을 브라우저 테스트로 검사합니다.

- 검증: `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 814/814(실패·건너뜀 0), `npm run build`, `npm run build:edge`, `check:structure` 0 errors, `check:architecture` 0 violations 통과. 문서 브라우저 Chromium·Firefox·WebKit 75/75 통과.

- 병합 전 재확인: 최신 main과 PR #168을 합쳐 변경 이력 문서의 양쪽 기록을 보존했습니다. main `5716a3b` 대비 기능 변경은 기존 메모 제목 토글과 회귀 검사뿐입니다. 프런트엔드·Edge 빌드, 구조·import 검사, 문서 브라우저 75건(Chromium·Firefox·WebKit, 실패 0)을 다시 통과했습니다. 전체 Node/PG 814건은 최초 기능 커밋의 검증 기록이며 이번 문서 충돌 정리에서는 재실행하지 않았습니다.

## 2026-11-15 — 월간 캘린더의 월 경계선 두께 축소

- 개인·팀 월간 보기에서 이전·다음 달을 구분하는 계단 모양 경계선을 2px에서 1px로 줄였습니다. `calendar.css`의 `is-month-top`·`is-month-left`와 두 클래스가 겹치는 지점에 같은 두께를 적용했습니다.
- 기존 월간 보기에서 브라우저의 계산된 스타일과 화면을 확인했습니다. 가로선·세로선 모두 1px이며 기존 강조색과 경계 위치를 유지합니다.
- 검증: `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 814건(실패·skip 0), `npm run build`·`npm run build:edge`, 구조·import 경계 검사를 통과했습니다. `calendar-month-scroll.spec.ts` 21건이 Chromium·Firefox·WebKit에서 통과했습니다.

- 병합 전 재확인: 최신 main `99bf6f6`을 합쳐 변경 이력 문서의 양쪽 기록을 보존했습니다. 기능 차이는 경계선 CSS 4곳뿐입니다. 프런트엔드·Edge 빌드, 구조·import 검사와 월간 스크롤 브라우저 21건(3개 엔진)을 다시 통과했습니다. 전체 Node/PG 814건은 최초 기능 커밋의 검증 기록이며 이번 문서 충돌 정리에서는 재실행하지 않았습니다.

## 2026-11-15 — 행·열·전체 선택의 일반 배경색이 업무 표시를 덮음

- 증상(사용자 보고, `f204bb1`): PR #171로 행 전체·열 전체·시트 전체 선택에서 업무 표시 칩을 막은 뒤, 선택 범위에 업무 표시가 하나라도 있으면 **배경색** 버튼도 함께 비활성화됐습니다. 사용자는 개발 환경 원본의 1/30·3/13 열에 업무 색상이 보이지 않는데도 열 전체 선택에서 둘 다 비활성이라고 보고했습니다.
- 원인: Toolbar의 `workLocked`와 App의 `applyToolbarStyle`이 셀·셀 범위용 잠금(선택 범위에 업무 표시가 있으면 배경색 금지)을 전체 선택에도 그대로 적용했습니다. 잠금 판정은 화면에 그리지 않은 아래 행과 숨긴 행을 포함한 열 전체(`matchingTasks`×`columnOrder`)를 봅니다. 개발 DB를 읽기 전용으로 조회한 결과 3/13 열은 화면 아래 마지막 행 하나가 열 서식으로 상속한 업무 표시를 가지고 있어 잠겼습니다. 1/30 열은 현재 원본 데이터에 유효한 업무 표시가 없었고, 합성 데이터로 업무 표시 열에서 빈 열로 선택을 옮겨도 `f204bb1`에서 잘못된 잠금이 남지 않았습니다. 서식 이력에는 같은 날 1/30 열에 업무 표시가 잠시 있었던 시점이 있고 사본 하나에는 지금도 1/30 열에 표시가 있어, 보고 당시 화면의 원인은 확정하지 못했습니다.
- 변경(사용자 결정: 기존 업무 표시도 해제하고 선택 전체를 일반 배경색으로 변경): 전체 선택(추가 영역에 섞인 경우 포함)에서는 배경색 잠금을 풀고, 같은 색의 칩은 눌린 상태로만 보입니다. 업무 칩은 계속 비활성입니다. 일반 배경색은 기존 `{backgroundColor, work:false}` 공통 서식 경로로 저장되어 선택 안의 업무 표시를 업무 색과 같은 HEX여도 해제합니다. 셀·셀 범위의 잠금과 같은 칩으로의 해제, 권한·저장 중 잠금, 전체 선택의 전환 알림 없음은 그대로입니다. DB 스키마·저장 형식·서식 해석은 바꾸지 않았습니다.
- 회귀 검사: `insights.spec.ts`에 원본·사본 검사를 추가했습니다. 업무 60개 중 숨긴 행과 화면 아래 행에 표시를 두고, 업무 표시 열에서 빈 1/30 열로의 전환, 화면 아래 행에만 상속 표시가 있는 3/13 열, 열·행+셀 추가 영역·시트 전체 선택의 일반 배경색 적용을 확인합니다. 저장된 결과로 표시 색·`work:false`·선택 밖 보존·실행취소/재실행·새로고침과 인사이트 작업 주 합을 확인합니다. 기존 전체 선택 검사 2건에도 표시가 든 선택의 배경색 활성 확인을 더했고, 상속 표시 검사의 열 선택 기대값을 활성으로 바꿨습니다. `f204bb1` 임시 사본에 새 검사만 적용하면 5건 모두 전체 선택에서 배경색이 비활성(“배경색: 업무 표시 칩을 다시 눌러 해제한 뒤 칠하세요”)이라 실패합니다. 같은 임시 사본에서 첫 단정만 빼고 돌리면 업무 표시 열에서 빈 1/30 열로 옮긴 뒤 배경색은 활성이고, 화면 아래 행에만 상속 표시가 있는 3/13 열에서 배경색이 비활성이 되어 멈춥니다.
- 검증: Node 24.18.0·`E2E_PORT=4407`에서 Chromium·Firefox·WebKit의 `insights.spec.ts` 전체와 `common-formatting.spec.ts` 126건 통과(실패·skip 0). Node 22.23.1·`TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 818/818 통과(실패·취소·skip 0, 약 13분), 프런트·Edge 빌드 성공, 구조 오류 0·아키텍처 위반 0. 개발 DB는 읽기 전용으로만 조회했고 운영 DB·외부 운영 사이트에는 실행하지 않았습니다.

## 2026-11-15 — 해결 내역의 외부 작성자 표시

- 증상(PR #171 리뷰 지적, `c863b48`): 사내 서버의 **해결 내역** 탭과 해결된 충돌 상세에서 현재 기록을 쓴 외부 수정의 작성자·시각이 비어 있었습니다. 충돌로 보관된 수정의 작성자는 충돌 기록에 함께 저장돼 있어 영향이 없었습니다.
- 원인: 외부 작성자를 Git 사본에서 찾는 `readOperationAuthors`에 미해결 충돌의 명령 ID만 넘겼습니다. `status=resolved` 목록과 해결된 충돌 상세에서는 대상이 빈 배열이었습니다.
- 수정: 조회 대상을 이번 응답에 포함된 충돌 전체(목록 최대 20건 또는 상세 1건)의 명령으로 바꿨습니다. 사내 `sync_outbox`에 있는 명령을 빼는 조건과, 공유 대기 해결처럼 미해결 충돌에만 필요한 처리는 그대로입니다. 다른 쪽·다른 탭의 충돌은 조회하지 않으며 DB 스키마·저장 형식은 바꾸지 않았습니다.
- 회귀 검사: `sync-integration.test.mjs`의 충돌 해결 시나리오(실제 Git을 쓰는 두 사내 서버)에서 해결 전 외부 작성자·시각을 확인하고, 해결 후 해결 내역 목록과 상세의 출처가 같은지 비교합니다. `sync-conflict-pages.test.mjs`는 사내 서버가 작성자를 찾는 명령이 미해결·해결 내역·전체 탭과 상세 모두에서 그 응답의 충돌 명령과 정확히 같은지, 외부 서버는 이 조회를 하지 않는지 확인합니다. `c863b48` 코드에서는 두 검사가 실패했고(해결 내역 조회 대상 `[]`, 작성자·시각 `null`) 수정 후 통과합니다. 통합 검사의 해결 후 조회는 같은 프로세스가 해결 전에 읽은 작성자 캐시를 쓸 수 있으므로, 해결 내역에서 조회를 요청하는지는 쪽 검사가 확인합니다.
- 검증: 관련 Node 검사(`sync-conflict-pages`·`sync-integration`·`sync-resolve`·`conflict-origin`) 37건 통과. Node 22.23.1·`TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 818/818 통과(실패·취소·skip 0, 약 12분 58초), `npm run build`·`npm run build:edge` 성공, 구조 오류 0·아키텍처 위반 0. 화면 변경이 없어 브라우저 검사는 `c863b48`의 105건 결과를 재사용했습니다. 운영 DB·외부 운영 사이트에는 실행하지 않았습니다.

## 2026-11-15 — 충돌 해결 내역·제한 조회와 업무 색상 선택 범위

- 충돌을 모두 해결한 뒤에도 설정 → 팀 → 외부 동기화에서 보관함을 열 수 있습니다. **해결 필요 / 해결 내역** 탭을 나누고 완료 항목은 충돌 당시 비교와 원본 JSON만 읽을 수 있게 했습니다. 목록의 원래 수정 시각은 **발생**으로 구분하며 완료된 해결 방법·시각·최종 결과를 추정하지 않습니다. 저장 안내는 접속 환경의 반대편을 **외부 사이트 / 내부 사이트**로 표시합니다.
- 목록을 전부 가져오던 경로를 내부 SQLite·외부 PostgreSQL 모두 서버 필터와 20건 단위 커서 조회로 바꿨습니다. 기존 키와 `resolution` 컬럼으로 먼저 ID를 고르고, 해당 쪽의 JSON만 DB에서 요약합니다. SQLite는 같은 JSONB에서 필요한 필드를 꺼내 큰 본문을 반복 문자열 해석하지 않습니다. UI는 **더 보기**를 눌러 추가로 조회하고 펼친 항목만 상세 비교·원본 JSON을 읽습니다. 늦은 이전 탭 응답은 현재 목록에 반영하지 않습니다. DB 스키마·영속 형식·기존 기록은 변경하지 않았습니다.
- 원본·사본의 행 전체·열 전체·시트 전체 선택 및 이를 포함한 다중 영역에서 업무 표시 칩을 비활성화했습니다. 같은 선택을 일반 배경색으로 칠한 뒤 업무 표시로 바꾸는 전환 알림도 만들지 않습니다. 셀·셀 범위의 업무 표시, 일반 배경색, 과거 행·열 표시의 셀 단위 해제·실행취소는 유지합니다.
- 회귀 근거: `c908a92` 임시 사본에 새 검사만 적용하면 충돌 목록 한 요청에서 큰 본문 76건을 JS로 해석해 실패하고, 원본·사본의 행 전체 선택에서도 업무 칩이 활성화되어 브라우저 검사 2건이 실패합니다. 수정 후 목록 검사는 실제 SQLite·PostgreSQL에 76건을 넣어 탭별 20건 제한, 누락·중복 없는 이어 읽기, 본문 없는 응답, 목록의 JS 본문 해석 0건, 미조회 쪽·다른 탭의 본문 미접근, 상세 조회와 잘못된 커서를 확인합니다. 충돌 해결 관련 Node 검사 32건이 통과했습니다.
- 브라우저: Node 24.18.0·`E2E_PORT=4405`에서 Chromium·Firefox·WebKit의 `data-sync` 66건, 업무 표시 관련 `insights` 21건, `common-formatting` 18건이 통과했습니다. 좁은 화면, 키보드 탭 이동, 공유 완료 후 설정에서 재진입, 읽기 전용 상세, 요청 단위 이어 읽기와 늦은 응답, 원본·사본의 실제 선택·저장·해제를 확인했습니다.
- 최종 전체 검증: Node 22.17.1·`TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 818/818 통과(실패·취소·skip 0, 약 13분 37초), 프런트·Edge 빌드 성공, 구조 오류 0·아키텍처 위반 0. 범위가 확대되기 전 중단한 전체 실행은 결과에 포함하지 않았습니다. 최종 로그는 `/tmp/graeboard-conflict-history-node-final.log`입니다.
- 로컬 검증 로그는 `/tmp/graeboard-conflict-history-{before,related,browser}.log`, `/tmp/graeboard-work-color-{before,browser}.log`, `/tmp/graeboard-common-format-browser.log`입니다. 외부 운영 사이트·운영 DB에는 실행하지 않았습니다.

## 2026-11-15 — 원본 공통 서식의 거짓 충돌과 덮어쓰기 실패

- 증상(개발 내부 환경): 한 사용자가 사내에서 원본 서식을 이어서 바꾼 두 건이 `Concurrent field change` 충돌로 보관됐습니다. 첫 충돌을 나중에 수정으로 덮어쓴 뒤 둘째를 덮어쓰면 `UNIQUE constraint failed: format_rules.team_id, format_rules.selector`로 500이 났습니다.
- 원인 1: 외부는 새 규칙을 공유본 목록 끝에 붙이고, 사내 SQLite는 규칙 ID 순으로 읽습니다. 사내 캡처가 ID 순 목록을 base로 보냈고, reducer는 `rules`를 순서까지 비교하므로 내용이 같은 공유값과 다르다고 판정했습니다. 두 충돌의 base와 공유값은 같은 버전이고 규칙 내용도 같았으며 순서만 달랐습니다.
- 원인 2: `writeFormatting`이 새 규칙을 먼저 넣고 빠진 규칙을 나중에 지웠습니다. 같은 범위(`selector`)를 다른 ID 규칙이 이어받으면 이전 규칙이 남은 채로 UNIQUE에 걸렸습니다. 두 거짓 충돌의 추가 규칙은 범위·서식 값이 같고 ID·`orders`만 달랐습니다. 같은 범위·다른 ID 규칙을 받는 사내 수신 반영도 같은 이유로 실패합니다(수정 전 main에 새 통합 검사를 돌려 확인).
- 수정: 캡처가 서식 base를 공유값(같은 서식의 미전송 명령이 있으면 그 desired)의 순서로 맞추고, 규칙 내용이 그대로인 서식 쓰기는 명령을 만들지 않습니다. desired는 이전처럼 ID 순입니다. `writeFormatting`은 빠진 규칙을 먼저 지웁니다. reducer·명령 형식·DB 스키마·저장 형식은 바꾸지 않았으므로 과거 이력의 재생 결과는 같고, 이미 보관된 충돌은 그대로 남아 덮어쓰기로 해결할 수 있습니다.
- 회귀 검사: `worker-format-conflicts.test.mjs`(실제 SQLite 앱·PostgreSQL 외부·bare Git), `sync-resolve.test.mjs`의 서식 덮어쓰기·롤백, `sync-protocol.test.mjs`의 프로토콜 3~5 순서 비교 고정. 수정 전 main `1b3e807`에서는 앞의 둘이 실패했습니다(첫 사내 연속 편집이 `conflict`, 덮어쓰기가 500 UNIQUE). 캡처만 고친 상태에서는 통합 검사가 같은 범위 규칙의 수신 반영에서 UNIQUE로 실패했습니다. 셋째는 수정 전후 모두 통과합니다.
- 검증(커밋 `71efd30`): `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 817개 통과·실패 0, `npm run check:structure` 오류 0, `npm run check:architecture` 위반 0, `npm run build`·`npm run build:edge` 성공. 브라우저는 Node 24로 `tests/browser/sheet/common-formatting.spec.ts`·`tests/browser/sync/data-sync.spec.ts`를 Chromium·Firefox·WebKit에서 실행해 78개 통과했습니다. 개발 DB의 실제 충돌은 읽기 전용으로만 확인했고 해결 요청은 보내지 않았습니다.

## 2026-11-15 — 프로토콜 5 재연결·복구의 사본 서식 보존, 동기화 로그 걸러 보기의 읽기 한도

- 계기: release-2026-11-13-6(5085e9c) 이후 main(1b3e807) 코드리뷰에서 두 문제가 나왔습니다.
- 재연결·복구(P1): 프로토콜 5 팀에서 사본 서식을 두 번 바꾸고 동기화한 뒤 사내 연결을 해제하고 셀을 고친 다음 다시 연결하면, 사본 셀이든 일반 업무 셀이든 고친 내용이 모두 충돌 보관함으로 갔고 화면·DB는 원래 값으로 돌아갔습니다. 다시 연결은 로컬 자료(`allEntities`, 사본이 지금 쓰는 서식·규칙만 나옴)와 C+P를 비교해 로컬에 없는 레코드를 삭제로 보냈습니다. C는 사본이 살아 있는 동안 더 이상 쓰지 않는 서식·규칙도 보존하므로(capture와 외부 서버의 규칙) 지난 서식·규칙의 삭제가 명령에 섞였고, reducer가 살아 있는 사본의 서식·규칙 삭제를 `Missing sheetClone format`으로 거절해 명령 전체가 충돌이 됐습니다. `sync:recover`도 같은 비교를 했고(점검 결과 미캡처 변경 2건이 4건으로 셈), 다시 연결이 지키던 로컬 보관 정리·tombstone·사람 표시 예외도 없었습니다.
- 수정(P1): 두 경로가 `entities.mjs`의 `localAfterImage` 하나를 씁니다. 다시 연결의 기존 예외에 더해 살아 있는 사본의 서식·규칙은 로컬에 없어도 삭제로 보내지 않습니다. 사본을 지운 경우에는 그 사본의 서식·규칙을 지난 것까지 모두 지웁니다. reducer의 거절 규칙은 그대로입니다. DB 스키마·저장 형식 변경은 없습니다.
- 동기화 로그(P2): **실패와 상태 변화만**은 실패가 드문 날 그날 파일 전체를 요청 하나에서 동기식으로 읽고 줄마다 `JSON.parse`했습니다. 모든 Git 명령 수준의 합성 로그 288,000줄(30.21MiB)에서 한 요청이 약 120ms 동안 이벤트 루프를 잡아 다른 팀의 사내 요청도 기다렸습니다(운영 측정치 아님).
- 수정(P2): 파일을 `fs/promises`로 1MiB씩 읽고, 거르며 건너뛴 줄이 4MiB(`SYNC_LOG_SCAN`)에 닿으면 그 위치를 `next`로 돌려주고 멈춥니다. 걸러 본 쪽은 비어 있어도 `next`가 있을 수 있고, `SyncLogDialog`는 빈 쪽이면 같은 날짜의 `next`로 이어 읽습니다. **이전 기록 더 보기**도 보고 있는 쪽의 날짜로 읽습니다(자정이 지나도 위치가 그날 파일을 가리킴). 걸러 보기·날짜·더 보기·내려받기·권한과 화면 문구는 그대로입니다.
- 검사: 새 `tests/sync/integration/sync-row-records-reconnect.test.mjs` 2건이 실제 SQLite·PostgreSQL·Git·HTTP로 확인합니다. 재연결은 일반 업무 셀·사본 셀의 오프라인 편집이 각각 변경 1건으로만 가고 충돌 없이 반영되며, C의 서식·규칙이 그대로이고 내부·외부의 head·state hash가 같습니다. 양쪽이 같은 사본 셀을 고치면 그 행만 충돌하고, 오프라인 사본 삭제는 지난 서식·규칙까지 지우며 충돌을 더하지 않습니다. 복구는 점검의 미캡처 변경이 2건이고 실행 뒤 P에 셀·사본 행 편집 2건만 남습니다. 로그는 `sync-log.test.mjs`(한도·이어 읽기·누락/중복 없음·한도보다 긴 줄·파일 증가), `sync-integration.test.mjs`(HTTP 경로, 읽는 동안 다른 요청 응답), `browser/sync/sync-log.spec.ts`(빈 쪽 이어 읽기·날짜 유지)에 1건씩 더했습니다.
- 수정 전 코드(1b3e807)에 새 검사를 얹은 결과: 재연결은 `cell edit`에 `sheetCloneFormat delete`·`sheetCloneRule delete`가 섞여, 복구는 미캡처 4건(기대 2건)으로, 로그 읽기는 한 요청이 그날 전체를 읽어, 화면은 빈 쪽에서 "없습니다"와 더 보기를 함께 보여 각각 실패했습니다. 사본을 지운 뒤에도 서식을 남기는 변형도 검사가 잡습니다.
- 합성 측정(운영 측정치 아님): 288,000줄(30.21MiB)의 걸러 보기는 수정 전 한 요청 122.7ms·타이머 최대 간격 122.9ms, 수정 후 8회 요청(첫 요청 21.3ms)·전체 134.0ms·최대 간격 8.0ms입니다. 걸러 보지 않는 200건 조회는 1ms 미만으로 같습니다.
- 실행: `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 818건 통과(이전 main 814건과 새 4건), `npm run build`·`npm run build:edge` 통과, `check:structure` 0 errors·`check:architecture` 0 violations, 브라우저 `sheet-clone-editing`·`sync-log`·`data-sync` 99건이 Chromium·Firefox·WebKit에서 통과했습니다(Node 24.18.0 Playwright 실행기, 전용 포트).

## 2026-11-14 — 외부 서버 요청의 DB 왕복 줄이기 (2차)

- 측정(개발 외부 사이트): DB 왕복 한 번이 약 0.065초입니다(외부 서버는 서울, 개발 DB는 싱가포르). 로그인 확인만 하는 요청이 6회·0.47초, 기본 정보 약 21회·1.4~1.8초였습니다. 1차 수정(#164) 뒤 원본 화면 3행 서식 저장은 8.0초 → 2.9~4.4초였습니다.
- 수정: (1) 동기화 확인의 다음 실행 시각과 구성원 디렉터리의 마지막 확인 시각을 서버 메모리에 기억해, 때가 되기 전에는 DB를 읽지 않습니다(`refreshTeam`, `refreshDirectory`; 저장된 시각은 앞으로만 움직이므로 기억한 시각이 지나기 전에는 결과가 같음). (2) 저장 트랜잭션을 여는 왕복에 가드·용량·동기화 연결·미전송 목록 조회를 함께 보냅니다(`PostgresDatabase.transaction`의 `first`, 값은 `inlineParameters`가 null·불리언·숫자·`escapeLiteral` 문자열로만 써 넣음). (3) 쓰기 요청은 로그인 확인 트랜잭션에서 팀 구성원 목록을 함께 읽습니다(`authenticateSite`, `PostgresControlStore.remember`). (4) 기본 정보는 사용자 목록과 팀 목록을 한 트랜잭션으로 읽습니다(`usersAndTeams`).
- 리뷰에서 고친 것: 요청 ID가 문자열이 아니면 500이 되던 것(문자열로 바꿔 처리), 로그인 때 읽은 구성원 목록의 기준 시점(읽기 전의 control 쓰기 횟수를 함께 넘김), 변경 없는 저장도 미전송 목록 전체를 받던 것(256KB 미만일 때만 여는 왕복에 포함), 동기화 확인을 건너뛸 때 구성원 디렉터리 확인까지 건너뛰던 것. 팀 자료를 쓰지 않는 요청(실시간 연결·관리·로그인)은 구성원 목록을 미리 읽지 않습니다.
- 측정(로컬 PostgreSQL, 원본 화면 3행 서식 변경): 조회 52회(처음) → 39회(1차) → 30회(2차).
- 넣지 않은 것: 한 요청의 control 읽기를 트랜잭션 하나로 묶어 요청 끝까지 여는 방식(연결 3개 풀에서 요청마다 연결을 쥐고 다른 연결을 기다리게 됨), 캡처의 태그·사람 조회 묶기(동기화 핵심 코드, 2회).
- 테스트: 왕복 순서 비교 테스트는 여는 문장의 시각·요청 ID를 빼고 비교합니다. 동기화 확인 테스트는 기억한 시각을 지난 `now`를 넘깁니다.

## 2026-11-14 — 외부 서버 저장 요청의 DB 왕복 줄이기

- 계기: 개발 외부 사이트(DB가 싱가포르)에서 원본 화면의 서식 변경 저장이 8.0초 걸렸습니다(아무 일도 하지 않는 요청이 약 2초). 서버 CPU는 60ms였고 대부분 DB 왕복 시간이었습니다. 이번 사본 변경(#160·#163) 전후로 조회 수·CPU·응답 크기가 같아 기존 동작입니다.
- 원인: 저장 요청 하나가 트랜잭션 6~7개로 나뉘어 차례로 실행됐고(시작·끝 왕복만 14회), 같은 구성원 조회와 용량 조회를 두 번씩 했으며, 레코드 하나를 쓰는 데 쿼리 두 개를 썼습니다. 연결은 10초만 쉬어도 닫혀, 사용자가 쉬었다 누르면 접속부터 다시 했습니다. 스키마 확인은 요청마다가 아니라 연결마다 한 번이었습니다.
- 수정: (1) 연결 유지 60초·keepAlive(`edge/main.mjs`). (2) 저장 전 용량 확인을 저장 트랜잭션 안에서 하고 캡처가 그 값을 다시 씁니다(`data.mjs` `withData`, `capacity.mjs` `assertCapacityTotals`). (3) 레코드 저장은 revision과 내용을 한 문장으로 씁니다(`DataSession.put`). (4) 저장 끝의 변경 이력·화면 알림·요청 기록을 한 문장으로 씁니다(`insertTogether`). (5) 팀 구성원 목록은 요청당 한 번 읽고 control 쓰기 뒤에는 다시 읽습니다(`PostgresControlStore.members`). (6) 로그인 확인 트랜잭션에서 팀 행도 읽습니다(`authenticateSite`). (7) 쓰기 요청은 구성원 조회를 동기화 확인과 동시에 시작합니다(`entry.mjs` `pullFirst`).
- 리뷰 뒤 추가: 외부 사이트는 모든 요청에서 로그인 확인을 두 번 했습니다(요청 시작, 구성원 정보 갱신 확인 뒤). 두 번째는 그 사이 이 서버에서 control 쓰기가 있었을 때만 합니다(`entry.mjs`). 구성원 목록 기억은 control 쓰기가 끝날 때도 무효가 됩니다.
- 측정(로컬 PostgreSQL, 원본 화면 3행 서식 변경): 조회 52회 → 39회(로컬 시험 환경은 트랜잭션마다 새로 접속해 스키마 확인이 5~7회 더 잡힘).
- 화면: "앞선 변경을 저장 중입니다" 안내는 저장이 끝나면 사라집니다(`App.tsx`).

## 2026-11-14 — 사본 서식을 규칙 단위 레코드로 (프로토콜 5 형식 수정)

- 계기: 개발 환경을 프로토콜 5로 전환한 뒤, 외부 사이트에서 여러 셀의 서식을 바꾸면 저장이 오래 걸렸습니다.
- 원인: 서식 레코드 하나가 규칙 묶음 전체였습니다(개발 사본 약 120KB). 행 범위의 서식을 바꾸면 고른 행의 규칙 묶음에 규칙 하나가 늘 뿐인데, 120KB 레코드가 새로 만들어져 저장·전송됐고 이전 레코드는 지워지지 않았습니다. 외부 서버는 고른 행마다 묶음을 다시 해시했습니다. 측정(440행 합성 사본, 로컬): 200행 서식 변경 CPU가 프로토콜 3 452ms, 프로토콜 5 577ms. 서식 변경 6번에 화면용 저장량 7.3MB → 29.7MB, 그 뒤 사본 삭제가 전송 한도 32MiB 초과로 거절.
- 수정: 서식 레코드는 규칙 ID 목록을 갖고 규칙은 `sheetCloneRule` 레코드로 따로 둡니다(`protocol.mjs`, `versions.mjs`의 `splitSheetCloneRows`·`sheetCloneFormattings`, `reducer.mjs`, `operations.mjs`, 외부 `data.mjs`·`sync-partial.mjs`·`recovery.mjs`). 살아 있는 사본 아래의 서식·규칙 레코드 삭제는 증분 검증에서 거절합니다. 공용 서식 연산은 같은 서식 객체를 쓰고 같은 범위에 드는 행에 새 서식 객체 하나를 함께 줍니다(`sheet-clone-editing.js`).
- 측정(같은 사본, 수정 뒤): 전환 직후 저장량 7.3MB → 0.66MB(반복되던 규칙이 한 번만 저장됨). 20행 서식 변경 CPU 171ms → 60ms, 200행 577ms → 217ms. 서식 변경 6번 뒤 저장량 1.1MB. 사본 삭제 성공(CPU 337ms, 명령 2.55MB).
- 리뷰에서 고친 것: 사내 서버가 C에 남아 있던 서식·규칙 레코드를 다시 쓰게 되면(서식 실행취소) 새 레코드로 보내 `Entity already exists` 충돌이 됐고 실행취소가 되돌려졌습니다. 전환으로 만든 레코드가 모두 해당합니다. ID가 내용의 해시이므로 C에 살아 있으면 보내지 않습니다(`capture.mjs`). 서식 레코드만 건드리는 명령도 그 규칙을 읽도록 했습니다(`sync-partial.mjs`).
- 형식: 프로토콜 번호는 5 그대로입니다. 이전 형태의 5로 전환한 것은 개발 환경뿐이며, 전환 전 백업으로 되돌려 다시 전환합니다. 운영은 전환한 적이 없습니다.
- 검증: `sync-row-records.test.mjs`(서식 → 규칙 ID 목록 + 규칙 레코드, 3 → 5 왕복), `worker-row-records.test.mjs`(전체 행 서식 변경 명령이 규칙 묶음이 아니라 ID 목록과 새 규칙만 실음).

## 2026-11-14 — 사본을 행 단위 레코드로 동기화·저장 (프로토콜 5)

- 계기: 2026-11-13 하루에 사본 구조 때문에 운영 동기화가 세 번 멈췄습니다(26.6MB 이벤트 수신 정지, 외부 미전송 63건 게시 정지, 충돌 보관함 546). 프로토콜 3은 셀 하나를 고쳐도 사본 전체를 수정 전·후로 싣습니다.
- 승인: 2026-11-13 동기화 형식 구현, 2026-11-14 외부 서버의 사본 저장 방식 변경 구현. 운영 전환 실행은 별도 승인 대상이며 실행하지 않았습니다.
- 결정: 프로토콜 4를 재정의하지 않고 5를 추가했습니다(구 4와 신 4가 섞이면 무결성 오류). 서식은 값별 레코드, 행은 셀을 포함한 레코드, 서식 배정은 부모가 갖습니다. 행 순서는 각 행의 `position`입니다. 상세는 [설계 문서](tasks/sheet-clone-row-records.md)와 [동기화 규약](SYNC_PROTOCOL.md#프로토콜-5-사본-행-단위-레코드)에 있습니다.
- 구현(공통): `protocol.mjs`(`ROW_PROTOCOL`, 레코드·필드·검증), `versions.mjs`(`splitSheetCloneRows`, `composedRows`, `composeSheetClone`, `siteEntities`, `upgradeState(state, target)`), `reducer.mjs`(셀 키별·서식 배정 행별 병합, 서식 참조 검사), `service.mjs`(전환 기본 대상 5, 4·5 전환 수신).
- 구현(외부 서버): 프로토콜 5에서도 부분 경로를 씁니다(`sync-store.mjs`, `sync-partial.mjs`). 화면용 저장소에 사본을 세 레코드로 두고 `DataSession`이 읽을 때 조합, 저장할 때 바뀐 레코드만 씁니다(`data.mjs`). 수신한 변경은 바뀐 레코드만 반영하고 사본 `revision`을 올립니다(`materialize.mjs`). 사본 목록·문서 링크 제목·이력 용량 조회문과 복구 대조(`recovery.mjs`)를 두 형태에 맞췄습니다.
- 구현(논리 이관): 사내 SQLite에서 내보내는 화면용 행은 팀의 프로토콜 형태를 따르고(`siteEntities`), SQLite로 들여올 때는 행 레코드를 사본 하나로 조합합니다(`composedSiteEntities`, `logical-transfer.mjs`).
- 함께 고친 것: 외부의 사본 수정이 문서 없는 행에 표시용 빈 문서("문서 1")를 저장해, 사본의 첫 수정 때 모든 행에 문서가 생기고 모든 행이 다시 쓰였습니다. 표시용 항목은 저장하지 않습니다(`postgres-sheet-clones.mjs`).
- 측정(운영 사본, 행 454개): 프로토콜 3 1.90MB 한 레코드 → 프로토콜 5 레코드 456개·2.84MB, 행 하나 최대 7.6KB. 프로토콜 4로는 26,994개·55.84MB입니다.
- 검증: `tests/sync/protocol/sync-row-records.test.mjs`(분해·검증, 3 → 5 왕복, 셀별 병합·서식 배정·끊긴 서식 참조), `tests/sync/integration/worker-row-records.test.mjs`(실제 PostgreSQL 외부 서버와 사내 서버: 전환 뒤 사이트 행이 세 레코드로 바뀜, 외부 셀 수정이 그 행과 사본 revision만 씀, 명령이 그 행만 실음, 사내 수정 수신이 부분 경로로 12개 미만 레코드를 읽음, 양쪽 동시 수정 병합, 행 삭제와 이력 복구, 사본 안 행 추가, 전환 뒤 사본 만들기, 사본 삭제). 전환 테스트는 4와 5를 모두 실행하고, 프로토콜 4까지만 읽는 reader가 5 전환에서 멈추는지 확인합니다.
- 사본 수정 요청(같은 날 추가): 사용자 지적("범위에서 빼지 말고 한 번에")에 따라 수정 요청의 읽기·응답과 행 순서를 함께 고쳤습니다. (1) 부모의 `order`를 없애고 행 순서를 각 행의 `position`으로 정합니다. 화면이 쓰던 순서가 `position`이었고, `order`는 양쪽 동시 행 추가에서 충돌했습니다. (2) 행을 사이에 넣거나 옮기면 그 행만 앞뒤 사이의 순번을 받습니다. 이전에는 뒤 행 전부(이동은 모든 행)가 다시 쓰였습니다. (3) 전체 행 서식은 자기 스타일에 그 속성이 있는 셀만 바꿉니다. (4) 외부의 수정 요청은 요청이 이름을 든 행만 읽고, 수정 전 확인은 행의 사이트 revision으로 합니다. (5) 화면은 `?changes=1`로 바뀐 행만 받아 합칩니다(두 서버 공통, 없으면 이전 응답). (6) 사본 행 문서 저장·일괄 조회·변경 감지 폴링·이름 변경이 사본을 읽지 않습니다. 상세는 [설계 문서](tasks/sheet-clone-row-records.md#사본-수정-요청-3단계)에 있습니다.
- 측정(같은 날 추가, 로컬 PostgreSQL 17, 행 454개·4.2MB 합성 사본, 외부 서버 코드의 프로세스 CPU 3회 중앙값): 셀 하나 수정 291ms → 16ms, 응답 4.33MB → 23KB. 행 사이에 넣기 257ms → 11ms, 응답 1.4KB. 미전송 명령 8.49MB(한 건) → 건당 1.2~1.9KB. 사본 열기는 68ms → 52ms로 비슷합니다. 앞 값은 프로토콜 3·사본 전체 응답, 뒤 값은 프로토콜 5·`changes=1`이며 둘 다 이 브랜치 코드입니다.
- 리뷰(같은 날, 독립 리뷰 세 영역)에서 고친 것: (1) 사내 서버가 어떤 행도 쓰지 않게 된 서식 레코드를 지웠습니다. 외부 서버는 지우지 않으므로 한쪽이 지운 서식을 다른 쪽이 행에 배정하면 명령 전체가 충돌했습니다. 사본이 살아 있는 동안 지우지 않습니다(`capture.mjs`). (2) 서식 레코드만 지우는 명령이 증분 검증을 통과해, 살아 있는 사본이 없는 서식을 가리키는 상태가 될 수 있었습니다(`reducer.mjs` `validateIncrement`). (3) 저장 중에 다른 행의 문서를 저장하면 그 행의 문서 표시가 다음 저장에서 되돌아갔습니다. 응답을 지금 가진 사본에 합칩니다(`useSheetCloneDraft.ts`). (4) 방어: 일부 행만 읽은 사본을 전체로 다시 읽은 뒤 행 단위로 저장하면 거절, 행 형태가 아닌 사본은 전체 읽기로 처리, 순번이 숫자가 아닌 이웃 행은 전체 순번 다시 매기기, 문서 링크 제목 조회가 jsonb로 읽을 수 없는 행에서 실패하지 않게 함.
- 측정(사본 삭제, 같은 합성 사본·프로토콜 5): CPU 327ms, 명령 8.89MB. 삭제 명령은 모든 레코드의 삭제 전 내용을 싣습니다(모든 엔티티 공통 형식). 지금 구조의 셀 수정 한 번(288ms·8.49MB)과 같은 크기이며 줄이지 않았습니다.
- 남는 한계: 사본을 여는 조회는 모든 행을 읽습니다(다른 사람의 수정으로 화면을 갱신할 때 포함). 사본 삭제·이력 행 복구·가져오기·내보내기도 사본 전체를 읽습니다. 팀의 사본 행이 많아지면 사본 하나의 행을 찾는 조회가 팀의 모든 사본 행 키를 훑습니다(키 접두어 비교, 내용은 읽지 않음).
- 미실행: 운영 `sync-v1` 사본으로 하는 전환 리허설, 운영 전환.

## 2026-11-14 — 외부 충돌 목록이 충돌 내용을 필드마다 다시 읽던 문제

- 사용자 보고(2026-11-14, 개발 외부 사이트 `graeboarddev.pages.dev`, 배포 커밋 `b25473e`): 충돌 보관함을 열면 "동기화 조회 실패 … HTTP 500 · EDGE_FUNCTION_ERROR"가 표시됩니다.
- 확인한 것: 개발 팀의 충돌은 9건이고 그중 8건이 사본 이름 충돌(각 2.49MB, 합계 19.9MB)입니다. 목록 조회문(`CONFLICT_SUMMARIES`, `worker/control/admin.mjs`)은 하위 질의에서 `payload::jsonb AS p`로 한 번 변환하도록 썼지만, PostgreSQL이 하위 질의를 풀어 `p`를 쓰는 곳마다 변환을 넣었습니다. 충돌 하나의 본문을 필드 수만큼 다시 읽고 파싱합니다. 개발 충돌 9건을 로컬 PostgreSQL 17에 넣어 재면 1,060ms였습니다.
- 수정: 하위 질의에 `OFFSET 0`을 붙여 변환을 충돌마다 한 번만 하게 했습니다. 같은 자료에서 130ms입니다(8.2배). 결과는 같습니다.
- 확인하지 못한 것: 개발 외부 서버의 함수 로그를 볼 수 없어 500의 직접 원인(문장 시간 제한 15초 초과 여부)은 확인하지 못했습니다. 개발 DB는 소형 인스턴스라 로컬보다 느립니다. 배포 뒤 같은 화면으로 확인합니다.
- 검증: 충돌 목록을 쓰는 Node 테스트 46건(`worker-sync-integration`·`worker-api`·`sync-resolve`·`sync-integration`·`sync-protocol-v2`, 실제 PostgreSQL 포함) 통과, `npm run build:edge`.

## 2026-11-13 — 사내 서버 동기화 로그

- 사용자 보고(2026-11-13, 운영 사내 서버): 사본 복사 직후 설정 → 외부 동기화에 "동기화 오류: Git operation failed (128)"이 표시됐고 기다리면 사라졌습니다. 화면과 서버 어디에도 어떤 Git 명령이 왜 실패했는지 남지 않아, 코드를 추적해 추정할 수밖에 없었습니다. 사내 서버가 남기던 것은 팀당 마지막 오류 문구 한 줄(`last_error`)뿐이었고, 다음 주기가 성공하면 그것도 지워졌습니다. `GitCliTransport`는 Git의 오류 출력을 버리고 종료 코드만 남겼습니다.
- 그 128의 원인(코드 추적과 재현): 주기 마지막의 상대 상태 확인(`SyncService.status`)이 외부 서버가 알린 `appliedCanonicalHead`로 `git merge-base --is-ancestor`를 실행합니다. 사내가 `sync-v1`을 받은 뒤 외부가 새 커밋을 올리고 상태를 갱신하면 그 커밋이 사내 clone에 없어 `fatal: Not a valid commit name`(128)로 끝납니다. 받기·올리기는 이미 끝난 뒤라 자료에는 영향이 없고 다음 주기에 회복됩니다. 큰 커밋 업로드를 프록시가 거절하는 경우(413·502·연결 끊김)는 `git push`가 종료 코드 1이라 해당하지 않았습니다. 이 동작 자체는 바꾸지 않았습니다(사용자 결정: 기다리면 회복되므로 수정보다 추적 수단이 먼저).
- 결정(사용자 인터뷰): DB를 바꾸지 않고 날짜별 파일로 기록합니다. 사내 서버만 대상입니다(외부는 Supabase 로그). 팀별 기록 수준 세 가지를 시스템 관리자가 화면에서 바꾸고 수동으로 되돌립니다. 기본은 주기 요약 + 실패 상세, 보관 14일, 하루 크기 한도 없음. 외부 동기화 화면의 실행 버튼 줄에 **동기화 로그** 버튼을 두고 팝업으로 봅니다. 팀장은 자기 팀을 보고 내려받을 수 있습니다. 알려진 오류는 원인·조치를 함께 보여 줍니다. 오류 문구에는 실패한 Git 단계를 붙입니다.
- 구현: `server/sync/node/sync-log.mjs`(쓰기·읽기·정리·수준), `git-cli.mjs`(명령 보고와 단계 표기), `node.mjs`(주기·상태·서버 시작/종료·작업 스레드 종료), `node-routes.mjs`(작업 기록, 조회·내려받기·수준 변경 경로), `background-worker.mjs`(작업 스레드의 Git 명령과 이미지 건너뜀), `src/sync/SyncLogDialog.tsx`·`sync-log-guidance.ts`·`sync-log-types.ts`·`sync-log.css`. 저장 위치와 형식은 [운영 안내](OPERATIONS.md#사내-서버-동기화-로그)에 있습니다. DB·저장 형식·동기화 프로토콜 변경은 없습니다.
- 기존 동작에 대한 영향: 저장되는 오류 문구가 `Git operation failed (128)`에서 `Git operation failed (128, merge-base)` 형태로 바뀝니다(오류의 `code`는 그대로). 그 밖의 Git 실행 결과·동기화 판단·오류 기록은 같습니다. 로그 쓰기는 모두 try/catch 안에서 하고, 주기 기록은 실행 약속의 별도 분기에서 하므로 실행 결과를 바꾸지 않습니다. 주기 기록은 head가 바뀐 경우에만 읽기 전용 `git rev-list --count` 한 번을 더 실행합니다.
- 리뷰 반영(같은 날): Git 출력의 URL 계정·비밀번호와 토큰 문자열을 기록 전에 가립니다(`redactGitOutput`, 프록시를 `http://user:pass@host`로 설정한 경우 Git이 오류 문구에 URL 전체를 출력함). 조회는 파일을 끝에서부터 1MiB씩 읽고 위치를 바이트 오프셋으로 주고받으며, 내려받기는 스트리밍합니다. 서버 종료로 중단된 주기와 작업 스레드 종료는 실패로 남기지 않습니다. 다른 실행이 lease를 잡아 아무것도 하지 않은 주기는 회복으로 표시하지 않습니다. 로그가 직접 실행하는 `rev-list`는 기록하지 않습니다(`silent`). 삭제한 팀의 폴더는 늦게 도착한 기록으로 다시 생기지 않습니다. 화면에서 실패한 주기의 원인은 오류 문구가 가리키는 단계·코드와 일치하는 Git 실패에만 연결하고, 안내 패턴은 실제 Git 출력에 맞춰 고쳤습니다(게시 거절은 `Updates were rejected`, 프록시 407은 `HTTP code 407`, 디스크·잠금·손상은 네트워크 패턴보다 먼저, `Not a valid commit name` 안내는 `merge-base`에만).
- 계획과 다른 점: 주기 요약의 "받은·올린 커밋 수"는 받음·올림 여부와 head 사이의 커밋 수 하나로 기록합니다. 받은 것과 올린 것을 나누어 세려면 주기 안의 판단에 손을 대야 해서 하지 않았습니다.
- 검증: `tests/sync/transport/sync-log.test.mjs` 6건(쓰기·페이지·걸러 보기, 수준과 스레드 간 반영, 14일 정리·경로 검증·삭제한 팀·예외 없음, 1MiB를 넘는 파일과 줄의 페이지 읽기, 계정·토큰 가림, Git 명령 보고와 단계 표기). `tests/sync/integration/sync-integration.test.mjs`에 보고된 128을 재현하는 검사를 더해, 실패한 주기의 문구와 코드, `merge-base`의 `Not a valid commit name` 원문, 다음 주기의 회복 표시, 수준별 기록, 작업 기록, 내려받기, 팀장·팀원·외부인의 권한, 거절된 요청이 기록되지 않는 것을 확인합니다. `tests/browser/sync/sync-log.spec.ts` 3건은 팝업의 요약·상세·원인 안내·더 보기·걸러 보기·수준 변경·내려받기, 팀장의 수준 변경 불가와 390px 폭, 외부 서버에서 버튼이 없는 것을 확인합니다. 전체 실행: `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 795건 통과, `npm run build`·`npm run build:edge`·`npm run check:structure`(0 errors) 통과, `tests/browser/sync` 43건이 Chromium·Firefox·WebKit에서 통과했습니다. Firefox는 이 맥의 시스템 프록시가 로컬 접속을 가로채므로 `network.proxy.type: 0`을 준 로컬 설정으로 실행했습니다. 운영 사내 서버에서는 실행하지 않았습니다.

## 2026-11-13 — 큰 사본 충돌이 여러 개면 충돌 보관함이 응답 없음으로 멈추던 문제

- 사용자 보고(2026-11-13, 사내 운영 서버 `release-2026-11-13` 적용 후): 충돌 보관함은 열렸지만, 사본 충돌 15개("(외부) 황지선 → (사내) 최수연")를 표시하는 동안 Chrome "응답 없는 페이지(대기/페이지 나가기)"가 반복되어 해결할 수 없었습니다.
- 원인: 접힌 충돌에도 `SyncConflictDiff`가 마운트되어 줄 비교(`diffSides`)를 계산했습니다. 또 목록 줄의 `conflictEditors`와 `ChangeDiff`의 `changedFields`가 렌더링마다 사본 전체를 정렬 JSON 문자열로 만들어 비교했습니다. 사본은 업무마다 팀 공통 서식 규칙 전체를 가지므로, 업무 438건·열 규칙 8개면 한쪽이 약 112만 줄입니다. 같은 규모의 사본 충돌 1건을 Node에서 측정하면 `conflictEditors` 318ms, `splitContested` 289ms, 기본 탭 `diffSides` 856ms였습니다.
- 수정: `SyncConflictBox`는 펼친 충돌에만 `SyncConflictDiff`를 마운트하고, 종류·수정한 사람 요약은 불러온 목록마다 한 번 계산합니다. `changedFields`는 문자열 없이 값을 직접 비교하며(정렬 JSON과 같은 의미, undefined는 null), 비교한 객체 쌍을 기억합니다. `diffSides`는 한쪽이 `DIFF_LINE_LIMIT`(20만 줄)를 넘으면 바뀐 최상위 필드만 비교하고(`partial`), 그것도 넘으면 줄 비교를 생략합니다(`omitted`). 화면에는 해당 안내를 표시합니다. 16만 줄 문서 비교 등 기존 동작과 해결 요청·서버·저장 형식은 바꾸지 않았습니다. 같은 측정에서 `conflictEditors` 14ms, `splitContested` 23ms, `diffSides` 117ms(펼칠 때만)입니다.
- 검증(Windows 11·Node.js 22.14.0·설치된 Chrome): 새 브라우저 테스트는 업무 438건 사본 충돌 15개를 서버와 같이 `pack`한 응답으로 열고, 전체 선택 덮어쓰기와 한 항목 펼치기를 확인합니다. 이전 화면 코드에서는 접힌 항목에 비교가 15개 생겨 실패했습니다. 대기 시간을 늘려 재면 메인 스레드가 한 번에 15,254ms 막혔고 흐름 전체가 3.2분 걸렸습니다. 새 코드에서는 50ms를 넘는 작업이 없었습니다. `data-sync.spec.ts` 20건 중 19건이 통과했고, 실패 1건 "실제 Git 초기 게시…"는 앞선 기록과 같이 수정 전 소스에서도 실패하는 환경 문제입니다. `conflict-diff.test.mjs`·`conflict-origin.test.mjs` 15건이 통과했습니다. Node 테스트 전체는 755건(통과 592·실패 121·skip 42)이며, 직전 릴리스 코드(`450e154`)와 실패 목록이 같고 새 단위 테스트 2건만 더 통과했습니다. `check:structure`(오류 0)·`check:architecture`(위반 0)·`build`·`build:edge`·변경 코드 Prettier·`git diff --check`를 통과했습니다.
- 미실행: `TEST_PG_BIN` 전체 테스트와 Firefox·WebKit 브라우저 검사(앞선 기록과 같은 환경 제약). 사본 충돌의 **직접 고치기**는 여전히 사본 전체 JSON을 편집하므로 범위 밖입니다. 운영 서버 반영과 실제 화면 확인은 수행하지 않았습니다.

## 2026-11-13 — 외부 실행 환경의 단계별 시간에 맞춘 추가 CPU 절감

- 경과: 아래 항목(#153)을 release `fefeef4`로 배포한 뒤에도 `CPU Time exceeded`가 났습니다(08:49:22Z). 사용자 승인으로 운영 Supabase에 `SYNC_PHASE_LOG=1`을 넣어(09:06:24Z) 단계별 시간을 받았습니다.
- 운영 측정(09:10~09:11Z 실행, 25.4MiB 이벤트): `readChain` 3,429ms(커밋 4개, 대부분 네트워크 대기), `readSlice` 9,581ms(내려받기·파싱·기준본 716개, 대부분 대기), `reduce` 877ms(동기 구간이라 CPU와 같음). 그 뒤 단계의 기록 없이 종료됐습니다. 같은 `reduce`가 로컬에서는 155ms라 5.6배입니다.
- 해석: 외부는 실행마다 새 isolate로 뜨므로 JS가 최적화되기 전 상태로 돕니다. 로컬에서 최적화를 끄면(`node --max-lazy --no-opt --no-sparkplug --no-maglev`) 같은 `reduce`가 365~373ms로, 운영과의 차이가 약 2.4배(기계 속도)로 줄어듭니다. 이 조건에서는 엔진 내장 작업(`JSON.parse`·`JSON.stringify`)보다 JS로 객체를 훑는 작업(정렬 확인, 표현 가능 검사, 사전 풀기)이 훨씬 비쌉니다. 이후 측정은 이 조건을 씁니다.
- 수정(`server/sync/core/protocol.mjs`·`reducer.mjs`, 출력과 판정은 그대로):
  - 다음 명령의 `base`는 먼저 `JSON.stringify` 결과를 앞 명령 결과의 canonical 문자열과 비교합니다. 같으면 그 내용이므로 정렬 확인 없이 같은 객체로 바꿔 끼웁니다.
  - `desired`는 `data`의 문자열을 따로 만들어 실행 동안 기억하고 payload 문자열은 그것으로 조립합니다. 이 payload가 레코드가 된 뒤의 다이제스트·크기·저장용 직렬화가 그 문자열을 다시 씁니다(`holdsKnownText`).
  - 이미 문자열을 만든 payload는 `validateEntityPayload`의 표현 가능 검사(`assertCanonical`)를 건너뜁니다. 문자열 생성이 같은 값을 거절하기 때문입니다.
  - reducer는 현재 값과 기준이 같은 객체이면 결과와의 비교를 한 번만 합니다.
- 측정(최적화를 끈 로컬 Node, 30.6MB 이벤트, 외부에 미전송 사본 편집 1건): 수신 한 번의 CPU 1,065ms → 952ms, `reduce` 373ms → 246ms, `stateSum` 29ms → 17ms. #153 이전 원래 코드의 `reduce`는 같은 조건에서 더 큽니다(최적화를 켠 조건 기준 494ms → 155ms).
- 검증: `sync-sheet-clone-format.test.mjs`의 연속 편집 검사에 "실행 안에서 조립한 레코드 문자열이 실행 밖의 문자열과 같다"를 더했습니다. 프로토콜·동기화 통합 검사 116건(PostgreSQL 포함)이 통과했습니다.
- 확인하지 못한 것: 운영에서 2초 안에 들어오는지는 배포 뒤 단계 기록으로 확인합니다. `SYNC_PHASE_LOG`는 확인 후 지웁니다.

## 2026-11-13 — 같은 사본을 여러 번 고친 이벤트의 처리 CPU 절감

- 경과: 아래 항목의 내려받기 수정(#151)을 release `ff9de83`으로 배포한 뒤 외부 서버의 실패가 `Memory limit exceeded`에서 `CPU Time exceeded`로 바뀌었습니다(08:19:11Z, `cpu_time_used` 2,063ms, 힙 192MB, 외부 버퍼 3MB). 내려받기는 통과하고, 사본 편집 7개가 든 26.6MB 이벤트의 처리가 Edge의 CPU 상한 2초를 넘습니다. 외부가 받지 못한 이벤트 35개 중 큰 것은 3개(25.4MB·18.1MB·10.9MB)입니다.
- 왜 비싼가: 프로토콜 3의 사본 편집 명령은 사본 전체를 기준(`base`)과 결과(`desired`)로 싣습니다. 연달아 고친 명령에서는 앞 명령의 결과와 다음 명령의 기준이 같은 내용인데, 수신은 이를 따로 파싱한 별개의 객체로 보고 매번 검증(사전 풀기 포함)·풀기·깊은 비교를 다시 했습니다. 외부에 미전송 명령이 있으면 그 명령들을 이미지 판정·사이트 반영 때마다 다시 적용하면서 같은 일을 또 합니다.
- 측정(로컬 Node, `sheetCloneSyncFixture` 480행, 사내 7번 편집 → 30.6MB 이벤트, 게시는 묶음 제한 전 소스 `098c213`로 만들고 수신만 비교): 외부에 미전송 사본 편집 2건이 있을 때 수신 한 번의 CPU가 1,803ms → 1,048ms, reduce 단계 494ms → 155ms, 이미지 판정 229ms → 118ms, 사이트 반영 231ms → 154ms입니다. 미전송이 없을 때 reduce 단계는 322ms → 156ms입니다.
- 수정(`server/sync/core/protocol.mjs`, 출력과 판정은 그대로):
  - `validateOperation`은 한 동기화 실행 안에서 레코드별 마지막 `desired`와 그 canonical 문자열을 기억합니다. 다음 명령의 `base`가 같은 문자열이면 그 객체로 바꿔 끼웁니다. 명령의 canonical 문자열은 이미 만든 payload 문자열로 조립하므로(`canonicalWith`) 바이트 단위로 같습니다.
  - 같은 실행에서 같은 레코드로 이미 검증한 payload 객체는 다시 검증하지 않습니다.
  - 사본 사전 풀기는 data 객체당 한 번만 합니다(`normalizedPayload`, 읽기 전용 결과 공유). 그래서 바꿔 끼운 기준과 현재 값은 같은 객체가 되어 비교가 즉시 끝납니다.
  - `equal()`은 문자열·null·불리언·안전한 정수 범위의 유한한 수가 서로 같으면 직렬화 없이 답합니다. 그 밖의 경우(서로 다른 값, 형이 다른 값, 표현할 수 없는 값)는 이전과 같은 경로입니다.
- 범위: 동결된 미전송 명령(실행 캐시가 파싱한 것)은 바꿔 끼우지 않습니다. 실행 범위 밖(`withSyncOperationCache` 없이 부른 `validateOperation`)은 이전 경로 그대로입니다. 저장 형식·프로토콜·DB 변경은 없습니다.
- 검증: `sync-sheet-clone-format.test.mjs`에 연속 편집 5건과 오래된 기준의 충돌 1건을 실행 범위 안팎에서 적용해 상태 해시·영수증·충돌 수·명령 문자열이 같고, 기준 객체가 공유되며, 잘못된 사본이 같은 문구로 거절되는 검사를 더했습니다. `sync-canonical-native.test.mjs`에 `equal()`을 정렬 정의의 문자열 비교와 6,000쌍 대조하는 검사를 더했습니다.
- 확인하지 못한 것: Edge의 CPU 2초 안에 26.6MB 이벤트가 실제로 들어오는지는 배포 뒤에만 알 수 있습니다. Edge는 로컬 Node보다 느리고(이전 측정 약 3.5배), 실패 시점의 총 필요량을 모릅니다.
- 남는 구조적 한계: 프로토콜 3에서는 사본 셀 하나를 고쳐도 사본 전체가 두 번 실립니다. 사본이 커지면(운영의 가장 큰 사본 기준본은 9MB) 명령 하나만으로도 같은 한도에 걸릴 수 있습니다. 근본 해결은 프로토콜 4 전환(사본을 행·셀로 나눠 보냄)입니다.

## 2026-11-13 — 외부 서버가 큰 이벤트를 내려받다 메모리 한도로 멈춘 실제 원인

- 경과: 아래 항목의 수정(#147)을 release `730a260`으로 배포했지만 외부 서버는 `bd239085`에 머물렀고, 배포 뒤인 07:56:02Z에도 `Memory limit exceeded`가 났습니다.
- 확인한 사실: 그 로그의 원본에 `memory_used.heap` 29MB, `memory_used.external` 242MB, `cpu_time_used` 549ms가 있었습니다. 힙이 작으므로 26.6MB 이벤트를 파싱하기도 전, 내려받는 단계에서 죽은 것입니다. 외부 DB의 미전송은 63건·5.5MB, 충돌 51건·5.6MB, 기준본 20MB로 그만한 크기가 아니었습니다.
- 원인: `GitHubApiTransport.request`의 raw 응답 읽기가 도착한 조각을 배열에 모아 두었다가 끝에 합쳤습니다. GitHub는 이 응답을 gzip으로 보내고(`content-length` 없음), 런타임은 이를 약 4KiB 조각으로 넘기는데 조각마다 64KiB 버퍼의 일부입니다. 조각을 붙잡고 있으면 버퍼 전체가 남습니다. 운영 이벤트(blob `9aacaa84`, 25.4MiB)를 Deno 2.9.6에서 같은 방식으로 받으니 조각 6,604개, 조각 버퍼 합계 412.8MB, 외부 메모리 최대 438.7MB였습니다. Edge의 상한은 256MB입니다. 4MB 이벤트는 같은 비율로 약 65MB라 지금까지 드러나지 않았습니다.
- 수정: 조각이 도착하는 대로 하나의 버퍼에 복사하고 조각은 놓습니다. 버퍼는 필요할 때 두 배로 늘리며 상한(`maxBlobBytes`) 검사는 그대로입니다. 같은 실험에서 외부 메모리 최대 88.2MB였습니다. 반환값은 파일 크기와 정확히 같은 자체 버퍼입니다.
- #147의 위치: 진단이 틀렸습니다. 로컬 재현은 Node에서 로컬 Git 에뮬레이터로 받아서 이 내려받기 경로를 지나지 않았고, 그래서 그다음으로 큰 `canonical()` 할당을 원인으로 봤습니다. #147의 변경(직렬화 경량화, 게시 묶음 1MiB)은 받은 뒤의 메모리와 재발 방지에 여전히 유효하지만, 운영이 멈춘 원인은 이 항목입니다.
- 검증: `tests/sync/transport/sync-github-faults.test.mjs`에 64KiB 버퍼의 1,000바이트 조각 300개로 오는 응답을 더했습니다(내용 일치, 자체 버퍼, 상한 검사, `content-length`가 없거나 틀린 경우, 빈 응답). 전송·외부 통합 검사 23건과 `npm run build:edge`가 통과했습니다.
- 확인하지 못한 것: 실제 Edge에서의 통과 여부는 배포 뒤 상태 브랜치와 함수 로그로 확인합니다.

## 2026-11-13 — 사본을 여러 번 고친 큰 이벤트에서 외부 서버가 메모리 한도로 멈춘 문제

- 사용자 보고(2026-11-13, 운영): 사내·외부 동기화가 모두 멈췄습니다.
- 확인한 사실: 운영 외부 서버(`2a09e7a4`)의 상태 브랜치가 02:57:52Z(11:57 KST)에 `bd239085`에서 멈췄고, 사내 서버는 그 뒤에도 커밋 20개를 올렸습니다(`cffeedb6`까지). 외부가 받지 못한 첫 커밋 `6457d647`의 이벤트 파일이 26.6MB(26,612,865바이트)였고 다음 두 커밋도 11.4MB·19.0MB였습니다. 그 이벤트는 사본 "2026-11-13의 사본" 하나를 30초 동안 7번 고친 명령 7개였고, 프로토콜 3에서는 명령마다 사본 전체(2.17MB)를 고치기 전 값과 고친 값으로 싣기 때문에 명령 하나가 4.3MB였습니다. Supabase 함수 로그에는 `Memory limit exceeded`가 약 7분 간격(남은 lease가 풀리는 시간)으로 반복됐습니다.
- 이전 수정과의 관계: 2026-10-30의 공유 사전 payload(사본 한 벌 38MB → 약 2MB)와 PR #23의 CPU 절감은 유효했습니다. PR #23에서 넣은 "같은 사본의 연속 수정을 미전송 명령 하나로 교체"는 외부 서버(`worker/storage/data.mjs` `replaceableOperation`)에만 있고 사내 서버에는 없습니다. 또 외부는 게시 묶음을 1MiB로 제한했지만(`HOSTED_SYNC_MAX_RUN_BYTES`) 사내는 32MiB까지 묶었습니다. 받는 쪽의 메모리 사용은 지금까지 다루지 않았습니다.
- 재현과 측정(로컬, `sheetCloneSyncFixture` 480행, 사내에서 사본 7번 편집 → 30.6MB 이벤트 1개, 외부 PostgreSQL 수신): 수신 중 할당의 대부분이 `canonical()`이었습니다. 명령·레코드를 다시 직렬화하면서 조각 문자열을 이어 붙여, 할당 총량이 약 2.4GB, 최대 힙이 기준 131MB에서 833MB까지 올랐습니다.
- 수정 1(받는 쪽 메모리): `canonical()`이 키가 이미 정렬된 값은 엔진의 `JSON.stringify`로 씁니다(위 개발 안내 참고). 출력은 이전과 바이트 단위로 같습니다. 수신은 이벤트 원본 바이트를 파싱 뒤 바로 놓습니다. 같은 측정에서 할당 총량 약 0.6GB, 최대 힙 373MB→(바이트 해제 후) 247MB, 수집 직후 살아 있는 양은 힙 약 70MB·외부 버퍼 0으로 줄었습니다(이전 힙 약 66MB + 버퍼 약 61~73MB, 그리고 수집 전 쓰레기 수백 MB).
- 수정 2(재발 방지): 한 이벤트에 묶는 명령을 1MiB까지로 제한했습니다(`SYNC_EVENT_BATCH_BYTES`, 두 서버 공통 `SyncService`). 더 큰 명령은 혼자 나가고 작은 명령은 이전처럼 함께 나갑니다. 사내에서 사본을 7번 고치면 26MB 이벤트 하나가 아니라 4MB 이벤트 7개가 됩니다. 저장 형식·프로토콜·DB 변경은 없습니다.
- 하지 않은 것: 사내 서버의 연속 사본 수정 합치기(외부와의 동등화), 프로토콜 4 전환(사본을 행·셀로 나눠 보냄)은 넣지 않았습니다. 프로토콜 3에서는 사본 셀 하나를 고쳐도 여전히 사본 전체가 명령에 실립니다.
- 검증: `tests/sync/protocol/sync-canonical-native.test.mjs` 4건(무작위 값 4,000개와 파싱한 값·레코드 감싼 값을 정렬 정의와 대조, 정수형 키 순서, 표현할 수 없는 값의 거절, 동기화 실행 캐시). 운영 이벤트 `6457d647` 원본으로 이벤트 전체와 명령 7개의 직렬화·다이제스트가 이전 정의와 같음을 확인했습니다. `tests/sync/integration/sync-integration.test.mjs`에 묶음 크기 검사를 더했습니다(작은 명령 3개는 이벤트 1개, 0.5MB 명령 4개는 2개씩 이벤트 2개, 상대 사이트 수신 후 상태 해시 일치).
- 전체 실행(#145 포함): `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 795건 통과(#145가 사내망 PC에서 실행하지 못한 PostgreSQL 검사 포함), `npm run build`·`npm run build:edge`·`npm run check:structure`(0 errors) 통과. 브라우저 검사는 화면 변경이 없어 실행하지 않았습니다.
- 확인하지 못한 것: Supabase Edge(메모리 256MB)에서 26.6MB 이벤트 수신이 실제로 통과하는지는 배포 뒤에만 알 수 있습니다. 로컬 측정은 Node이고 Edge의 기본 사용량을 모릅니다.

## 2026-11-13 — 사본 충돌이 있으면 충돌 보관함이 열리지 않던 문제

- 사용자 보고(2026-11-13, 사내 운영 서버 `release` `f595b96`): 충돌 보관함이 "동기화 조회 실패: 서버가 예상한 데이터 형식으로 응답하지 않았습니다. (HTTP 200 · INVALID_RESPONSE)"로 열리지 않았습니다. 같은 API를 브라우저에서 직접 열어 보니 응답은 정상 JSON이었습니다. 최상위 `$styles`는 37개이고 `$formats`는 없는데, 본문에 `{"$s":130}`까지의 서식 참조와 `{"$f":0}` 271개가 있었습니다. 모두 `sheetClone` 충돌의 `base`·`current` 안에 있었습니다.
- 원인: 사본 동기화 payload의 `data`는 자기 공유 사전(`$data`·`$formats`·`$styles`)을 가진 형태로 저장됩니다. 두 서버의 충돌 목록(`server/sync/node/node-routes.mjs`, `worker/control/admin.mjs`)은 이를 그대로 담은 뒤 응답 전체를 다시 `pack`했습니다. 브라우저의 `unpack`은 사본 안의 참조를 응답 사전 기준으로 찾다가 범위를 벗어나 "서식 참조를 확인하세요"를 던졌고, `src/platform/api.ts`는 이를 INVALID_RESPONSE로 표시했습니다. 참조가 우연히 범위 안이면 오류 없이 다른 서식으로 풀렸습니다. 관련 코드는 `main`과 `release`가 같습니다.
- 수정: `shared/sheet-clones/sheet-clone-sync-data.js`에 `plainConflictPayloads`를 추가했습니다. 기존 `normalizeEntityPayload`로 `base`·`desired`(변경별)와 `current`(레코드별 `payload`)의 사본 `data`를 평문으로 풀고, 두 서버의 충돌 목록이 함께 사용합니다. 저장된 충돌·동기화 형식·DB는 바꾸지 않았습니다. 직접 고치기는 이 평문 `desired`를 보내며, 기존 payload 검증이 평문과 공유 사전 형태를 모두 받습니다.
- 검증(Windows 11·Node.js 22.14.0): 새 테스트 `sync-resolve.test.mjs` "the conflict box lists a copy's records…"는 수정 전 코드에서 실패(사본 `data`가 `$styles` 형태로 내려옴)하고 수정 후 통과했습니다. 기존 사본을 두 곳에서 이름 변경한 충돌을 실제 Node API로 조회하고, 직접 고치기로 해결하는 경로까지 확인합니다. 같은 파일 14건이 모두 통과했습니다. `sync-sheet-clone-format.test.mjs`의 새 단위 테스트는 공통 서식 규칙(`$formats`)을 가진 사본으로 운영과 같은 예외를 재현하고, `plainConflictPayloads` 후에는 응답 전체 `pack`→`unpack`이 원래 내용과 같음을 확인합니다.
- 같은 PC에서 Node 테스트 목록 전체를 수정 전(`origin/main` `098c213`)과 수정 후로 각각 실행했습니다. 수정 전 751건(통과 588·실패 121·skip 42), 수정 후 753건(통과 590·실패 121·skip 42)이며, 실패 목록은 두 실행이 같고 차이는 새 테스트 2건의 통과뿐입니다. 실패·skip은 고정 `/tmp` 경로, `TEST_PG_BIN` 미지정, Windows 경로·줄바꿈에 따른 환경 원인입니다. `npm run check:structure`(오류 0)·`check:architecture`(위반 0)·`build`·`build:edge`·변경 코드 Prettier·`git diff --check`를 통과했습니다. 브라우저는 설치된 Chrome(Playwright `channel: "chrome"`)으로 `tests/browser/sync/data-sync.spec.ts`를 실행해 충돌 보관함 6건을 포함한 18건이 통과했습니다. 실패한 "실제 Git 초기 게시…" 1건은 수정 전 소스에서도 같은 단언으로 실패했습니다.
- 미실행: 외부 경로 회귀로 `worker-sync-integration.test.mjs`에 두 사이트가 같은 사본 이름을 바꾼 충돌을 양쪽 목록에서 평문으로 받는 검사를 추가했습니다. 이 PC는 해당 테스트의 PostgreSQL 조건(`initdb` 경로·Unix 소켓)을 만족하지 않아 skip되었으므로, `TEST_PG_BIN`을 지정한 전체 `npm test`와 Firefox·WebKit 브라우저 검사는 별도 환경에서 확인해야 합니다. 운영 서버 반영과 실제 화면 확인은 수행하지 않았습니다.

## 2026-11-12 — 팀 주간에서 내 주간 일정을 맨 위에 표시

- 사용자 요청(2026-11-12): 팀 주간 캘린더에서는 내 일정이 항상 맨 위에 나오고, 나머지는 기존 순서대로 나와도 된다는 요청이었습니다.
- 변경: 팀원 목록(`GET /calendar/teams/:teamId`)은 서버가 준 순서(활성 팀원은 이름 순서)를 그대로 씁니다. `Calendar.tsx`의 `teamWeekMembers`가 팀 주간 구역을 그릴 때만 로그인 사용자를 맨 앞으로 옮기고 나머지는 서버가 준 순서를 유지합니다. 소속되지 않은 팀을 보는 시스템 관리자처럼 사용자가 목록에 없으면 순서를 바꾸지 않습니다. 개인 월간의 아바타 순서, 조회 범위(`queries`), 서버 정렬은 바꾸지 않아 사내·외부 동작이 같습니다. 구역 `key`·주 이동·**이번 주**·시크릿 토글은 팀원 ID로 연결되어 순서와 무관하고, 탭 이동은 화면 순서를 따릅니다. DB·저장 형식 변경은 없습니다.
- 검증: `monthly-calendar.spec.ts`에 검사를 추가했습니다. 이름이 앞서는 팀원(가람·나연·서연)과 뒤의 팀원(하늘)을 둔 팀에서 팀 주간 순서가 지윤(나)·가람·나연·서연·하늘이고 개인 월간 아바타는 기존 순서인지, "나" 표시가 첫 구역에만 있는지, 탭 이동의 첫 초점이 내 구역인지, 소속되지 않은 팀에서는 순서를 바꾸지 않는지 확인합니다(수정 전 코드에서 실패). 구역별 주 이동은 기존 "팀원 제목과 아바타 아래에서 주차를 독립적으로 이동…" 검사가 확인합니다. 기존 요일 설정 검사의 팀 주간 순서 기대(서연·지윤)를 지윤·서연으로 고쳤습니다. `npx prettier --check src/calendar/Calendar.tsx tests/browser/calendar/monthly-calendar.spec.ts`·`npm run check:structure`(0 errors)·`npm run check:architecture`(0 violations)·`npm run build`·`npm run build:edge` 통과. `E2E_PORT=4355 npx playwright test tests/browser/calendar/monthly-calendar.spec.ts tests/browser/calendar/secret-calendar.spec.ts`: `--project=chromium` 82건 통과, `--project=firefox --project=webkit` 162건 통과·2건 건너뜀(터치 포인터 검사). 팀 주간을 여는 다른 검사(`calendar-*.spec.ts` 5개·`mobile.spec.ts`) Chromium 62건과 `workspace-improvements.spec.ts`의 캘린더 검사 4건도 통과했습니다(1차 리뷰 전 코드 기준, 이후 이름 변경만 있음).

## 2026-11-12 — 문서 브라우저 원본·사본마다 꼬리 메모 항목

- 사용자 요청(2026-11-12): 문서 브라우저 원본 목록 맨 아래에 꼬리 메모 항목이 항상 있고, 사본을 함께 고르면 사본마다 자기 꼬리 메모가 붙게 해 달라는 요청이었습니다.
- 변경: 현재 범위에 보이는 원본·사본 영역마다 작업 묶음과 **다음 작업 더 보기** 뒤에 **꼬리 메모** 항목을 둡니다. 메모가 없어도 표시하고, 꼬리 메모는 작업이 아니므로 작업 이름 검색·묶음 보기·문서 집계와 관계없이 남깁니다(“항상”의 의미). 항목은 작업 항목처럼 펼침 화살표·메모 아이콘·메모 수를 보이고, 펼치면 메모 제목과 본문 미리보기를 표시합니다. **꼬리 메모**를 누르면 오른쪽 상세에 그 원본·사본의 메모를 탭으로 열고, 목록의 메모를 누르면 그 탭을 엽니다. 목록 강조는 선택한 탭을 따릅니다. 편집은 메모 API와 같은 `canContribute`(팀장·팀원·시스템 관리자)로 자동 저장하고, 열람자는 읽기 전용입니다. 메모가 없으면 편집자에게 **메모 추가**, 열람자에게 안내만 보입니다. 작업 문서와 같은 `leave` 경로로 다른 작업·메모·화면으로 이동하기 전에 저장합니다.
- 구현: `AnnualMemoDocumentPanel`을 추가해 원본/사본 메모의 경로(`annualMemoPath`)·초안 키(`annualMemoDraftKey`)·링크 대상을 연간 업무의 `AnnualMemoPanel`(카드), 문서 브라우저(탭), 메모 링크 페이지(`DocumentLinkPanel`)가 함께 씁니다. `DocumentPanel`의 `memoTabs`는 업무 문서 탭 화면을 쓰되 메모가 있으면 바로 열고, 빈 목록에는 업무 문서와 같은 빈 화면 블록을 메모 문구로 표시합니다. 미리보기는 기존 메모 목록 API의 `?preview=1`로 받습니다. 공통 `DocumentBusinessService.list`가 메모 범위에서만 본문을 읽어 작업 문서와 같은 `documentPreview`로 바꾸므로 사내·외부 서버가 같은 응답을 주고 본문은 보내지 않습니다. 메모 목록은 작업 페이지와 별도의 effect와 요청 취소로 최대 3개씩 읽습니다. 메모 저장·목록 변경 뒤에는 해당 원본·사본의 메모 목록만 다시 읽고, 진행 중인 작업 목록·**다음 작업 더 보기** 요청은 취소하지 않습니다. 검색어·묶음·범위 변경과 **다음 작업 더 보기**는 받은 메모 목록을 유지하고, 처음 받는 동안 "목록 불러오는 중…"을 표시합니다. 작업 항목과 메모 항목은 같은 `EntryHeader`·`DocumentRow`와 CSS 규칙을 쓰며, 머리글 버튼 스타일은 공통 `document-browser-entry-*` 클래스로 옮겼습니다. 메모 항목은 작업 클래스 없이 `.document-browser-memos`로 감싸고, 검사가 작업 수를 세는 `document-browser-task-toggle`은 작업 펼침 버튼에만 남겼습니다. 작업 페이지와 메모 목록의 동시 요청 제한은 `runBounded` 하나로 공유합니다. DB·저장 형식 변경은 없습니다.
- 리뷰 1차 반영: **다음 작업 더 보기**가 원본·사본 목록 상태를 통째로 바꿔 메모 항목이 비던 문제, 메모 자동 저장이 작업 목록 요청을 취소·재요청하던 문제, 메모 요청 동시 수 제한, 머리글·문서 줄·CSS·빈 화면·경로/초안 키 중복, 로딩 표시, 문서 표현을 고쳤습니다. 2차에서는 메모 항목 묶음 클래스 분리, 메모 항목 이름의 마우스 오버 설명(원본·사본 이름 포함), 문서 줄 타입·속성 이름(`BrowserDocument`·`doc`), 메모 목록 **다시 시도** 중 오류 대신 로딩 표시, 동시 요청 제한 공통화, 페이지 추가 시 불필요한 상태 복사 제거를 반영했습니다. CodeRabbit 지적으로 메모 패널이 목록을 받기 전에 같은 원본·사본의 다른 메모를 고르면 선택이 사라지던 문제를 고쳤습니다. 이때 고른 메모를 기억해 두었다가 패널이 처음 메모를 열면(`onDocumentSelected`) 기존 `selectDocument`로 그 탭을 엽니다. `DocumentPanel`의 최신 `initialDocumentId`를 읽게 하는 방법은 목록 알림(SSE) 응답이 먼저 오면 첫 메모 선택이 되돌아와 요청을 덮어써서(반복 실행 5회 중 4회 실패) 쓰지 않았습니다. 작업 페이지와 메모 목록의 3개 제한은 메모 저장이 작업 요청을 취소하지 않도록 따로 두며(합쳐 최대 6개, 메모는 본문 없는 목록 조회) 개발 안내에 명시했습니다. 메모 수 표시가 작업과 같은 `.document-browser-document-count`를 쓰게 되어, 기존 검사 한 곳(사본 작업의 문서 수 확인)의 위치 지정만 해당 작업으로 좁혔습니다(기대값은 그대로).
- 검증: 문서 브라우저 검사에 6건을 추가했습니다. ① 원본 범위에서 항목이 목록 마지막에 있고 메모 수·미리보기를 보이며, 검색 중에도 남고, 편집 내용이 미리보기에 반영되는 동안 `/api/document-browser/*` 요청이 없고, 작업 문서로 이동하기 전에 저장되며, 연간 업무 꼬리 메모에 보이는지 확인합니다. ② 전체 범위에서 원본·사본 4곳 모두 마지막에 자기 메모 항목이 있고, 사본 메모 편집이 원본을 바꾸지 않으며, 빈 사본에서 **메모 추가**로 만든 메모가 그 사본에만 저장되는지 확인합니다. ③ 열람자는 읽기 전용이고 빈 사본에서 추가 버튼 없이 안내만 보는지, ④ 390px에서 메모 상세를 열고 목록으로 돌아오는지, ⑤ 작업 40건에서 펼친 메모 항목이 첫 요청 실패 시 오류와 **다시 시도**를 보이고, 다시 시도 응답 전에는 오류 대신 "목록 불러오는 중…"을 보이며 **다음 작업 더 보기** 뒤에도 메모 수·목록이 남고 마지막에 있으며 메모 목록을 다시 요청하지 않는지 확인합니다. ⑥ 패널 목록 응답을 붙잡은 채 둘째 메모를 고르면 응답 뒤 그 탭이 선택되는지(수정 전 코드에서는 실패) 확인합니다. `E2E_PORT=4359 npx playwright test tests/browser/documents/document-browser.spec.ts tests/browser/documents/annual-memos.spec.ts tests/browser/documents/document-links.spec.ts`는 Chromium 49건 통과·1건 skip(WebKit 전용 검사)입니다. 마지막 수정 뒤 Firefox·WebKit은 `document-browser.spec.ts` 46건이 통과했고, 그 전 리뷰 2차 반영 때 세 spec은 Firefox·WebKit 97건 통과·1건 skip이었습니다. `TEST_PG_BIN=/opt/homebrew/Cellar/postgresql@17/17.11_1/bin`으로 `tests/documents/task-documents.test.mjs`·`document-storage-contract.test.mjs`(SQLite·PostgreSQL 저장소 계약에 미리보기 목록 추가)·`edge-document-round-trips.test.mjs`·`tests/site/worker-api.test.mjs`(외부 경로가 `?preview=1`을 전달)·`internal-api-contract-regressions.test.mjs`·`tests/tooling/storage-import-boundaries.test.mjs` 64건이 통과했습니다. `npm run check:structure`, `npm run check:architecture`, `npm run build`, `npm run build:edge`, 변경 파일 Prettier, `git diff --check`도 통과했습니다. 전체 Node·전체 브라우저 검사는 실행하지 않았습니다.

## 2026-11-12 — 리치 문서의 화살표 자동 변환

- 사용자 요청(2026-11-12): `=>`·`->`와 반대 방향을 기호 모양으로 바꿔 달라는 요청이었습니다. 변환 대상은 사용자가 고른 `->` → `→`, `<-` → `←`, `=>` → `⇒`, `<=` → `⇐`, `<->` → `↔`, `<=>` → `⇔` 여섯 가지이며 `>=`·`!=`·`--`·`...`·`(c)` 등은 넣지 않았습니다.
- 수정: `src/documents/editor/DocumentInputRules.ts`에 모듈 상수 `arrowRules`를 두고 블록 단축키 규칙 뒤에 붙였습니다. 단어 경계 없이(`a->b`) 문단·목록·제목·표 셀에서 바꾸며, 코드 블록(Mermaid 포함)은 입력 규칙 플러그인이, 인라인 코드는 `inCodeMark: false`가 제외합니다. 같은 문단에서 커서 앞의 인라인 코드가 아닌 글에 백틱이 홀수 개이면(백틱으로 인라인 코드를 입력하는 중) 바꾸지 않아 `` `a->b` ``가 코드 그대로 남습니다(`typingInlineCode`). 기존 인라인 코드 안의 백틱은 세지 않습니다.
- `<->`·`<=>`: `<-`·`<=`가 먼저 바뀐 직후 `>`를 치면 `←>`·`⇐>` 규칙이 ↔·⇔로 합칩니다. 직전 입력 규칙의 되돌리기 정보가 그 `-`·`=` 입력이고 커서 위치에서 끝났을 때만 합칩니다. 커서를 옮긴 뒤나 굵게(`**a<-**>`) 같은 다른 규칙 뒤의 `>`는 글자로 남습니다. 합친 규칙은 `recordInputRule`로 되돌리기 정보를 직접 넣어 Backspace·⌘/Ctrl+Z가 중간 화살표가 아닌 `<->`·`<=>`를 복원합니다. 코드 울타리 Enter(`fenceEnter`)도 같은 helper를 씁니다. Backspace로 `<-`를 되돌린 뒤 `>`를 치면 `<->` 규칙이 바로 ↔로 바꿉니다.
- 제목: Milkdown 제목 id 동기화가 되돌리기 정보를 지우던 문제는 #138의 `documentRulesPlugin` 수정에 의존합니다. 이 브랜치는 #138 위에 있으며 #138 뒤에 병합해야 합니다.
- 붙여넣기·IME 조합 중·Markdown 원문은 입력 규칙 대상이 아닙니다. 표 셀의 블록 단축키 차단은 그대로이며 화살표만 허용했습니다(문단 안 글자 교체라 GFM 표 저장에 영향이 없음). DB·저장 형식·서버 변경은 없고 저장 Markdown에는 Unicode 기호가 들어갑니다.
- 확인한 점: 번들한 Pretendard 글꼴의 문맥 대체(`calt`)는 원문 textarea의 `->`·`<=>` 같은 글자를 화살표 모양으로 이어 그립니다. 저장된 글자는 바뀌지 않으며, 증거 화면 하나는 확인용으로 문맥 대체를 끈 CSS를 주입해 찍었습니다.
- 남는 한계: 백틱 판단은 ProseMirror 입력 규칙의 500자 창이 아니라 문단 처음부터 커서까지의 일반 글을 셉니다. 닫지 않은 백틱이 일반 글자로 남아 있는 문단에서는 그 뒤의 화살표를 바꾸지 않으며, 백틱을 하나 더 넣으면 다시 바뀝니다.
- 검증: `document-input.spec.ts`에 다음 검사를 추가했습니다.
  - 여섯 변환 각각의 글자 사이 변환, Backspace·실행취소 복원, 저장 Markdown(6건)
  - 합치기 조건: 기존 인라인 코드 안 백틱 무시, 커서 이동 뒤 `x←>` 유지, `**a<-**>`의 굵게 `a←`와 글자 `>`, Backspace로 되돌린 `<-` 뒤 `>`의 ↔와 `<->` 복원, 제목 `## x <->`·`## x a->`의 변환과 Backspace 복원
  - 코드 블록·인라인 코드(백틱 입력 중과 기존 코드 안)·붙여넣기·원문 미변환, 표 셀·목록 변환
  - 구분선(`---`) 단축키 유지, 꼬리 메모 편집기 두 개에서 첫 편집기·둘째 편집기·다시 첫 편집기 변환
  - Chromium IME 한글 조합 앞뒤 변환
- `document-mermaid.spec.ts`에는 Mermaid 소스에 한 글자씩 친 `<-->`·`==>`·`-.->`·`<==`가 그대로 저장되는 검사를 추가했습니다. 기존 `selectContents`에 커서를 끝에 두는 선택지를 더해 재사용했습니다.
- 수정 전 확인: 첫 구현으로 빌드하면 합치기 검사가 백틱 단계에서 실패하고, 합치기 조건만 예전처럼 느슨하게 하면 굵게 단계에서 실패했습니다.
- 실행 결과: `npm run check:structure`(0 errors)·`npm run check:architecture`(0 violations)·`npm run build`·`npm run build:edge`가 통과했습니다. `E2E_PORT=4354`로 `document-input`·`document-editor-blocks`·`document-mermaid` spec을 실행한 결과는 Chromium 71건 통과, Firefox·WebKit 135건 통과·7건 skip입니다. skip은 Chromium 전용 IME 검사 3건×2와 Firefox의 deviceScaleFactor 검사 1건입니다. #138 최종 커밋(`d3b7d7c`, 검사·문서만 변경)으로 다시 rebase한 뒤 `document-input.spec.ts`를 세 브라우저에서 다시 실행해 142건 통과·2건 skip(IME)을 확인했습니다. 리뷰 2차 반영으로 커서 이동 검사의 고정 대기(200ms)를 `settle`(2프레임)로 바꾸고, 그 합치기 검사를 `--repeat-each=5`로 세 브라우저에서 15건 모두 통과했습니다. 전체 Node/PG·전체 브라우저 검사는 실행하지 않았습니다(통합 단계에서 실행).
- CodeRabbit 반영(2026-11-13): 백틱 두 개로 시작해 `a->b`를 입력하면 백틱 수가 짝수라 화살표가 바뀌었고, 이어 백틱 하나를 넣으면 Milkdown이 마지막 한 쌍을 코드로 만들어 코드 안에 →가 남았습니다(Chromium 재현). Milkdown은 입력한 `` `x` ``를 코드로 바꾸며 백틱을 지우므로, `typingInlineCode`는 홀짝 대신 커서 앞 일반 글자에 백틱이 남아 있는지로 판단합니다. 위 기록의 "백틱을 하나 더 넣으면 다시 바뀝니다"는 이 수정으로 바뀌어, 일반 글자로 남은 백틱 뒤의 화살표는 바꾸지 않습니다. `document-input.spec.ts`에 ``` ``a->b` ```를 입력해 코드가 `a->b`로 남는 검사를 추가했습니다(수정 전 실패). `document-input`·`document-mermaid`·`document-editor-blocks` 세 엔진 209건 통과·7건 건너뜀(기존 브라우저 전용 검사)입니다. 이 Mac의 시스템 프록시 때문에 Firefox·WebKit은 루프백을 프록시에서 빼는 임시 Playwright 설정으로 실행했습니다.

## 2026-11-12 — 글이 있는 문단 맨 앞의 Markdown 기호로 블록 바꾸기

- 사용자 요청(2026-11-12): 리치 문서에 일반 글을 써 둔 뒤 맨 앞으로 가서 `-`와 스페이스를 입력하면 글머리 목록으로 바뀌면 좋겠다는 요청이었습니다.
- 원인: `DocumentInputRules.canFormat`이 커서가 문단 끝(`end === $from.end()`)일 때만 블록 규칙을 허용해 빈 문단에서만 바뀌었습니다.
- 수정: 글머리(`-`·`*`·`+`)·번호(`1.` 등, 입력한 시작 번호 유지)·체크리스트(`[ ]`·`[]`·`[x]`)·제목(`#`~`###`)·인용(`>`) 규칙을 `keepText` 집합으로 두고, 입력한 기호가 문단 처음부터 커서까지의 글 전체이면 커서 뒤의 글이 있어도 기존 Milkdown 처리기로 바꿉니다. 뒤의 글과 굵게·인라인 코드 등 서식은 새 블록에 그대로 남습니다. 코드 울타리·구분선·표 삽입 규칙은 지금처럼 빈 문단에서만 동작하고, 문장 중간·끝, 표 셀, 코드 블록, 인라인 코드 안의 기호는 변환하지 않습니다.
- 이미 있던 기호: 기호를 새로 입력했는지는 구분하지 않습니다. 맨 앞에 이미 있던 `1.`(`1.5배 증가`)·`-`(`-3도`)·`#`(`#태그`)·`[x]`(`[x]완료`) 바로 뒤에 스페이스를 넣어도 변환되며, 바로 Backspace를 누르면 `1. 5배 증가`처럼 돌아갑니다.
- 인라인 코드 판단: 예전에는 문단 어디든 인라인 코드가 있으면 막았지만, 이제 입력한 기호 범위만 봅니다. 기존 글에 인라인 코드가 흔하므로 기호 자체가 일반 글자이면 바꿉니다. 인라인 코드는 `inclusive: false`라서 인라인 코드로 시작하는 문단 앞에 입력한 기호도 일반 글자이고 변환됩니다. 기호가 인라인 코드인 경우는 기존처럼 막습니다.
- 목록·인용 안: 빈 문단과 같은 결과입니다. 목록 항목의 첫 문단은 스키마(`paragraph block*`)상 중첩 목록·제목·인용으로 감쌀 수 없어 기호가 글자로 남고, `[ ]`만 그 항목을 체크리스트로 바꿉니다. 인용 안에서는 인용 안에 목록·제목·중첩 인용을 만듭니다.
- 실행취소: 변환 직후 Backspace·⌘/Ctrl+Z는 기존 `undoInputRule`로 `- 기존 문장`처럼 기호와 원래 문단을 되돌리고 커서는 기호 뒤에 둡니다. 글이 있는 제목은 Milkdown 제목 id 동기화(`syncHeadingIdPlugin`)가 이력에 남지 않는 별도 dispatch로 id 속성을 바꾸면서 되돌리기 정보를 지웠습니다. 입력 규칙 상태가 이력 밖(`addToHistory: false`)·선택 변경 없음·노드 구조/글/서식 동일(`sameContent`)인 속성 변경에서는 정보를 유지하도록 했습니다. 원격 내용 적용처럼 글이 바뀌는 변경은 지금처럼 정보를 지웁니다.
- 여러 편집기(리뷰 반영): Milkdown `$inputRule`은 편집기가 초기화될 때마다 모듈 공용 객체의 `inputRule`을 그 편집기의 규칙으로 바꿉니다. 처음 구현은 이 객체로 `keepText` 규칙을 찾아, 꼬리 메모가 둘 이상 열리면 먼저 초기화된 메모에서 글 앞 기호가 바뀌지 않았습니다(수정 전 Chromium에서 첫 메모 실패 확인). 문서 내려받기도 별도 편집기를 만들어 같은 일이 생길 수 있습니다. `keepText`와 GFM 체크리스트 규칙은 그 편집기의 `inputRulesCtx`에서 정규식 `source`로 찾도록 바꿨습니다. 같은 원인으로 기존 코드 울타리 Enter(`fenceEnter`)도 다른 편집기 스키마의 `code_block`을 써서 첫 메모에서 코드 블록이 되지 않았으므로(수정 전 확인), 현재 편집기 스키마로 같은 `textblockTypeInputRule`을 만듭니다.
- DB·저장 형식·서버 변경은 없습니다.
- 검증: `npm run check:structure`(0 errors)·`npm run check:architecture`(0 violations)·`npm run build`·`npm run build:edge`가 통과했습니다. `document-input.spec.ts`에 글이 있는 문단의 기호 12종(변환·글과 굵게 유지·Backspace와 ⌘/Ctrl+Z 복원·저장 Markdown), 문장 중간 기호와 글 앞 코드 울타리·구분선 미변환·인라인 코드가 있는 문단 변환, 목록 항목·인용 안 동작, 꼬리 메모 두 개가 함께 열린 상태에서 두 메모 모두의 글 앞 기호·코드 울타리 Enter, 이미 있던 `1.` 뒤 스페이스의 변환·Backspace 복원, 변환 직후 원격 내용 적용이 되돌리기 정보를 지우는지(Backspace가 `-`와 스페이스를 되살리지 않음) 검사 17건을 추가했습니다. 마지막 검사는 커서 위치와 관계없이 Backspace 뒤 편집기 내용이 바뀌고 `- 기존`이 없음을 확인하며, `sameContent` 조건을 빼면 실패하는 것을 확인했습니다(리뷰 2차 반영 뒤 이 검사를 세 브라우저에서 3회씩 9건, `document-input.spec.ts` 전체를 Chromium에서 38건 통과). `E2E_PORT=4353`으로 `document-input`·`document-editor-blocks`·`document-block-handle` spec을 실행해 Chromium 62건 통과, Firefox·WebKit 119건 통과·5건 skip(기존 브라우저 전용 검사)이었습니다. 여러 편집기 수정 전의 새 검사 14건은 Chromium·WebKit에서 3회 반복 84건, Firefox에서 13건 4회 반복 52건이 모두 통과했습니다. 처음 Firefox 실행에서 열기 직후의 클릭이 테스트가 놓은 DOM 커서를 되돌려 기호가 문단 끝에 입력되는 흔들림이 있어, 커서가 유지될 때까지 다시 놓는 검사 도우미(`caret`, 업무 상세가 없는 꼬리 메모에서도 쓰도록 대상 편집기에서 프레임을 기다림)로 보정했습니다. 전체 Node/PG 검사와 전체 브라우저 검사는 실행하지 않았습니다.
- CodeRabbit 반영(2026-11-13): 변환 직후 다른 사용자가 같은 항목의 체크 상태만 바꾸면 `sameContent`가 속성을 보지 않아 되돌리기 정보가 남았고, 이어서 Backspace를 누르면 변환과 함께 원격 체크까지 되돌렸습니다(Chromium 재현). `sameContent`가 제목의 `id`를 뺀 모든 속성도 비교해, Milkdown의 제목 id 동기화만 되돌리기 정보를 유지합니다. `document-input.spec.ts`에 체크리스트 변환 뒤 API로 체크만 바꾸고 Backspace를 눌러도 `[ ]`가 돌아오지 않고 체크가 유지되는 검사를 추가했습니다(수정 전 실패). `document-input.spec.ts` Chromium 39건, 세 스펙 Firefox·WebKit 121건 통과·5건 건너뜀(기존 브라우저 전용 검사)입니다. 통합 검증 트리(8개 PR 병합)에서 전체 Node/PG 788건 중 이 PR과 무관한 2건(#143의 검사 로더, 수정됨) 외에 모두 통과했습니다.

## 2026-11-12 — 목록 항목을 제목·본문·인용·코드·토글로 바꾸지 못하던 문제

- 사용자 보고(2026-11-12): 글머리·번호 목록 항목의 손잡이 메뉴로 다른 형식으로 바꾸려 해도 목록 형식 3가지끼리만 바뀌고 제목 등으로는 바뀌지 않았습니다.
- 원인: 목록 항목은 첫 자식이 문단이어야 합니다(`list_item`의 `paragraph block*`). `setBlockType`·`wrapIn`·토글 명령이 그 자리에서 실패해 손잡이 메뉴의 사용 가능 검사(`canFormat`)가 항목을 흐리게 표시했습니다. 목록끼리는 `listFormatCommand`가 목록을 다시 만들어 바뀌었습니다.
- 수정: `document-editor-commands.ts`에 `outOfListCommand`를 추가하고 `blockCommand`의 본문·제목 1~3·인용·코드 블록·토글 명령을 감쌌습니다. 선택이 첫 문단에 닿는 목록 항목을 뒤에서부터 ProseMirror `lift`로 자기 목록에서 빼낸 뒤 같은 트랜잭션에서 형식을 적용합니다(`closeHistory`, 실행취소 1회). 손잡이 메뉴·툴바 **문단 / 블록**·`/` 메뉴가 같은 명령을 씁니다. 스스로 정한 동작: 하위 항목은 바뀐 블록 뒤에 한 단계 올라간 목록으로 남고, 뒤 항목과 같은 종류면 합칩니다. 번호 목록이 나뉘면 뒤 목록이 원래 번호를 이어 가고, 첫 항목을 바꾸면 원래 시작 번호를 유지합니다. 하위 항목은 상위 항목 안에 남으며 그 상위 항목을 loose(`spread`)로 바꿔 Markdown에 빈 줄을 넣습니다. tight 항목에서는 목록 뒤 문단, 토글 뒤 블록, `3.`처럼 1이 아닌 번호 목록이 다시 읽을 때 앞 블록에 붙기 때문입니다. 체크 상태는 항목과 함께 사라지고 실행취소로 돌아옵니다. 손잡이 메뉴는 커서가 블록 첫 줄 밖(하위 항목·토글 내용)에 있으면 전환을 고를 때만 첫 줄로 옮겨, 하위 항목이 아니라 손잡이의 항목(토글이면 제목)이 바뀌게 했습니다. DB·저장 형식 변경은 없습니다.
- 리뷰 반영(2026-11-13): 메뉴를 열 때 형식마다 빼내기를 다시 하고, 항목 하나를 뺄 때마다 선택 범위를 다시 훑어 큰 선택에서 느렸습니다. 빼낼 항목을 한 번 모아 뒤에서부터 빼내고, 같은 상태의 검사는 `WeakMap`으로 결과를 공유하게 바꿨습니다. 1000개 항목을 모두 선택하고 손잡이 메뉴를 여는 시간이 Chromium 임시 측정에서 약 520ms에서 약 35ms, 300개는 약 76ms에서 약 37ms로 줄었습니다(100개는 약 37ms로 같음). 메뉴를 열기만 해도 커서를 첫 줄로 옮기던 것을 전환을 고를 때만 옮기도록 바꿨습니다. 사용 가능 표시는 첫 줄에 커서를 둔 상태(`canFormat(id, state)`)로 검사합니다. 이를 위해 `blockCommand`의 토글 제목 판단을 화면 상태 대신 명령에 넘긴 상태로 합니다. `liftListItem`은 prosemirror-schema-list의 같은 이름과 헷갈리지 않게 `liftItemOutOfList`로 바꿨습니다. 번호 하위 목록이 뒤 항목과 합쳐지면 뒤 항목 번호가 밀리므로(1. a / 2. b(1. x 2. y) / 3. c에서 b를 바꾸면 3. x 4. y 5. c) 주석을 "뒤 목록은 항목의 번호에서 이어 간다"로 고쳤습니다. 실행취소 뒤 목록 수를 확인하던 검사가 항상 통과하던 문제(`first()`에 `toHaveCount(1)`)도 고쳤습니다.
- 2차 리뷰 반영(2026-11-13): `liftedState`가 `null`(빼낼 항목 없음)을 그대로 돌려주도록 반환 형식을 `EditorState | null`로 밝혔습니다. 문서가 바뀌면 메뉴가 닫히므로, 전환을 고를 때 첫 줄을 다시 계산하지 않고 메뉴를 열 때 구한 위치를 같은 문서일 때만 씁니다. 개발 안내의 커서 설명은 블록 안의 첫 줄 밖(하위 항목·토글 내용)으로 좁혔습니다. 블록 밖의 커서는 기존대로 메뉴를 열 때 옮깁니다. 같은 세 spec을 Chromium에서 48건 모두 통과했고, `document-block-handle.spec.ts`는 Firefox·WebKit에서 28건 모두 통과했습니다. `npx prettier --check`·`check:structure`·`check:architecture`·`build`·`build:edge`도 통과했습니다.
- CodeRabbit 리뷰 반영(2026-11-13): 비어 있지 않은 선택이 다음 항목의 줄 첫머리에서 끝나면(Shift+Down) 툴바 **문단 / 블록**·`/` 메뉴 경로가 선택하지 않은 그 항목까지 빼냈습니다. 손잡이의 `selectedRange`처럼 선택이 그 항목의 첫 글자 위치를 넘어야 포함하도록 고쳤습니다. 커서만 있을 때는 그대로입니다. `document-block-handle.spec.ts`에 첫 항목 안에서 둘째 항목 줄 첫머리까지 선택하고 툴바로 제목 2를 고르면 첫 항목만 바뀌는 검사를 추가했습니다. 이 검사는 수정 전 빌드에서 실패했습니다. 수정 후 `document-block-handle.spec.ts`·`document-editor-blocks.spec.ts`를 Chromium에서 실행해 28건 모두 통과했습니다. `document-block-handle.spec.ts`는 Firefox·WebKit에서 30건 모두 통과했습니다. prettier·`check:structure`·`check:architecture`·`build`·`build:edge`도 통과했습니다.
- 검증: `document-block-handle.spec.ts`에서 목록 항목의 제목 1을 흐리게 표시한다던 기존 검사를 본문·제목·인용·코드 블록·토글이 켜진다는 검사로 바꿨습니다. 새 검사 3건을 추가했습니다. ① 글머리 항목을 제목 2로 바꾼 뒤 한 번 실행취소로 원래 목록이 되는지, 번호 목록 가운데 항목을 본문으로 바꿀 때 굵게가 남고 뒤 목록이 `start=3`으로 이어지는지 봅니다. 체크한 항목을 인용, 첫 항목을 토글로 바꾼 뒤 실행취소로 체크 상태가 돌아오는지, 저장 Markdown과 원문 보기 값·다시 읽은 리치 화면이 같은지도 봅니다. ② 하위 항목이 있는 항목을 바꾸면 하위 항목이 뒤 항목과 이어지고, 하위 항목을 본문으로 바꾸면 상위 항목 안에 빈 줄과 함께 남는지 확인합니다. 툴바 토글·`/인용`으로 하위 항목을 바꾼 문서를 다시 열어도 리치 화면이 같은지, Shift+클릭으로 고른 목록 전체가 제목 3이 되고 한 번에 되돌아오는지도 확인합니다. 하위 항목에 커서를 두고 메뉴를 Esc로 닫으면 커서가 그대로인지도 봅니다. ③ 토글 내용에 커서가 있어도 토글 손잡이의 제목 2가 켜지고, Esc 뒤 커서가 그대로이며, 고르면 토글 제목이 제목 2가 되는지 확인합니다. 리뷰 반영 후 빌드하고 `E2E_PORT=4352 npx playwright test tests/browser/documents/document-block-handle.spec.ts tests/browser/documents/document-editor-blocks.spec.ts tests/browser/documents/document-input.spec.ts --project=chromium`을 실행해 48건 모두 통과했습니다. 같은 명령의 `--project=firefox --project=webkit`은 91건 통과, 5건 skip(기존 Firefox 배율·Chromium 전용 IME 검사)입니다. 리뷰 반영 전에는 별도 임시 검사로 시작 번호 5인 목록, 번호 하위 목록 병합, 토글·인용 안 목록, 인접한 다른 목록 등 12가지를 바꿔 저장한 뒤 다시 열어 리치 화면으로 열리는지 확인했습니다(커밋하지 않음). `npm run check:structure`(0 errors)·`npm run check:architecture`(0 violations)·`npm run build`·`npm run build:edge`가 통과했습니다. 전체 Node/PG·전체 브라우저 검사는 실행하지 않았습니다.

## 2026-11-12 — 업무 상세 설명의 링크를 열고 수정 버튼으로 편집

- 사용자 요청(2026-11-12): 업무 상세 팝업의 설명에 있는 `#111111` 같은 글자가 하이퍼링크가 되지 않았습니다. 설명은 누르면 바로 수정되는 입력칸이라서였습니다. 설명 오른쪽의 작은 수정 아이콘으로 수정하도록 바꾸고, 제목은 그대로 두어 달라는 요청이었습니다.
- 원인: `TaskPropertyEditor`가 설명을 항상 `textarea`로 그려 `textLinks`(웹 주소·`#` 여섯 자리 Redmine 번호)를 표에서만 사용했습니다.
- 수정: 표 셀의 링크 그리기를 `src/sheet/LinkedText.tsx`로 옮기고 `Grid`와 상세 설명이 같이 씁니다. 표 셀의 DOM·`cell-linked-text`·글자 장식·`onPointerDown` 처리는 그대로입니다. 상세 설명은 평소 한 줄 표시(말줄임, 전체 글은 `title`)로 링크를 새 탭에서 열고, 글자 클릭으로는 편집을 시작하지 않습니다. 오른쪽 **설명 수정**(lucide `Pencil`, 툴팁, 항상 표시) 버튼이나 빈 설명의 **설명을 입력하세요…**를 누르면 기존 입력칸을 열고 끝에 커서를 둡니다. 입력칸은 포커스가 있거나 저장하지 않은 입력이 있는 동안 유지되므로, 저장에 성공하면 표시로 돌아가고 실패하면 입력과 **저장 다시 시도**·**입력 취소**가 남습니다. Enter·Esc로 마쳐 표시로 돌아오면 초점을 수정 버튼에 둡니다. 그사이 다른 곳에 초점이 있거나 입력칸에 다시 들어갔으면 옮기지 않습니다. 링크 색은 표와 같은 규칙(`.sheet-cell a`, `.task-detail-description a`)을 씁니다. 터치 기기에서는 버튼 크기를 바꾸지 않고 누르는 영역을 위아래와 오른쪽으로만 넓혀 설명 글자를 가리지 않습니다. 읽기 전용(보기 권한·`propertiesReadOnly`·발표 모드)은 링크만 표시하고 버튼이 없습니다. 자동 저장·셀 버전·재시도 경로, 제목 입력, DB·저장 형식은 바꾸지 않았고 사내·외부 서버에 같은 화면이 적용됩니다.
- 검증: `tests/browser/sheet/workspace.spec.ts`에 검사 1건을 추가했습니다. `#123456`·웹 주소의 링크 주소와 새 탭 열기, 링크·글자 클릭으로 편집이 시작되지 않는지 확인합니다. 수정 버튼으로 끝에 커서가 놓인 입력칸이 같은 높이로 열리고 Enter로 저장 후 표시·초점이 돌아오는지도 확인합니다. 저장 실패(503) 때 입력 유지와 재시도 후 표시, 빈 설명의 안내 문구 클릭, 390px의 한 줄 말줄임, 발표 모드의 버튼 없음·**설명 없음**도 봅니다. 설명을 바로 입력하던 기존 검사 2건은 수정 버튼을 먼저 누르도록 바꿨습니다. `npm run check:structure`(오류 0)·`check:architecture`(위반 0)·`build`·`build:edge`가 통과했습니다. `E2E_PORT=4351 npx playwright test tests/browser/sheet/workspace.spec.ts tests/browser/documents/document-browser.spec.ts tests/browser/documents/document-links.spec.ts tests/browser/documents/task-documents.spec.ts tests/browser/platform/mobile.spec.ts tests/browser/sheet-clones/sheet-clone-editing.spec.ts --project=chromium`은 305건 모두 통과했습니다. 같은 명령의 `--project=firefox --project=webkit`은 586건 통과, 18건 skip(브라우저 조건), 6건 실패였습니다. 실패는 모두 WebKit이고 표 셀 편집·실행취소·저장된 필터·사용자 관리·사본 문서 개수 검사입니다(그중 하나는 `ECONNRESET`). 6건은 수정 전 `origin/main`(`098c213`) 빌드와 이 브랜치에서 따로 실행하면 모두 통과했습니다. 이 브랜치의 `workspace.spec.ts`·`task-documents.spec.ts`를 WebKit으로 다시 실행해도 229건 통과·6건 skip·실패 0이었습니다. 전체 Node 테스트와 전체 브라우저 검사는 실행하지 않았습니다.
- 코드 리뷰 1차 반영: Enter·Esc 뒤 저장이 실패한 입력칸에 다시 들어가 고친 뒤 다른 곳을 누르면, 자동 저장 성공 때 초점이 수정 버튼으로 옮겨 가고 툴팁이 열렸습니다. 입력칸에 다시 포커스하면 초점 복귀를 취소합니다. 초점 복귀는 매 렌더 다시 붙던 ref 콜백 대신 `useRef`와 표시 전환 시의 `useLayoutEffect`가 맡습니다. 터치 영역이 왼쪽 2px 간격을 넘어 설명 끝 글자(링크 마지막 숫자)를 가리던 것을 오른쪽으로만 넓혔습니다. 빈 안내 문구의 커서는 `:has()` 대신 JSX의 `opens-input` 클래스로 정하고, 빈 값 글자색은 `.detail-field-value.is-empty`와 같은 규칙으로 합쳤습니다. 편집 중 읽기 전용이 되면 열림 상태를 지우고(리뷰 2차: 설명에 포커스가 있었으면 Firefox처럼 사라진 입력칸에 blur가 오지 않는 경우에 대비해 기존 blur 처리로 포커스 상태까지 풀고 저장을 시도하며, 바뀐 입력은 권한 오류로 거절되어 남음. 한글 조합 중이었다면 끝나지 않을 조합 상태도 지워 저장·닫기가 막히지 않게 함), `LinkedText`의 파트 타입은 내보내지 않습니다. 추가 검사에 저장 실패 뒤 입력칸에 다시 들어가 고치고 초점이 페이지 본문에 남는 경우를 더했습니다. 이 경우 초점이 수정 버튼으로 가지 않는지 확인하며, 이전 코드에서는 실패합니다. 문서 브라우저처럼 대화상자가 아닌 곳에서 바깥을 누르는 경우와 같습니다. 재검증: 변경 코드·검사 Prettier, `check:structure`(오류 0)·`check:architecture`(위반 0)·`build`·`build:edge` 통과. 설명 관련 `workspace.spec.ts` 3건(`-g "업무 상세 설명은 링크|업무 상세는 속성을 한 줄로|셀 내부에서 바로 입력하고"`)은 Chromium·Firefox·WebKit에서 9건 모두 통과했습니다. `document-browser.spec.ts`·`document-links.spec.ts`도 Chromium에서 36건 모두 통과했습니다.
- CodeRabbit 반영(2026-11-13): 툴팁이 없는 터치 화면에서 읽기 전용이면 수정 버튼도 없어, 말줄임으로 잘린 긴 설명의 뒤쪽 글과 링크를 볼 방법이 없었습니다(기존 읽기 전용 입력칸은 가로로 넘길 수 있었음). `hover: none`·`pointer: coarse`에서 설명 줄을 말줄임 대신 가로 스크롤(막대 숨김)로 바꿨습니다. `workspace.spec.ts`에 390px 터치 화면에서 끝의 `#123456` 링크가 처음엔 보이지 않고 줄을 넘기면 보이며 눌러 새 탭으로 여는 검사를 추가했습니다(수정 전 Chromium 실패). 설명 관련 검사 4건이 Chromium·Firefox·WebKit에서 12건 모두 통과했습니다. 이 Mac의 시스템 프록시 때문에 Firefox·WebKit은 루프백을 프록시에서 빼는 임시 Playwright 설정으로 실행했습니다.

## 2026-11-12 — 상세 제목 줄의 이모지 복사

- 사용자 요청(2026-11-12): 이모지 입력을 편하게 하도록 제목 줄 오른쪽 X 왼쪽에 이모지 선택 버튼을 두고, 고르면 복사되게 해 달라는 요청이었습니다. 이모지는 자주 쓰는 것을 분류별로 내장하고(요청은 약 300개, 실제 382개) 한국어 이름으로 찾으며(새 npm 의존성·네트워크 조회 없음, 사내망에서도 동작), 일정 상세(시크릿 포함)와 업무 상세 모두에 두기로 했습니다.
- 구현: `src/ui/EmojiPicker.tsx`(버튼·팝업·검색·분류·최근 사용·키보드)와 `src/ui/emoji-catalog.ts`(8개 분류 382개, 한국어 이름·한국어/영어 검색어, 국기 제외)를 추가했습니다. `src/documents/CopyEmojiButton.tsx`가 기존 `copyToClipboard`와 `Toast`를 연결해 `RowPanel`·`CalendarEntryPanel`·`SecretCalendarEntryPanel`의 `headerActions` 마지막(닫기 바로 왼쪽)에 놓습니다. 공용 UI가 문서 기능을 import하지 않도록 복사는 이 래퍼가 맡습니다. `usePopover`에 팝업 오른쪽 끝을 버튼에 맞추는 `align: "end"`를 더했고 기존 호출은 그대로입니다. 팝업은 대화상자 안·헤더 밖에 portal로 띄웁니다. 업무 상세 제목 줄의 `.modal-heading`에 `flex-grow: 1`을 주어 업무 동작·전체 너비 버튼 유무와 360px 이하 줄바꿈에서도 버튼이 닫기 옆에 붙게 했습니다. 다크 캘린더는 기존 팝업 목록에 `.emoji-popover`를 더했습니다.
- 동작 결정: 고르면 복사하고 팝업을 닫습니다. 열기 전에 같은 상세의 제목·문서를 편집 중이었다면 그 자리로 포커스를 돌려 바로 붙여넣을 수 있게 하고, 아니면 버튼으로 돌아갑니다. Esc는 팝업만 닫고 버튼으로 돌아갑니다. 손가락으로 열면 화면 키보드가 뜨지 않도록 검색칸에 포커스하지 않습니다. 최근 사용은 처음에 브라우저 전체 키 `weekly-plan:recent-emojis`에 16개까지 두었고, 리뷰 1차에서 사용자별 키로 바꿨습니다(아래). 저장소를 못 쓰면 페이지 안에서만 유지합니다. 열람자도 복사할 수 있습니다. DB·저장 형식·서버 변경은 없습니다.
- 검증: `tests/browser/documents/detail-emoji-copy.spec.ts`를 추가했습니다. 업무·일정 상세에서 버튼이 닫기 바로 왼쪽인지(기본·전체 페이지·390/320px), 팝업이 버튼 오른쪽 끝에 맞고 헤더 밖에 있는지, 한국어 검색("하트" 첫 결과 빨간 하트, 없는 이름 안내), 검색 Enter·클릭·방향키(↑로 검색칸 복귀) 선택의 클립보드 내용과 알림, 최근 사용 순서와 분류 이동, Esc·바깥 클릭이 상세를 닫지 않는지, 일정 제목으로 포커스 복귀, 다크 캘린더 색, HTTP 사이트의 복사 명령 경로를 확인합니다. `secret-calendar.spec.ts`에 시크릿 상세의 버튼 위치·검색 복사·Esc와 서버 요청이 없는지 확인하는 검사를 더했습니다. `task-documents.spec.ts`의 전체 너비 버튼 위치 검사는 너비 버튼과 닫기 사이에 이모지 버튼이 들어간 배치로 고쳤습니다.
- 실행 결과(`E2E_PORT=4357`): Chromium에서 새 spec·`secret-calendar`·`document-links`·`calendar-improvements`·`mobile` 81건 통과, `workspace.spec.ts -g "상세|업무 동작|숨기기|복제"` 3건 통과. `task-documents.spec.ts`는 Chromium 83건 통과·1건 실패(위 전체 너비 위치 검사, 수정 후 재실행 통과). Firefox·WebKit에서 같은 spec 6개는 317건 통과·12건 skip·1건 실패였습니다. 실패한 WebKit `task-documents.spec.ts:3825`(SharedWorker 여덟 탭, 테스트 서버 `/__test/streams` 요청의 `ECONNRESET`)는 단독 재실행에서 통과했습니다. HTTP 복사 검사를 더한 새 spec 3건은 세 브라우저에서 9건 통과, `workspace.spec.ts` 같은 필터는 Firefox·WebKit 6건 통과입니다. `check:structure`(오류 0)·`check:architecture`(위반 0)·`build`·`build:edge`와 변경 파일 Prettier 검사도 통과했습니다. 전체 Node/PG 테스트와 전체 브라우저 검사는 실행하지 않았습니다.
- 리뷰 1차 반영: ① `usePopover`는 위치가 같으면 이전 상태 객체를 유지하고, 팝업 안의 스크롤 이벤트로는 위치를 다시 계산하지 않습니다. 전에는 목록을 스크롤할 때마다 window 캡처 단계 scroll 리스너가 새 위치 객체를 만들어 팝업 전체(이모지 382개)를 다시 그렸습니다. ② 팝업 내용(검색·격자·`emoji-catalog.ts`·최근 사용 저장)을 `src/ui/EmojiPickerPanel.tsx`로 나눠 처음 열 때 `lazy`로 불러옵니다. 버튼과 빈 팝업 상자(`EmojiPicker.tsx`)만 처음부터 로드하고, 복사는 그대로 클릭 안에서 시작합니다. ③ 목록에 `scroll-padding-top`을 주어 방향키로 옮긴 이모지가 고정된 분류 제목에 가려지지 않게 했습니다(제목 `line-height` 16px 고정). ④ 이모지 382개가 모두 Tab 대상이던 것을 하나의 tab stop(roving tabindex)으로 바꾸고, 이모지 버튼을 `memo`로 감쌌습니다. ⑤ 손가락으로 열어 포커스가 팝업 밖에 있을 때 하드웨어 키보드의 Esc가 상세 전체를 닫던 문제를, 열린 동안 document 캡처 keydown으로 팝업만 닫도록 고쳤습니다. ⑥ 분류를 고른 뒤 검색칸에서 ↓를 누르면 그 분류의 첫 이모지로 갑니다. ⑦ 쓰지 않는 `emoji-picker-trigger` 클래스를 지웠습니다. ⑧ 최근 사용 키를 `weekly-plan:recent-emojis:<userId>`로 사용자별로 나눴습니다(기존 `weekly-plan:recent-colors:<userId>`와 같은 방식, 이전 브라우저 전체 키는 읽지 않음). ⑨ 시크릿 검사에서 Esc 전에 팝업이 보이는지 확인하고, 이 기록의 개수 표기를 실제 382개로 맞췄습니다.
- 번들(`npm run build`, 시작 시 index가 정적으로 불러오는 JS 합계): 기준 main `098c213` 1,204,546B(gzip 365,404B: `index` 1,167,373 + `libesm` 36,067 + `rolldown-runtime` 1,106). 리뷰 전 PR(전부 index에 포함) 1,227,494B(gzip 375,689B: `index` 1,190,321 + `libesm` 36,067 + runtime). 리뷰 반영 후 1,206,842B(gzip 365,710B: `index` 1,197,860 + `react` 7,876 + runtime), `EmojiPickerPanel` 21,806B(gzip 10,019B)는 처음 열 때만 받습니다. 새 동적 import 뒤 rolldown이 공유 chunk를 다시 나눠 `libesm`의 React 부분이 `react` chunk로, 나머지가 `index`로 옮겨 `index`만 보면 커졌습니다. 시작 시 받는 합계는 리뷰 전보다 20,652B(gzip 9,979B) 줄었고, main보다 2,296B(gzip 306B) 많습니다.
- 리뷰 1차 검증(`E2E_PORT=4357`): 새 검사로 하나의 tab stop과 이동, 분류 선택 뒤 ↓, 여덟 줄 내려갔다 올라오는 동안 포커스한 이모지가 분류 제목 아래에 있는지, 손가락으로 열었을 때 검색칸에 포커스하지 않고 Esc가 팝업만 닫는지를 확인합니다. 분류 제목·Esc 검사는 수정을 되돌리면 Chromium·WebKit에서 실패함을 확인했습니다(제목에 24px 가림, 상세가 닫힘). Chromium에서 `detail-emoji-copy`·`secret-calendar`·`document-links`·`calendar-improvements`·`mobile`·`task-documents` 167건이 모두 통과했습니다. Firefox·WebKit에서 같은 spec 6개는 321건 통과·12건 skip·1건 실패였고, 실패한 WebKit `task-documents.spec.ts:3142`(문서 탭 제목 더블클릭, 페이지 오류에 `/api/presence` 요청의 `access control checks`가 기록됨)는 단독 재실행에서 통과했습니다. 그 뒤 콜백 ref 갱신을 layout effect로 옮기고 IME 조합 중 Esc를 건너뛰게 한 최종 코드로 다시 빌드해 이모지 검사 5건을 세 브라우저에서 실행했고 15건이 통과했습니다. `check:structure`(오류 0)·`check:architecture`(위반 0)·`build`·`build:edge`, 변경한 `src`·`tests` 파일 Prettier 검사도 통과했습니다.
- 리뷰 2차 반영: ① 지연 로드한 `EmojiPickerPanel`에 오류 경계가 없어, 파일을 받지 못하면(`Failed to fetch dynamically imported module`) React 트리 전체가 사라지고 열린 상세와 입력 중인 내용이 없어졌습니다(리뷰어 재현: 파일 404 → 업무 상세 → 이모지 복사 → `#root` 비어 있음). `EmojiPicker.tsx`에 `DocumentLoadBoundary`·`EditorBoundary`와 같은 비공개 `EmojiListBoundary`를 두어 팝업 안에 `role="alert"` 안내(**이모지 목록을 불러오지 못했습니다. 화면을 새로고침한 뒤 다시 열어 주세요.**)를 보입니다. 두 기존 경계는 기능 모듈에 비공개로 있고 공용 UI가 import할 수 없어 같은 방식으로 따로 두었습니다. `lazy`가 실패를 기억하므로 재시도 대신 새로고침을 안내합니다. ② 첫 클릭이 응답 없어 보이지 않도록 버튼에 포인터를 올리거나 포커스하거나 누를 때 같은 `import("./EmojiPickerPanel")`를 한 번 미리 시작하고, 받는 중에는 팝업에 **이모지 목록을 불러오는 중…**(`role="status"`)을 보입니다. 빈 팝업을 숨기던 `:empty` 규칙은 지웠습니다.
- 리뷰 2차 번들: 시작 시 JS 합계 1,207,388B(gzip 365,809B: `index` 1,198,406 + `react` 7,876 + runtime 1,106), `EmojiPickerPanel` 21,806B(gzip 10,017B). 리뷰 전 PR보다 20,106B(gzip 9,880B) 적고 main보다 2,842B(gzip 405B) 많습니다.
- 리뷰 2차 검증(`E2E_PORT=4357`): `detail-emoji-copy.spec.ts`에 `EmojiPickerPanel-*.js`를 404로 돌려 팝업 안 안내, 상세와 작업 이름 유지, Esc 뒤 다시 열어도 같은 안내, `#root` 유지, 페이지 오류 없음을 확인하는 검사를 더했습니다. 경계를 빼면 이 검사가 Chromium에서 실패함을 확인했습니다. `detail-emoji-copy`(5건)·`secret-calendar`는 Chromium·Firefox·WebKit에서 96건 모두 통과, `document-links`·`task-documents`는 Chromium에서 103건 모두 통과했습니다. Prettier(변경한 `src`·`tests`), `check:structure`(오류 0)·`check:architecture`(위반 0)·`build`·`build:edge`도 통과했습니다.
- CodeRabbit 반영(PR #142): ① 팝업에 `max-height: calc(100dvh - 16px)`와 세로 flex를 주어, 높이 320px 가로 화면에서 248px 목록에 검색칸·분류가 더해져 팝업 아래가 잘리던 것을 목록만 줄어들게 고쳤습니다. ② `usePopover`의 팝업 안 Esc 처리가 한글 조합 중 Esc(`nativeEvent.isComposing`)를 건너뜁니다. 전에는 조합을 취소하려던 Esc가 팝업을 닫아 검색어가 사라졌습니다(팝업 밖 Esc 처리와 같은 보호). ③ 빈 검색 결과 안내에 `role="status"`를 주었습니다. `detail-emoji-copy.spec.ts`에 빈 결과의 status 역할, 조합 중 Esc 뒤 검색어·상세 유지, 640×320 화면에서 팝업 전체와 마지막 이모지가 화면 안에 들어오는지를 더했고, 각 수정을 되돌리면 해당 검사가 Chromium에서 실패함을 확인했습니다. 수정 후 이모지 검사 5건이 Chromium·Firefox·WebKit에서 15건 모두 통과했습니다.

## 2026-11-12 — 월간 캘린더를 오늘로 열고 다음 달을 스크롤로 이어 붙이기

- 사용자 요청(2026-11-12): 팀 월간 캘린더는 **오늘**을 누른 상태로 열리고, 다음 달은 상단 이동 대신 스크롤하면 자동으로 이어서 나오게 해 달라는 요청이었습니다. 이전 달은 버튼으로만 이동합니다. 사용자 결정으로 개인 월간에도 같이 적용하고 팀 주간은 바꾸지 않았습니다.
- 수정: `src/calendar/useCalendarMonthScroll.ts`를 추가했습니다. 월간 보기는 처음 열 때와 보기 전환으로 들어올 때 오늘 달부터 다시 시작해 오늘 주를 요일 머리글 아래로 옮깁니다. 팀 주간에서 보던 팀원의 주를 월간에 넘기던 동작은 없앴고, 월간에서 팀 주간으로 갈 때 기간 선택의 달을 넘기는 동작은 유지했습니다. 캘린더는 닫으면 해제되므로 다시 열 때도 오늘부터입니다. 목록 끝에서 한 화면 이내로 스크롤하면 다음 달을 붙이고, 경계 주는 한 번만 그립니다. 조회는 달마다 나눠(처음 달은 기존 `monthWeeks`, 붙인 달은 앞 달 마지막 주 다음부터) 붙인 달만 읽습니다. `useCalendarData`는 같은 소유자의 여러 구간을 구간별 결과로 보관하고 `schedules`에서 한 캘린더로 합칩니다. `updateWeekly`는 그 주를 포함한 구간에만 넣습니다. 월간 scope는 팀·보기·소유자·처음 달로 바꿔, 달을 붙여도 메뉴·드래그·저장 응답이 끊기지 않습니다. 각 달의 첫날에 달 이름(1월은 연도)을, 경계에 계단 모양 선을 그리고, 처음 달보다 앞선 날만 흐리게 둡니다. 기간 선택은 맨 위 줄 토요일의 달을 따라갑니다. 이전 달·연월 선택은 그 달부터 다시 그리고, 다음 달은 다음 달 첫 주로 옮기며(필요하면 붙임), 오늘은 오늘 주로 옮깁니다. 붙일 달의 불러오는 중·실패는 목록 아래에 두고 실패하면 그 달만 다시 읽습니다. 성능과 갱신 요청 수를 위해 한 번에 12개월까지만 이어 붙입니다. 저장 형식·API·서버 변경은 없습니다.
- 스크롤 위치: 처음 달만 불러온 상태에서는 오늘 주를 맨 위로 올릴 만큼 아래 내용이 없어 목록 끝에서 멈춥니다. 그래서 덜 옮겨진 이동(jump)은 다음 달을 그린 뒤 마저 옮깁니다. 처음에는 jump가 남긴 위치에서 벗어나면 사용자 스크롤로 보았는데, 이동이 풀리거나 행이 3~4px 어긋났습니다(Chromium·Firefox는 반복 실행에서 가끔, WebKit은 매번). 원인은 브라우저의 스크롤 앵커링이었습니다(리뷰 확인). 웹 글꼴 적용 등으로 위쪽 머리글 높이가 바뀌면 브라우저가 위치를 스스로 옮기고 입력 없는 scroll 이벤트를 냅니다. 처음 적었던 "불러오는 중 줄 교체 때문"이라는 설명은 확인하지 않은 추정이었습니다. 이제 jump를 적용할 때 그 스크롤 영역의 앵커링을 끄고 휠·터치·키·포인터 입력이 있으면 다시 켜며, 이 입력만 jump를 끝냅니다. 새 검사는 머리글 아래 ±2px를 확인합니다.
- 리뷰 반영(성능·요청): 붙인 달마다 조회가 따로 있어 팀 변경 알림마다 붙인 달을 모두 다시 읽습니다(보통 2~3개, 멀리 스크롤했으면 12개월 상한까지). 1차 리뷰 뒤 화면에 보이는 달만 다시 읽도록 바꿨다가 2차 리뷰에서 되돌렸습니다. 보이는 달이 바뀔 때마다 조회 목록이 바뀌어 진행 중인 조회를 모두 끊고 다시 시작했고(응답이 400ms 늦으면 휠 스크롤 때 2~7월을 두 번씩 읽음), 달 경계를 넘는 일정은 화면 밖 달의 오래된 사본 때문에 지우거나 옮긴 뒤에도 화면에 남았습니다. 동시 조회 수 제한은 `useCalendarData` 구조에 새 대기열이 필요해 넣지 않았습니다. 3차 리뷰에서, 같은 알림이 팀 문맥을 다시 읽어 `members`가 새 배열이 되면 조회 목록이 다시 만들어져 진행 중인 조회를 모두 끊고 다시 보내는 것을 확인했습니다(조회 400ms·붙은 달 3개에서 알림 한 번에 6건 전송·3건 중단, `origin/main`도 2건·1건이었으나 이 변경으로 달 수만큼 늘어남). 조회 목록을 구성원 id(`memberKey`)에 묶어 알림 한 번에 달마다 한 번만 읽습니다. 지연 조회 검사에 팀 변경 알림 한 번이 달마다 한 번씩 읽고 끊긴 조회가 없는지 확인하는 단계를 더했습니다. 고치기 전 코드에서는 7건이 끊겨 실패합니다. 응답을 400ms 늦춘 상태에서 휠로 내리면 붙는 달을 한 번씩만 읽고 끊긴 조회가 없는지 확인하는 검사를 추가했습니다. 이 검사는 되돌리기 전 코드(`6cd94fc`)에서 Chromium·Firefox 모두 실패합니다. 숨긴 요일 일정 수는 일정 × 표시 주 × 요일을 날짜 계산과 함께 돌았습니다(12개월·일정 600개에서 계산당 약 45ms, 검색 입력마다 다시 계산). 이제 연속된 표시 주 범위로 일정 기간을 잘라 7일 이상이면 바로 보이는 일정으로 보고, 아니면 그 날들의 요일만 확인합니다.
- 기존 검사 수정: 달을 이어 붙이므로 `.calendar-week-row` 개수 대신 선택한 달의 주가 앞에 오는지를 봅니다. 월간 진입이 오늘로 바뀌어 팀 월간 검사는 보기를 먼저 바꾼 뒤 10월을 고릅니다. 주간 업무 검사는 마지막 줄 대신 다음 달의 마지막 주를 고정하고, 그 주를 포함한 조회만 셉니다. 다음 달 이동 뒤 1월 첫 주는 첫 줄 대신 머리글 바로 아래(±2px)에 있는지 확인합니다. `calendar-tags.spec.ts`의 팀 월간 드래그는 오늘 주가 머리글 바로 아래(드래그 자동 스크롤 영역)에 놓여 한 주 위로 떨어졌으므로 드래그 전에 목록 맨 위로 스크롤합니다. 같은 파일의 재조회 없음 검사 3곳은 오늘이 든 구간의 조회만 셉니다. Firefox에서 스크롤로 붙은 2027년 2·3월 조회가 섞여 실패했기 때문입니다. `secret-calendar.spec.ts`의 시크릿 순서 검사는 새로고침 전에 진행 중인 캘린더 조회가 끝나기를 기다립니다. 이 검사는 API로 일정을 만들어 팀 변경 알림을 일으키고(화면에서 직접 고친 내용은 같은 클라이언트의 알림이라 다시 읽지 않음), 그 알림에 붙어 있는 달을 모두 다시 읽는 중에 새로고침합니다. WebKit은 새로고침에 끊긴 조회를 페이지 오류로 보고해 8회 반복 중 4회 실패했습니다(`origin/main`에서는 8회 모두 통과, 고친 뒤 10회 모두 통과).
- 검증: 고정 시계를 쓰는 `tests/browser/calendar/calendar-month-scroll.spec.ts` 6건을 추가했습니다. 두 월간 보기의 처음 열기·보기 전환·다시 열기(머리글 아래 ±2px), 다음 달 이어 붙이기와 경계 표시, 달별 조회 구간, 기간 선택 따라가기, 붙인 달 일정 열기를 확인합니다. 위로 스크롤 시 이전 달을 붙이지 않음, 이전 달·다음 달·오늘, 붙일 달의 실패 뒤 그 달만 다시 읽기, 구성원 변경 시 늦은 응답 무시도 확인합니다. 12개월 상한의 안내와 그 뒤 다음 달의 다시 그리기, 응답을 400ms 늦춰도 휠로 내리면 붙는 달을 한 번씩만 읽고 끊긴 조회가 없는지, 휴대폰 폭과 2100년 12월에서 멈춤도 확인합니다. 기준선으로 `origin/main`(`098c213`)의 같은 캘린더·모바일 검사는 Chromium 143건이 모두 통과했습니다. 2차 리뷰 반영 뒤 최종 코드에서 `E2E_PORT=4356 npx playwright test tests/browser/calendar/ tests/browser/platform/mobile.spec.ts`는 Chromium 149건 통과, Firefox·WebKit 290건 통과·8건 skip(Chromium 전용 검사)이었습니다. 새 검사를 세 브라우저에서 `--repeat-each=3`으로 돌려 54건이 통과했습니다. 3차 리뷰 반영(`f3ed0a4`) 뒤에는 같은 캘린더·모바일 검사 Chromium 149건과 새 검사의 Firefox·WebKit `--repeat-each=2` 24건이 통과했습니다. `npm run check:structure`(오류 0), `npm run check:architecture`(위반 0), `npm run build`, `npm run build:edge`, 변경한 코드·검사 파일의 Prettier 검사도 통과했습니다. 서버·공용 모듈을 바꾸지 않아 Node/PG 검사(`npm test`)와 전체 브라우저 검사는 실행하지 않았습니다. 실제 휴대폰·트랙패드 관성 스크롤은 확인하지 못했습니다.
- 통합 검증 반영(2026-11-13): 전체 Node 검사에서 `tests/site/frontend-query.test.mjs`의 `useCalendarData` 검사 2건이 새 import(`shared/calendar/calendar-layout.js`)를 data URL에서 풀지 못해 실패했습니다. 검사의 import 치환에 이 경로를 추가했고 `node --test tests/site/frontend-query.test.mjs` 6건이 통과합니다. 앱 코드 변경은 없습니다.
- CodeRabbit 반영(PR #143): ① 구간을 넘는 일정은 `revision`이 높은 사본을, 배치는 범위 순서상 뒤 구간의 것을 골라, 다른 시각에 읽은 두 구간이 다르면 오래된 일정이나 다른 응답의 배치가 붙을 수 있었습니다. 일정 `revision`은 일정 문서 저장의 충돌 검사용(`expectedRevision`)이라 날짜·제목·태그 변경으로 올라가지 않고, 서버에서 올리면 동시에 연 문서 저장이 409로 막히므로 서버는 바꾸지 않았습니다. 대신 `useCalendarData`가 구간마다 조회가 끝난 순서(`order`)를 기록하고, 먼저 끝난 조회부터 덮어써 일정과 배치를 가장 나중에 읽은 구간에서 함께 가져옵니다. ② 12번째 달을 붙여 `full`이 된 직후 그 달을 불러오는 동안 다음 달로 옮기면, 목록 끝에 막혀 덜 옮겨진 jump를 `full`이라는 이유로 지워 그 달이 그려진 뒤에도 위에 맞추지 않았습니다. `full`로 끝내는 것은 마지막 구간까지 그려졌을 때만으로 바꿨습니다. `frontend-query.test.mjs`에 늦게 읽은 앞 구간의 일정·배치가 이기는 검사를, `calendar-month-scroll.spec.ts`에 2027년 10월(12번째 달) 조회를 붙잡은 채 8월→9월→10월로 옮긴 뒤 풀면 2027-09-26 주가 머리글 아래로 오는 검사를 더했고, 두 검사 모두 수정 전 코드에서 실패함을 확인했습니다. 수정 후 Node `frontend-query` 7건, Chromium `tests/browser/calendar/` 125건, Firefox·WebKit `calendar-month-scroll.spec.ts` 14건이 모두 통과했습니다.

## 2026-11-12 — 충돌 보관함 덮어쓰기가 충돌 수를 늘리던 문제

- 사용자 보고(2026-11-12, 개발 사내 서버): 공유 충돌 보관함에서 전체 선택 후 **나중에 수정으로 덮어쓰기**를 할 때마다 충돌 수가 줄지 않고 늘었습니다(1→2→4→6→8).
- 원인: 처음 충돌(`6c07c540`, 11-08)은 두 사이트가 1분 간격으로 같은 이름 "2026-11-08의 사본 (2)"의 사본을 따로 만든 것이었습니다. 나중 사본과 문서 11개, 모두 12건의 변경이 `Duplicate name`으로 보관됐습니다. 덮어쓰기 해결 명령은 같은 이름의 사본을 다시 만들므로 게시되면 또 `Duplicate name`으로 보관됩니다. reducer는 충돌로 끝난 명령의 `resolves`를 반영하지 않습니다(`reducer.mjs`의 `else if (op.resolves)`). 그래서 원래 충돌은 열린 채 남고 해결 명령이 새 충돌로 더해졌습니다. 중복 해결 검사(`resolvesAny`)는 게시 전 명령만 보므로 게시 뒤에는 같은 충돌을 다시 해결할 수 있었습니다. 외부 서버는 공유본만으로 다시 충돌하는 해결을 거절하고 있었지만, 사내 서버는 `project()`로 미리 계산한 결과를 검사하지 않고 저장했습니다. 경쟁 상황 테스트 4건도 이렇게 보류되는 해결이 저장되는 것을 기대하고 있었습니다.
- 수정: 두 서버 모두 해결 명령을 미전송 명령(P) 뒤에 적용해 보고, 다시 충돌하면 저장하지 않고 409로 거절합니다. 응답에는 `details: { code: "resolution-rejected", reason }`을 담습니다(`shared/sync/conflict-origin.js` `resolutionRejected`). 사내는 `project()`가 `reasons`를 함께 돌려주고, 백그라운드 스레드가 오류 `details`를 넘깁니다. 외부는 공유본만이 아니라 P 뒤의 결과로 판정하고 같은 문구를 씁니다. 충돌 보관함은 이 코드를 받으면 줄에 **덮어쓰기 불가**(직접 고친 경우 **고친 내용 충돌**) 표시를 붙입니다. 펼친 영역에는 이유와 정리 순서(사라질 나중에 수정 확인 → 복사 → 먼저 수정으로 유지)를 보여 주고, 먼저 수정으로 유지 버튼을 강조합니다. 이름이 겹친 경우에는 직접 고치기로 이름을 바꾸는 방법도 안내합니다. 일괄 해결 결과는 거절된 개수를 따로 알리고, 거절된 충돌은 선택된 채 남깁니다. `Duplicate name` 사유도 한국어로 표시합니다. reducer·명령·저장 형식은 바꾸지 않았고, 두 서버의 배포 순서는 상관없습니다.
- 남는 한계: 저장한 뒤 게시하기 전에 상대 명령이 먼저 공유되어 부딪히는 경우는 미리 알 수 없습니다. 이때는 새 충돌이 하나 생기고, 같은 해결을 다시 고르면 거절됩니다.
- 검증: `tests/sync/integration/sync-resolve.test.mjs` 13건이 통과했습니다. 보고 사례처럼 같은 이름의 사본을 문서와 함께 만든 충돌을 재현합니다. 덮어쓰기를 두 번 거절해도 충돌 수가 그대로이고 사본·문서가 생기지 않는지 확인합니다. 그 뒤 먼저 수정으로 유지하면 나중 사본과 문서가 버려지고, 직접 고치기로 이름을 바꾸면 사본과 문서가 함께 남는지 확인합니다. 태그 이름 중복, 경쟁 상황 4건(거절 후 P·충돌 유지, 먼저 수정으로 유지는 해결)도 확인합니다. `TEST_PG_BIN=/opt/homebrew/Cellar/postgresql@17/17.11_1/bin`으로 실행한 `tests/sync/protocol/sync-protocol-v2.test.mjs`의 외부 해결 검사 3건도 통과했습니다. 외부 서버가 같은 이름의 사본 이름 변경을 `details`와 함께 거절하고 직접 고친 이름은 받는지 확인합니다. 공유본에는 없고 미전송 명령만 먼저 쓴 이름도 거절하며 P를 그대로 두는지 확인합니다. 이 검사는 공유본만 보던 이전 판정에서는 실패합니다. `tests/browser/sync/data-sync.spec.ts`의 충돌 보관함 검사 18건은 세 브라우저에서 통과했습니다. 일괄 덮어쓰기 거절 안내, 덮어쓰기 불가 표시, 선택 유지, 펼친 뒤 안내와 나중에 수정 비교, 강조된 먼저 수정으로 유지로 해결되는지를 확인합니다. 같은 PostgreSQL로 실행한 전체 Node 테스트 788건이 실패 0·skip 0으로 통과했습니다(`b5dd57d`). 처음 전체 실행에서는 `project()`의 빈 P 반환값에 `reasons`를 더한 것이 기존 형태 검사에 걸려, 빈 P 반환값을 원래대로 되돌렸습니다. 프런트엔드·Edge 빌드, 변경 코드 Prettier, `git diff --check`도 통과했습니다.

## 2026-11-12 — 모바일 일정 제목 칸이 옮긴 커서를 따라가지 않던 문제

- 사용자 보고(2026-11-12, 아이폰): 일정 상세의 긴 제목은 앞부터 보이지만, 고치려고 커서를 뒤쪽으로 옮겨도 제목 칸의 글자가 따라 움직이지 않고 글자를 입력하거나 지워야 커서 위치로 이동했습니다.
- 원인: iOS는 돋보기·스페이스바 트랙패드로 옮긴 커서를 따라 한 줄 입력칸을 가로로 스크롤하지 않고, 내용이 바뀔 때만 커서 위치로 맞춥니다. #125에서 제목을 열 때 포커스하지 않고 앞부터 보이게 한 뒤 손으로 커서를 옮기는 경우가 많아져 드러났습니다.
- 수정: `src/ui/revealInputCaret.ts`를 추가했습니다. 제목 칸에 포커스가 있을 때 문서의 `selectionchange`마다 커서(선택 끝, 뒤로 선택이면 시작)까지의 글자 폭을 캔버스 `measureText`로 재고, 칸 밖이면 여백 8px을 두고 `scrollLeft`를 맞춥니다. 일정·시크릿 일정 제목 칸에 ref 콜백(`revealCaretOnSelection`, React 19 ref 정리 함수)으로 붙였습니다. React `onSelect`는 Chromium·WebKit 모바일 에뮬레이션에서 이 경우 호출되지 않아 쓰지 않았습니다. 편집을 마치면 앞부터 보이는 #125 동작은 그대로입니다. DB·저장 형식 변경은 없습니다.
- 검증: 360px에서 커서를 끝·처음으로 옮긴 뒤 엔진이 스스로 맞춘 스크롤을 되돌려도 커서 변경만으로 끝·처음이 보이는지 확인하는 검사를 모바일 브라우저 검사에 추가했습니다. 수정 전 코드에서는 Chromium·WebKit에서 실패합니다(Firefox는 자체적으로 따라감). 실제 아이폰의 커서 이동은 실기기 확인이 필요합니다.

## 2026-11-12 — 업무 표시 칸은 해제한 뒤에만 다시 칠하기

- 사용자 요청(2026-11-12): 업무 색으로 칠한 곳은 바로 다른 색으로 칠하지 못하게 하고, 업무 색을 한 번 더 눌러 해제한 뒤에 칠할 수 있게 해 달라는 요청이었습니다. 업무 색이 칠해진 곳에서는 배경색 아이콘을 비활성화해 달라고 했습니다.
- 수정: `useSheetCellCommands.markedWorkColors`가 서식 적용과 같은 범위(`rangesOf`, 숨김 전 행·열 순서)에서 업무 표시 칸(유효 서식 `work: true`이고 현재 업무 색인 칸)의 색을 모읍니다. App은 선택·업무·열·업무 색상이 바뀔 때만 다시 계산해(`useMemo`) `Toolbar`의 `markedWorkColors`로 넘깁니다. 값이 있으면 **배경색** 버튼과 그 밖의 업무 칩을 비활성화하고, 해당 색의 칩은 눌린 상태(`aria-pressed`)로 다시 누르면 `{backgroundColor: null, work: false}`를 적용해 해제합니다. 이어받은 행·열 업무 표시도 그 칸에서 끊습니다. 초점 칸이 아니라 선택 범위 전체를 보므로 업무 표시 칸이 섞인 범위도 막습니다. 툴팁으로 해제 방법을 안내하고(`ColorMenu`의 `tooltip`), `applyToolbarStyle`도 같은 조건의 칠하기를 한 번 더 막습니다.
- 정리: 툴바에서 업무 표시 칸을 덮을 수 없게 되어 #122의 "업무 표시 N칸이 해제되어 집계에서 빠집니다" 알림과 계산(`plainFillEffect`의 `released`)을 없애고, 바뀌는 칸 여부만 보는 `plainFillChanges`로 바꿨습니다. 업무 색과 같은 일반 배경색 안내(**업무 표시로 바꾸기**)는 유지합니다. 서식 복사·붙여넣기 경로는 바꾸지 않았고 DB·저장 형식 변경은 없습니다(`work: false`와 `null` 배경은 기존 계약).
- 성능: 6만 칸(1,000업무×60열) 전체 선택을 Node에서 `cell()`로 훑는 데 약 10~16ms였습니다. 일반적인 선택은 몇 칸입니다.
- 검증: 업무 표시 칸에서 배경색·다른 칩 비활성과 툴팁, 섞인 범위의 비활성, 칩으로 해제 뒤 배경색 사용과 실행취소 복원, 행·열에서 이어받은 표시의 칸 단위 해제, 표시가 걸친 열 선택에서 첫 클릭 해제·두 번째 클릭 열 전체 표시를 확인하도록 인사이트 브라우저 검사를 고쳤습니다.

## 2026-11-12 — PR #122~#131 main 병합

- 병합 순서: #122 → #123 → #124 → #125 → #126 → #127 → #128 → #129 → #130 → #131. 두 번째부터는 각 브랜치에 main을 병합(`Merge main into …`)한 뒤 PR을 merge commit으로 병합했습니다. 모든 PR이 이 문서의 같은 위치에 기록을 더해 충돌했고, 나중에 병합한 PR의 기록을 위에 두었습니다.
- #123 ↔ #122: `Toolbar.tsx` import가 충돌했습니다. 업무 표시가 별도 칩 묶음으로 옮겨져 `.work-mark-group`에 `toolbar-core`를 붙여 휴대폰의 접힌 도구 줄에도 업무 표시 칩이 보이게 했습니다.
- #124 ↔ #123: 사용 안내의 모바일 문단을 합쳤습니다(행 번호·열 머리글 다시 탭 메뉴와 핵심 도구 줄 설명을 모두 유지).
- #127 ↔ #126: `mobile.spec.ts`의 년월·아바타 한 줄 검사와 일정 추가 간격 검사를 모두 남겼습니다.
- #126: 병합 전 CodeRabbit 지적 1건(좁은 화면에서 동기화 단계 전체 문구를 툴팁으로 볼 수 없음)을 반영했습니다.
- 검증(병합 전 통합 트리, 최종 main `0c08aa3`와 파일 차이 없음): `check:structure`·`check:architecture` 통과, Node/PG 783건 모두 통과, `build`·`build:edge` 성공. 브라우저는 변경된 spec 5개와 `test:e2e:core`·서식 메모·공통 서식·시크릿 캘린더 spec(총 16개)을 Chromium·Firefox·WebKit에서 실행해 666건 중 658건 통과, 6건 skip, WebKit 2건 실패(`selection-copy-undo.spec.ts:451`, `sheet-format-memo.spec.ts:552`)였습니다. 두 건은 단독 재실행에서 통과해 장시간 실행 부하로 판단했습니다. 전체 `test:e2e`는 실행하지 않았습니다.
- 제외: #110(리치 문서의 파일 경로 링크 허용)은 그 뒤 main에서 바뀐 `safeDocumentLink` 링크 검증과 충돌해 이번에 병합하지 않았습니다.

## 2026-11-12 — 새 탭 전체 페이지가 첫 문서로 열리던 문제와 전체 페이지 단축키

- 사용자 보고(2026-11-12): 업무 상세에서 두 번째 문서를 보다가 전체 페이지 보기를 새 창으로 열면 첫 번째 문서가 열렸습니다. 전체 페이지 보기 단축키도 요청했습니다.
- 원인: 새 탭 주소(`documentFullPageUrl`, `/links/…?view=full`)가 업무만 가리켜, 새 탭의 업무 상세가 저장된 순서의 첫 문서를 골랐습니다.
- 수정: 업무 상세(`RowPanel`)가 `onDocumentSelected`로 지금 문서를 기억하고, 새 탭 주소에 `document=<문서 ID>`를 더합니다. 앱은 링크 주소를 정리하기 전에 이 값을 읽어 `DocumentLinkPanel` → `RowPanel`/`StandaloneRowPanel` → `TaskDetailContent`의 기존 `initialDocumentId`로 그 탭을 엽니다(원본·사본 업무). 복사·저장하는 문서 링크에는 이 값을 넣지 않습니다.
- 단축키: `DocumentFullPageButton`이 자신이 있는 대화상자(업무·일정 상세) 또는 꼬리 메모 카드 안의 **⌘/Ctrl+Shift+Enter**를 캡처 단계에서 받아 편집기의 줄바꿈 전에 전체 페이지를 바꿉니다. 조합 입력 중에는 무시합니다. 툴팁과 `aria-keyshortcuts`에 단축키를 표시합니다.
- 검증: 두 문서 업무에서 둘째 탭을 보다 ⌘/Ctrl+클릭으로 연 새 탭이 둘째 탭·본문을 여는지(수정 전 Chromium 실패), 편집 중 단축키가 줄을 늘리지 않고 전체 페이지를 열고 닫는지 확인하는 브라우저 검사를 추가했고, 바뀐 툴팁 기대값을 고쳤습니다. DB·저장 형식 변경은 없습니다.

## 2026-11-12 — 모바일 작업명의 빈 문서 아이콘 숨김

- 사용자 요청(2026-11-12): 모바일에서 작업 열 오른쪽에 모든 업무의 문서 아이콘이 붙어 있어, 문서가 실제로 있는 업무에만 아이콘을 표시해 달라는 요청이었습니다.
- 원인: 2026-11-05 모바일 지원(`b80e775`)에서 마우스를 올릴 수 없는 휴대폰을 위해 700px 이하의 빈 문서 아이콘(`.task-document-indicator.is-empty`)을 항상 0.65 밝기로 보이게 했습니다.
- 수정: 이 모바일 전용 규칙을 없애 데스크톱과 같이 문서가 있는 업무에만 아이콘을 표시합니다. 문서가 없는 업무는 작업명 칸을 선택(탭)했을 때 기존 선택 셀 규칙으로 흐린 아이콘이 나타나 눌러서 업무 상세를 열 수 있고, 행 메뉴의 **업무 상세**도 그대로입니다.
- 검증: 휴대폰 폭에서 문서가 있는 업무는 아이콘이 보이고 없는 업무는 숨으며, 작업명 칸을 탭하면 흐린 아이콘으로 업무 상세를 여는지 확인하는 모바일 검사를 추가했습니다.

## 2026-11-12 — 동기화 자리표시 계정이 캘린더 팀원으로 보이던 문제

- 사용자 보고(2026-11-12, 사내 운영): 캘린더 개인 월간 보기·팀 주간 일정 보기에 "외부 동기화"라는 직원이 갑자기 나타났습니다.
- 원인: #94(2026-11-07, release-2026-11-10부터 포함)는 작성자 정보가 없는 받은 문서(업무 문서·메모·일정 문서·사본 문서)의 작성자 FK를 팀마다 하나인 자리표시 계정 `외부 동기화`(`syncActorId`, `password '!'`, `active 0`)로 채우고, 이 계정을 `sync_person_refs`에도 등록합니다. 사내 캘린더 팀원 목록(`getTeam`)은 외부에만 있는 팀원도 보이도록 활성 팀원과 `sync_person_refs`의 사람을 모두 반환해, 외부 문서 변경을 처음 받은 뒤부터 이 계정이 팀원처럼 표시됐습니다. 사람 정보 없이 참조만 받아 ID를 이름으로 둔 자리표시도 같은 경로로 ID가 그대로 보일 수 있었습니다. 시스템 관리자 사용자 목록과 팀장의 기존 사용자 추가 후보(`SELECT * FROM users`)에도 비활성 사용자로 섞였습니다. 외부 서버의 캘린더 팀원 목록은 실제 구성원만 반환해(#62) 해당하지 않습니다.
- 수정: 사내 캘린더 팀원 목록에서 팀의 `syncActorId`와 ID 이름 자리표시(`password '!'`이고 이름이 ID인 행)를 제외합니다. 사람 정보가 온 외부 팀원은 그대로 보입니다. 시스템 관리자 사용자 목록·팀 구성원 화면의 사용자 후보에서도 모든 팀의 `syncActorId`와 ID 이름 자리표시를 제외합니다. 문서 기록이 참조하므로 계정 행은 지우지 않으며, DB 스키마·저장 형식·동기화 형식 변경은 없습니다.
- 검증: 자리표시 두 종류와 외부 팀원을 만든 뒤 캘린더 팀원·관리자 사용자 목록·팀 구성원 후보에서 자리표시만 빠지고 외부 팀원은 남는지, 계정 행은 유지되는지 확인하는 Node 검사를 추가했습니다(수정 전 실패).

## 2026-11-12 — 문서 브라우저 범위·묶음 선택 순서

- 사용자 요청(2026-11-12): 문서 브라우저의 묶음 보기 설정과 원본·사본 선택 옵션의 위치를 바꿔 달라는 요청이었습니다. 필터 줄을 **원본·사본 범위 → 묶음 보기 → 작업 이름 검색** 순서로 바꿨습니다. 사용 안내의 "범위와 속성별 묶음" 설명 순서와도 맞습니다. 각 선택의 폭·동작·저장 방식과 좁은 화면의 두 칸 배치는 그대로입니다.
- 검증: 범위 선택이 묶음 보기의 왼쪽에 있는지 문서 브라우저 검사에 추가했습니다.

## 2026-11-12 — 일정 추가 창 간격 통일

- 사용자 요청(2026-11-12, 아이폰): 일정 추가 창의 시크릿 일정 토글, 그 아래 태그, 그 아래 버튼 간격을 일정하게 맞춰 달라는 요청이었습니다.
- 원인: 토글(`label.switch-field`)에 대화상자 폼 공통 `margin-bottom: 17px`이, 태그 선택에 `margin-top: 12px`이 겹쳐 토글과 태그 사이가 약 29px였습니다. 반면 태그와 버튼 사이는 모바일에서 안내 문구가 숨겨져 여백이 거의 없었습니다.
- 수정: `.calendar-create-form`을 세로 flex(`gap: 16px`)로 바꾸고 자식 여백을 없애 날짜·제목·시크릿·태그·(안내)·버튼 사이를 같은 간격으로 둡니다. 토글과 버튼은 왼쪽 정렬 너비를 유지합니다. 데스크톱의 안내 문구도 같은 간격을 사용합니다.
- 검증: 모바일·데스크톱 폭에서 제목·시크릿·태그·(안내)·버튼 사이 간격이 같은지 확인하는 브라우저 검사를 추가했습니다(수정 전 Chromium 실패, 차이 12px).

## 2026-11-12 — 모바일 상단 동기화 표시와 캘린더 년월·아바타 한 줄 배치

- 사용자 요청(2026-11-12, 아이폰 캘린더 화면): 모바일에서 상단 팀 선택 영역을 줄이고 동기화 표시를 외부·Git·내부로 짧게 해 한 줄로 보여 달라는 요청이었습니다. 년월 선택과 팀원 아바타도 한 줄에 두고 팀원이 많을 때만 지금처럼 다음 줄로 넘기게 해 달라고 했습니다.
- 동기화 표시: 720px 이하에서 세 단계를 모두 다음 줄(`flex-basis: 100%`)로 보내던 규칙을 없앴습니다. 각 단계에 `data-short`(외부·Git·내부)를 두고, 좁은 화면에서는 전체 문구를 화면 낭독기용으로만 남긴 채 `::after { content: attr(data-short) / "" }`로 짧은 이름을 보여 줍니다. `textContent`와 접근성 이름, 툴팁의 전체 시각은 그대로입니다. 장애·중단 표시와 충돌 보관함 버튼은 줄이지 않습니다.
- 한 줄 배치: 360px 연간 화면에서는 팀 선택·화면 이동·동기화·변경 이력/설정·계정을 합치면 폭을 넘었습니다(약 388px > 350px). 동기화 표시가 있을 때만 상단 간격 4px, 아이콘 버튼 좌우 여백 5px, 캘린더 버튼 여백, 팀 선택 최소 폭 64px로 줄이고 계정 메뉴의 펼침 화살표를 숨겼습니다. 들어가지 않으면 기존처럼 줄을 바꿉니다.
- 캘린더 년월·아바타: 700px 이하의 `.calendar-owner-list`를 `flex: 1 1 100%`에서 `flex: 0 1 auto`·`max-width: 100%`로 바꿔, 년월 선택 옆에 들어가면 같은 줄에 두고 들어가지 않을 때만 다음 줄에서 좌우로 넘겨 봅니다. 360px에서는 5명이 들어가지 않아 다음 줄로 넘깁니다. WebKit(아이폰)은 년월 `select`의 기본 위아래 화살표가 넓어 390px에서도 5명이 들어가지 않았습니다. 700px 이하에서는 기본 모양을 끄고 앱의 선택 상자와 같은 작은 아래 화살표로 맞춰 엔진 간 폭을 같게 했습니다.
- 검증: 360·390·430px의 연간·캘린더 화면에서 짧은 이름 표시와 전체 문구 유지, 동기화 태그가 팀 선택과 같은 줄이고 상단이 한 줄이며 가로 넘침이 없는지, 데스크톱에서는 전체 문구를 보이는지 확인하는 검사를 추가했습니다. 5명은 390·430px에서 년월 선택 옆 한 줄, 15명은 다음 줄에서 좌우 스크롤하는지 확인합니다. DB·저장 형식 변경은 없습니다.
- CodeRabbit 리뷰(PR #126) 반영: 좁은 화면에서는 단계 문구가 짧은 이름만 보이는데 상위 툴팁(`title`)에는 저장 위치별 시각만 있어 `Git 대기 3` 같은 대기 건수나 저장 중·실패 상태를 툴팁으로 볼 수 없었습니다. 단계마다 `title`을 두면 데스크톱에서 단계 위에 마우스를 올릴 때 상세 시각 툴팁이 가려지므로, 세 단계의 전체 문구를 ` · `로 이어 상세 툴팁 첫 줄에 넣었습니다. 장애·중단 표시는 기존 툴팁을 그대로 씁니다. 휴대폰 폭 검사에서 툴팁 첫 줄을 확인합니다.

## 2026-11-12 — 모바일 일정 상세의 긴 제목과 날짜 칸

- 사용자 보고(2026-11-12, 아이폰): 일정 상세에서 긴 제목이 앞이 아니라 뒷부분부터 보였고, 시작일·종료일 칸이 여전히 겹쳐 보였습니다(종료일 칸은 화면 밖까지 넘침).
- 제목 원인: `Modal`은 `showModal()` 뒤 닫기 버튼으로 포커스를 옮기는데, `showModal()`이 autofocus 대상이 없으면 먼저 첫 입력칸인 일정 제목에 포커스합니다. 이때 커서가 값 끝에 있어 입력칸이 글자 끝으로 스크롤되고, 포커스가 떠나도 위치가 남았습니다. Firefox에서 같은 현상(scrollLeft 250)을 재현했습니다.
- 수정: `Modal`이 처음 포커스할 대상(`initialFocus` 또는 닫기 버튼)에 `showModal()` 동안만 `autofocus`를 붙여 제목 입력칸을 거치지 않게 했습니다. 모든 대화상자에 같은 기준을 적용하며 최종 포커스 대상은 바뀌지 않습니다. iOS 대비로 일정·시크릿 일정 제목 입력칸은 포커스가 떠날 때 앞부분(`scrollLeft = 0`)으로 되돌립니다.
- 날짜 칸 원인: iOS의 기본 날짜 입력칸은 최소 폭이 고정되어 `width: 100%`·`min-width: 0`을 넘습니다. iOS WebKit(`@supports (-webkit-touch-callout: none)`)에서만 일정 기간 칸의 기본 모양(`appearance`)을 끄고 날짜를 왼쪽부터 표시합니다. 날짜 선택기는 그대로 열립니다.
- 검증: 360·390·430px에서 긴 제목 입력칸이 포커스 없이 앞부터 보이고(scrollLeft 0), 시작일·종료일 칸이 각 칸과 화면 안에 있으며 겹치지 않는지 확인하는 모바일 브라우저 검사를 추가했습니다(수정 전 Firefox 실패, 수정 후 3개 엔진 통과). iOS 날짜 칸 모양은 로컬 브라우저로 재현할 수 없어 실제 아이폰 확인이 남아 있습니다.

## 2026-11-12 — 모바일 행 번호·열 머리글 메뉴를 다시 탭해 열기

- 사용자 보고(2026-11-12): 모바일에서 첫 열(행 번호)의 메뉴는 길게 눌러야 열리는데 복사 기능이 함께 동작해 불편하니, 책임자 선택처럼 한 번 누르고 다시 누르면 메뉴가 나타나게 하고 열 머리글도 같게 해 달라는 요청이었습니다.
- 원인: 셀(`.sheet-cell`)과 달리 행 번호·열 머리글에는 `user-select: none`이 없어, 길게 누르면 기기(안드로이드 등)가 머리글 글자를 선택하고 복사 메뉴를 함께 띄울 수 있었습니다. 또 메뉴(`GridHeaderMenu`)는 손가락 위치에 열리므로 손을 뗄 때의 클릭이 메뉴 항목에 닿을 수 있었습니다.
- 수정: 터치의 행·열 머리글 탭(`useGridSelection.startHeaderSelection`)은 이미 선택한 같은 종류의 행·열이면 메뉴를 열고, 아니면 기존처럼 선택합니다. 셀의 탭-다시 탭 편집과 같은 판정 흐름이며 길게 누르기도 유지합니다. 터치 기기(`hover: none`, `pointer: coarse`)의 행 번호·열 머리글에 `user-select: none`을 더했습니다. `GridHeaderMenu`는 메뉴 안에서 누름(pointerdown) 없이 도착한 마우스·터치 클릭(`detail` > 0)을 실행하지 않습니다. 키보드 실행(`detail` 0)과 메뉴 안에서 직접 누른 항목은 그대로입니다. 캘린더·필터 조건의 같은 메뉴에도 적용됩니다. DB·저장 형식 변경은 없습니다.
- 검증: 행 번호·열 머리글의 첫 탭은 선택만 하고 다시 탭하면 각 메뉴가 열리는지, 눌림 없이 도착한 클릭이 첫 항목을 실행하지 않는지, 메뉴에서 직접 탭한 **아래에 삽입**은 실행되는지 확인하는 모바일 브라우저 검사를 추가했습니다.
- CodeRabbit 리뷰(PR #124) 반영: 일정 메뉴는 같은 일정 카드를 기준(anchor)으로 다시 열면 메뉴를 닫지 않고 같은 인스턴스에서 위치만 바꿔, 앞서 메뉴 안을 누른 기록이 남아 다시 연 뒤의 손 떼기 클릭이 항목을 실행할 수 있었습니다. 메뉴 밖(기준 요소 포함)을 누르면 기록을 지웁니다. 메뉴 안을 누른 뒤 같은 일정을 다시 길게 눌러 열고 눌림 없이 도착한 클릭이 **일정 복제**를 실행하지 않는지 검사를 추가했습니다(수정 전 실패). 실제 휴대폰의 기기 복사 메뉴는 로컬 브라우저로 재현할 수 없어 기기 확인이 남아 있습니다.

## 2026-11-12 — 모바일 셀 서식 도구 줄

- 사용자 요청(2026-11-12): 모바일 상단 도구 줄에 실행취소·재실행 말고는 모두 숨겨져 있는데, 공간이 남으니 핵심 도구 몇 가지를 배치하고 ⋯ 버튼으로 전체 도구를 고를 수 있게 해 달라는 요청이었습니다.
- 수정: 700px 이하에서 숨기던 `.toolbar-group` 규칙을, 핵심 묶음(`toolbar-core`: 실행취소·재실행, 굵게, 글자 색상·배경색·업무 표시)은 남기고 나머지와 같은 묶음 안의 기울임·밑줄·취소선(`toolbar-extra`)만 숨기는 방식으로 바꿨습니다. `Toolbar`에 **도구 더 보기**(`Ellipsis`, `aria-expanded`) 버튼을 더했습니다. 좁은 화면에서는 오른쪽 끝에 고정(`position: sticky`)되고 데스크톱·태블릿 폭에서는 숨깁니다. 펼치면 `.expanded`로 모든 묶음을 여러 줄(`flex-wrap`)로 보여 줍니다. 서식 복사는 터치 적용 흐름을 확인하지 않아 기존처럼 숨기고, 선택 범위 표시도 숨깁니다. 펼침 상태는 화면 안에서만 유지하며 저장하지 않습니다. DB·저장 형식 변경은 없습니다.
- 검증: 360·390·430px에서 핵심 도구가 화면 안에 보이고 나머지는 숨는지, 펼치면 전체 도구가 가로 넘침 없이 보이고 접으면 다시 숨는지, 탭으로 굵게가 저장되는지, 데스크톱에서는 더 보기 버튼 없이 전체 도구가 보이는지 확인하는 모바일 브라우저 검사를 추가했습니다.
- CodeRabbit 리뷰(PR #123) 반영: 업무 색상(최대 20개)이 많으면 접힌 줄이 넘쳐 업무 버튼이 오른쪽 끝에 고정된 더 보기 버튼 아래로 지나갈 수 있었습니다. 앞쪽 핵심 도구는 그대로 두고 업무 버튼은 가로로 넘겨 보며, `scroll-padding-inline-end`로 넘겨 본 버튼이 더 보기 버튼에 가리지 않게 했습니다. 펼친 상태에서는 묶음 안에서도 줄을 바꿔 업무 버튼이 많아도 가로로 넘치지 않습니다. 업무 색상 12개·360px에서 핵심 도구·더 보기 버튼 위치, 마지막 업무 버튼이 가리지 않는지, 펼쳤을 때 넘치지 않는지 검사를 추가했습니다.
- PR #122와 병합: 업무 표시 버튼이 별도 칩 묶음(`.work-mark-group`)으로 옮겨져, 이 묶음에도 `toolbar-core`를 붙여 휴대폰의 접힌 도구 줄에 업무 표시 칩이 계속 보이게 했습니다. 가방 아이콘(`BriefcaseBusiness`) 대신 #122의 `Tag` 칩을 사용합니다.

## 2026-11-12 — 업무 표시와 일반 배경색 실수 방지

- 사용자 요청(2026-11-12): 업무 색상으로 칠하려다 일반 배경색으로 칠하는 실수가 있어 방지책이 필요하다는 요청이었습니다. 툴바에서 배경색 버튼과 업무 표시 버튼이 같은 모양(아이콘+얇은 색 막대)으로 붙어 있었습니다. 배경색 버튼의 색 막대가 선택 셀의 배경색을 보여 업무색 셀에서는 두 버튼이 같아 보였습니다. 업무색과 같은 HEX의 일반 채우기는 겉모양이 같아 집계에서 빠진 것을 알 수 없었습니다.
- 사용자가 고른 방안(A+B): 같은 HEX 자동 업무 표시(11-09 결정 변경)와 셀 모서리 표식은 택하지 않았습니다. 아이콘을 직관적으로 바꾸고 색이 드러나게 해 달라는 추가 요청을 반영했습니다.
- 툴바(B): 업무 표시 버튼을 별도 `toolbar-group`(`role=group`, "업무 표시")으로 분리했습니다. 가방 아이콘 대신 업무 색을 채운 둥근 칩에 `Tag` 아이콘과 업무 이름(최대 72px, 말줄임)을 표시합니다. 글자색은 기존 `inkFor`로 정합니다. 이름 없는 색은 원형 아이콘 칩이며, 적용 중인 색은 바깥 테두리로 표시합니다. 접근성 이름 `업무 표시: 이름`은 유지했습니다. 휴대폰 폭의 툴바는 기존처럼 첫 묶음만 표시합니다.
- 알림(A): 툴바의 일반 배경색만 대상입니다(`App.applyToolbarStyle`). 업무 색과 같은 HEX면 기존 `UndoToast`에 **업무 표시로 바꾸기**를 표시하고, 칠할 때의 선택 범위에 `{backgroundColor, work: true}`를 다시 적용합니다. 이를 위해 `applyStyle`에 대상 선택 인자와 성공 여부 반환을 추가했습니다. 다른 색으로 업무 표시 칸(유효 서식 `work: true`이고 현재 업무 색인 칸, 보이는 행·열 기준 `workMarkedCount`)을 덮으면 **실행취소**를 표시합니다. 업무 색상이 없는 팀에서는 알리지 않습니다. 셀 저장은 비동기라 칠하기 전 실행취소 기록(`before`)과 달라진 첫 기록을 알림에 묶고, 묶은 기록이 최신일 때만 유지합니다(행 삭제 알림과 같은 방식, 사본은 초안 기록). 서식 복사·붙여넣기·⌘/Ctrl+B 경로와 DB 스키마·저장 형식은 바꾸지 않았습니다.
- 검증: 칩 색·글자색·이름 표시, 같은 색 알림과 다른 칸 선택 뒤 업무 표시로 바꾸기, 업무 표시 해제 알림의 실행취소, 알림이 필요 없는 칠하기, 인사이트 집계를 확인하는 브라우저 검사를 추가했습니다.
- CodeRabbit 리뷰(PR #122) 반영: ① 같은 범위를 다시 칠한 뒤 남은 **업무 표시로 바꾸기**가 최신 색을 이전 업무 색으로 덮을 수 있었습니다. 두 알림 모두 칠하기로 생긴 실행취소 기록에 묶고 그 기록이 최신일 때만 유지하며, 바뀌는 칸이 없어 기록이 생기지 않는 칠하기는 알리지 않습니다(`plainFillEffect`). ② 저장 실패 뒤 입력을 버리면 기록에 묶이지 않은 알림이 나중의 무관한 변경에 묶일 수 있어, 버릴 때 함께 닫습니다. ③ 칠한 뒤 필터·정렬·기간이 바뀌면 보관한 선택이 다른 칸을 가리킬 수 있어 보기(`view`)가 바뀌면 알림을 닫습니다. 다시 칠한 뒤 안내가 사라지는지, 바뀌는 칸이 없으면 알리지 않는지 검사를 추가했습니다.

## 2026-11-11 — 아이폰 문서 편집 뒤 화면 확대 유지

- 사용자 보고(2026-11-11, 아이폰 Safari, 개발 외부): 작업 상세에서 문서를 작성하고 편집을 마치면 처음보다 살짝 확대된 채 좌우 끝이 잘렸습니다. iOS가 16px보다 작은 입력칸(15px 문서 본문)에 포커스할 때 화면을 확대하고 편집이 끝나도 되돌리지 않는 동작입니다.
- 수정: iOS WebKit에서만 viewport에 `maximum-scale=1`을 더해 자동 확대를 막습니다. iOS는 이 값이 있어도 손가락 확대를 허용하고, 안드로이드 등은 손가락 확대가 막히므로 적용하지 않습니다. 글자 크기 등 화면은 바꾸지 않았습니다.
- 같은 확인에서 나온 "모바일에서 문서 탭을 끌어 순서를 바꿀 수 없음"은 탭 메뉴의 왼쪽·오른쪽으로 이동으로 충분하다는 사용자 판단에 따라 변경하지 않았습니다. "오른쪽 주차로 옮긴 뒤 쓸어 올리면 왼쪽으로 붙음"은 #116 배포 뒤 다시 확인해 정상으로 확인됐습니다.
- 검증: iOS 감지를 대신한 상태에서만 `maximum-scale=1`이 붙고 기본 브라우저에는 붙지 않는 브라우저 검사를 추가했습니다. 모바일 spec 3개 엔진 48건 통과(Chromium 전용 터치 검사 skip 6). 실제 아이폰 확인이 남아 있습니다.

## 2026-11-11 — 문서 순서를 바꾼 뒤 맨 앞 탭을 먼저 열기

- 사용자 보고(2026-11-11): 첫 문서를 세 번째로 옮긴 뒤 작업 상세를 열면 맨 앞 탭이 아니라 원래 첫 문서(세 번째 탭)가 선택돼 있었습니다. `DocumentPanel`의 선택 초기값이 기본 문서 id `main`이라, 목록을 읽을 때 `main`이 어디에 있든 그대로 선택됐습니다.
- 수정: 선택 초기값을 비워 처음 읽을 때 저장된 순서의 첫 탭을 고르게 했습니다. 같은 조사에서 외부(PostgreSQL) 문서 브라우저가 업무별 문서를 entity key 순서로 돌려줘 작업 이름이 사용자 순서와 다른 첫 문서를 여는 차이를 찾아, 문서 목록과 같은 position 정렬(`byDocumentPosition`)을 적용했습니다. 저장 형식·API 변경은 없습니다.
- 검증: 순서를 바꾼 뒤 상세를 여는 브라우저 검사(수정 전 실패·수정 후 통과)와 외부 문서 브라우저의 문서 순서 검사(`edge-document-round-trips`, 수정 전 실패·수정 후 통과)를 추가했습니다. 전체 Node/PG 검사(Node.js 22.23.1, PostgreSQL 17.11) 777건 통과(실패·취소·skip 0), 프런트엔드/TypeScript·Edge 빌드, 구조 689파일(오류 0)·import 432모듈(위반 0), 포맷 검사를 통과했습니다. Chromium에서 업무 문서·문서 브라우저·꼬리 메모·작업 공간 개선 spec 119건이 통과(skip 1)했고, 새 브라우저 검사는 Firefox·WebKit에서도 통과했습니다.

## 2026-11-11 — 모바일 연간 업무 가로 위치 유지

- 사용자 보고(2026-11-11): 모바일에서 연간 업무를 오른쪽으로 옮긴 뒤 아래로 스크롤하면 표가 왼쪽 끝으로 되돌아갔습니다. 꼬리 메모 바로 위에 가로 스크롤 막대를 두려고 표의 기본 가로 스크롤을 끄고(`overflow-x: hidden`) 터치 가로 이동을 스크립트로 처리해 왔는데, 사용자가 직접 스크롤할 수 없는 방향의 위치라 iOS 터치 스크롤이 다음 세로 이동에서 되돌리는 것으로 판단했습니다. 코드에는 세로 스크롤·크기 변경 때 가로 위치를 0으로 바꾸는 경로가 없었습니다.
- 수정: 휴대폰·태블릿(`hover: none`, `pointer: coarse`)에서는 표의 가로 스크롤을 켜고 별도 막대를 숨겨 가로·세로 이동을 브라우저에 맡깁니다. 데스크톱의 막대·휠 동작과 꼬리 메모 배치는 그대로입니다. 자체 검토에서 휴대폰·태블릿에서는 쓰지 않는 차단형 `touchmove` 리스너가 매 스크롤마다 브라우저를 기다리게 하는 점을 찾아, 스크립트 가로 이동이 필요한 경우에만 터치 리스너를 등록하도록 했습니다.
- 검증: 기존 실제 터치 스와이프 검사(Chromium CDP)에 가로 이동 뒤 세로 스와이프가 가로 위치를 유지하는지와 그 반대를 추가했고, 관성 이동으로 작업 셀이 화면 밖으로 나가도 표 안에서 스와이프를 시작하도록 시작점을 고쳤습니다. 모바일 spec은 3개 엔진에서 통과했습니다. 로컬 브라우저는 iOS의 터치 스크롤 엔진을 재현하지 못하므로 실제 iPhone·iPad에서의 확인이 남아 있습니다. 전체 Node/PG 검사(Node.js 22.23.1, PostgreSQL 17.11) 777건 통과(실패·취소·skip 0), 프런트엔드/TypeScript·Edge 빌드, 구조 689파일(오류 0)·import 432모듈(위반 0), 포맷 검사를 통과했습니다. 모바일·꼬리 메모·행 메뉴·선택/복사·화면 전환 spec은 3개 엔진에서 139건 통과(Chromium 전용 터치 검사 skip 8)했습니다.

## 2026-11-11 — 동시 편집 중 원격 반영 뒤 커서 유지

- 사용자 보고(2026-11-11): 한 문서를 동시에 수정하는 중 Git 동기화가 동작하면 수정하던 위치에 커서가 남지 않고 다른 곳으로 이동했습니다. 리치 편집기가 원격 본문을 첫 차이부터 마지막 차이까지 한 번에 교체해, 위·아래 여러 곳의 변경을 함께 가져오는 동기화에서는 그 사이 입력 중인 문단이 교체 범위에 들어가 커서가 마지막 변경 끝으로 옮겨졌습니다.
- 수정: 최상위 블록을 `diff`의 `diffArrays`(`Node.eq` 비교)로 맞춰 달라진 블록 묶음마다 기존 `findDiffStart`/`findDiffEnd`로 좁힌 구간만 뒤에서부터 교체합니다. 수백 블록이 한꺼번에 바뀌는 경우를 대비해 비교에 편집 길이 200·50ms 한도를 두고(CodeRabbit 지적), 넘으면 이전처럼 한 범위로 교체합니다. 블록 교체 함수는 문서 변환 모듈(`document-markdown.ts`)에 둡니다. 병합한 원격 본문은 준비된 리치 편집기에 기존 관례대로 `forwardRef`·`useImperativeHandle` 핸들(`applyRemote`)로 즉시 적용해, 렌더링을 기다리는 사이 입력한 글자가 병합에서 빠지거나 다음 자동 저장이 원격 변경을 되돌리는 경로를 막았습니다. 저장 형식·병합 규칙·API 변경은 없습니다.
- 검증: 위·아래 문단이 함께 바뀐 저장을 받은 뒤 가운데 문단 끝에서 입력하는 브라우저 검사를 추가했습니다. 수정 전 코드에서는 입력이 다른 곳에 들어가 실패하고, 수정 후 Chromium·Firefox·WebKit에서 통과합니다. 전체 Node/PG 검사(Node.js 22.23.1, PostgreSQL 17.11) 777건 통과(실패·취소·skip 0), 프런트엔드/TypeScript·Edge 빌드, 구조 689파일(오류 0)·import 432모듈(위반 0), 포맷 검사를 통과했습니다. Chromium에서 문서 spec 전체와 Git 초안 동기화 spec 198건이 통과(skip 1)했습니다.

## 2026-11-11 — 인사이트 속성 필터 이름과 목록 정리

- 사용자 질문(2026-11-11): 인사이트의 "범위 필터"는 모든 속성으로 거를 수 있는데 왜 범위 필터인지, 작업·설명은 빼는 게 맞겠다는 의견이었습니다. 캘린더 업무 선택의 같은 필터와 같은 이름인 **속성 필터**로 바꾸고(버튼·대화상자·PDF 머리말), 값이 업무마다 다른 작업·설명 열은 속성 필터·차트 필터 목록에서 뺐습니다. 이미 저장된 차트 필터의 해석과 저장 형식은 바꾸지 않았습니다.
- 같은 요청에 있던 "팀원 목록에 없는 사람(팀을 떠난 책임자)이 통계에 나온다"는 항목은, 책임자 값을 그대로 사람별로 집계하는 현재 동작이 맞다고 사용자가 확인해 변경하지 않았습니다.
- 검증: 속성 필터에 작업·설명이 없는지 보는 브라우저 검사를 추가했습니다.

## 2026-11-11 — 연간 업무 동시 편집 위치 표시(사내 서버)

- 사용자 요청(2026-11-11): 연간 업무를 동시에 수정할 때 구글 시트처럼 서로 수정 위치를 표시해 같은 곳을 고치지 않게 해 달라는 요청이었습니다. 사내·외부 사이에는 제약이 있다고 함께 밝혔습니다.
- 외부 서버(Supabase Edge)는 요청마다 실행 환경이 달라 메모리를 공유할 수 없고, 외부 SSE도 DB를 2초마다 읽는 방식이라 위치를 전하려면 임시 표나 별도 인프라가 필요했습니다. 사용자가 "외부는 할 필요 없다, 괜한 로직으로 복잡하게 만들지 마라"고 정해 **사내 서버만** 구현했습니다. 외부·사본·발표에서는 기능이 꺼져 있습니다.
- 구현: 사내 서버 메모리에만 탭별 선택·편집 셀을 두고(30초 만료, 탭이 10초마다 다시 보냄) 기존 `SharedWorker` SSE 연결로 같은 팀 다른 사용자에게 보냅니다. 셀에는 사용자 색 테두리와 이름표, 편집 중이면 옅은 색을 더합니다. DB 스키마·저장 형식·동기화 변경은 없습니다.
- 자체 검토(성능·기존 관례) 반영: 이벤트에 팀별 순번 id가 없어 같은 브라우저의 두 번째 탭이 이미 열린 공유 스트림에 합류하면 현재 목록을 받지 못하던 문제를 셀·문서 스트림과 같은 id 방식으로 고쳤습니다(id를 빼면 새 브라우저 검사가 실패함을 확인). 다른 사람의 이동이 App 전체를 다시 그리지 않도록 받은 위치를 React 상태 밖 저장소에 두어 `Grid`만 다시 그리게 하고, 위치 스트림은 팀 스트림과 같은 조건으로 열어 연간↔인사이트 전환 때 공유 연결을 다시 열지 않게 했으며(인사이트 원본 구독 유지 검사로 확인), 요청은 공용 `api()`(JSON 응답)로, 이벤트 전송 전 권한 확인, 위치 수신 때 만료 정리와 사람당 탭 20개 제한, 내 편집 칸에서 이름표 숨김을 더했습니다. 이름표 글자가 셀 글자에 섞여 두 사용자 시트 동기화 검사가 실패한 것을 보고 이름표를 CSS `attr()`로 그리게 바꿨습니다. CodeRabbit 지적 5건도 반영했습니다: 같은 셀에서 이름·색이 바뀌어도 다시 알림, 구독자가 없는 팀의 위치도 만료 정리, 한 사람의 여러 탭 중 하나라도 편집 중이면 편집 표시, 셀의 툴팁과 접근성 설명(`aria-description`)에 전체 이름과 상태 제공(좁은 주차 칸의 이름표는 잘림).
- 검증: 위치 전달·편집 상태·해제, 팀 밖 사용자 거부(403)·잘못된 탭 id(400)·다른 팀 분리, 만료와 권한 회수 뒤 구독 종료를 Node 검사로, 두 사용자가 선택·편집·이동·화면 이동하고 같은 브라우저의 두 번째 탭이 현재 위치를 받는 흐름을 브라우저 검사로 확인합니다. 탭 수 제한·이벤트 id도 Node 검사에 포함합니다. 전체 Node/PG 검사(Node.js 22.23.1, PostgreSQL 17.11) 781건 통과(실패·취소·skip 0), 프런트엔드/TypeScript·Edge 빌드, 구조 693파일(오류 0)·import 434모듈(위반 0), 포맷 검사를 통과했습니다. Chromium에서 시트 전체·동기화·문서 동기화·모바일 spec 306건이 통과했고, 위치 표시 검사는 Firefox·WebKit에서도 통과했습니다.

## 2026-11-11 — 업무 색상 변경 시 업무 표시 일괄 변경

- 사용자 요청(2026-11-11, "업무 색상을 변경하면 일괄로 바뀌어야 한다")에 따른 동작입니다. 운영 사용 중 발견: 팀 일반 설정에서 업무 색상의 색을 바꿔도 연간 업무의 업무 표시 셀은 예전 색으로 남고, 인사이트는 업무 표시와 함께 업무 색상과 같은 색인지 보므로 그 셀이 작업 주 집계에서도 빠졌습니다.
- 팀 일반 저장에 요청 전용 `workColorChanges: [{from, to}]`를 추가했습니다. 이전 목록에서 빠지고 새 목록에 들어온 색만, 같은 저장 트랜잭션에서 원본 시트의 업무 표시 셀·업무 기본/행 서식·팀 서식 규칙의 배경색을 바꿉니다. 같은 색의 일반 채우기와 SheetClone은 그대로이며 셀 저장 형식·스키마 버전 변경은 없습니다. 바뀐 셀·업무·서식은 팀 설정 변경과 같은 동기화 작업으로 반대편에 전달됩니다. 변경 이력에는 **업무 색상 변경**으로 남습니다.
- 검증(Node.js 22.23.1, PostgreSQL 17.11): 전체 Node/PG 777건 통과(실패·취소·skip 0, 672초). 실제 SQLite·외부 PostgreSQL HTTP 경로에서 업무 표시 셀과 서식 규칙의 색 변경, 일반 채우기·사본 유지, 저장한 적 없는 색 요청 무시, 목록 없는 변경 요청 400을 검사합니다. 기존 브라우저 검사의 "색 편집 후 업무 수 0" 기대를 새 동작(집계 유지·셀 새 색·열려 있는 다른 탭 갱신)으로 바꿨고, 인사이트·설정 spec 3개 엔진 195건이 통과했습니다. 프런트엔드/TypeScript·Edge 빌드, 구조 689파일(오류 0)·import 432모듈(위반 0), 포맷 검사를 통과했습니다.

## 2026-11-11 — #98 main 통합(#109)과 CodeRabbit 리뷰 반영

- `main` `579cdc5`(#109)를 병합했습니다. 충돌은 이 문서뿐이었고 양쪽 기록을 모두 보존했습니다. #109의 화면별 브라우저 제목 표에 인사이트 경로가 없어 `undefined` 제목이 되던 의미 충돌을 `인사이트 · 그래보드`로 보완하고 직접 주소·새로고침·뒤로가기 검사에 제목 확인을 추가했습니다. 인쇄 후 화면 이탈 검사는 고정 제목 가정 대신 이동한 화면의 제목(`연간 업무 · 그래보드`)을 확인하도록 갱신했습니다.
- CodeRabbit 리뷰 반영: 인사이트 설정·차트 PATCH 성공 뒤 `/bootstrap` 갱신이 실패해도 저장 결과와 새 revision을 돌려줍니다(이전에는 저장됐는데 오류를 표시하고 다음 저장이 409). 시스템 관리자의 관리자 목록 조회가 실패하면 팀 일반 설정이 계속 로딩되던 문제를 오류 표시와 bootstrap 팀 정보로 여는 방식으로 바꿨습니다. 다중 페이지 PDF 검사는 단독 실행에서도 출력 폴더를 만듭니다. 새 검사 2건은 수정 전 코드에서 실패하고 수정 후 통과합니다.
- 반영하지 않은 지적: PDF 버튼 비활성 사유 툴팁은 같은 값이 버튼의 접근성 이름이라 바꾸지 않았고, 오류 차트·조회 중 상태는 화면에 이미 표시됩니다. 지표 서명 WeakMap 캐시는 측정된 성능 문제가 없어 보류했습니다. 범위 검사의 꺾은선·파이·PDF는 사용자 승인으로 확장한 범위입니다. docstring 비율 경고는 저장소의 주석 관례를 따릅니다.
- 검증(Node.js 22.23.1, PostgreSQL 17.11): 통합 커밋에서 전체 Node/PG 775건 통과(실패·취소·skip 0, 645초). 전체 Chromium 705건 중 702 통과·1 skip(WebKit 전용), 실패 2건 중 인쇄 제목 검사는 위와 같이 갱신했고 캘린더 뒤로가기 검사는 단독 재실행에서 통과한 부하성 실패입니다. 리뷰 반영 후 인사이트·설정 spec 3개 엔진 195건, 업무 문서·꼬리 메모·다운로드 spec Firefox·WebKit 194건 중 187건 통과·7건 기존 Chromium CDP 전용 skip으로 실패 0입니다. 프런트엔드/TypeScript·Edge 빌드, 구조 689파일(오류 0)·import 432모듈(위반 0), 변경 파일 포맷 검사를 통과했습니다. 운영 반영·release 병합은 하지 않았습니다.

## 2026-11-11 — PR #109 2차 리뷰 반영과 전체 브라우저 회귀 수정

- CodeRabbit 2차 리뷰(Major) 반영: 원본 이미지 보관 토글은 연결된 편집본 이미지가 문서에 있을 때만 본문에서 숨기고 HTML/PDF에서 제외합니다. 링크 없는 이전 형식은 이미지가 하나인 앞 블록 바로 뒤일 때만 연결로 봅니다(`findImageOriginal`과 같은 규칙). 편집본을 지운 뒤 남은 보관 블록과 같은 모양의 일반 토글은 본문·HTML·PDF에 표시합니다. 새 검사 2건은 수정 전 코드에서 실패하고 수정 후 통과합니다.
- 전체 Chromium 브라우저 검사에서 #109 이후 `main`과 달라진 3건을 확인했습니다. 업무 상세 탭에도 순서 이동과 모바일 모드 전환이 들어가 탭 레일이 좁아진 상태에서, 제목을 한글로 조합하는 중 다른 탭을 더블클릭하면 조합 확정 스크롤 때문에 두 번째 클릭이 다른 탭에 닿아 그 탭 이름을 바꾸던 문제를 `DocumentPanel`에서 수정했습니다. 좁은 화면 원문 입력창 높이 검사와 발표 중 꼬리 메모 hover 검사는 #109의 의도된 동작(모바일 원문 모드 유지, 메모 위 레이저 유지)에 맞게 갱신했습니다. 세 검사는 `main` `58bd9a8`에서 통과하는 것을 별도 워크트리로 확인했습니다.
- 수정 후 전체 Chromium 650건(4개 shard, 포트·결과 경로 분리)에서 649건 통과, 1건은 WebKit 전용 스크롤 막대 검사의 기존 skip입니다(실패 0). Firefox·WebKit은 변경한 spec 4개(업무 문서·다운로드·블록 손잡이·서식 메모)를 실행했습니다: 222건 중 216건 통과, 6건은 Chromium CDP 전용(IME 조합·클립보드 권한·worker 종료) 검사의 기존 skip이며 실패는 0건입니다. 서버·저장 코드는 바꾸지 않아 전체 Node/PG 검사는 다시 실행하지 않았습니다.

## 2026-11-11 — PR #109 리뷰 반영

- 일정 기간 입력에서 종료일이 시작일보다 이른 상태로 입력 영역을 벗어나면 기존 flush 검증 오류를 표시합니다. 저장 버튼을 없앤 뒤 이 경우 아무 안내가 없던 문제입니다. 유효한 기간의 저장·충돌·초안·재시도 흐름은 그대로입니다.
- 블록 메뉴 복사에서 직렬화 예외도 클립보드 거부와 같은 `복사하지 못했습니다.` 토스트로 처리합니다. 평문 HTTP 복사의 사용자 동작 조건을 위해 클릭 처리 안에서 복사를 시작하는 순서는 유지합니다.
- 개발 안내의 꼬리 메모 발표 커서 설명을 현재 CSS와 맞췄습니다. 메모 hover에서는 레이저를 유지하고 실제 modal dialog에서만 기본 커서로 돌아갑니다.
- 프런트엔드/TypeScript·Edge 빌드, 구조 648파일(오류 0, 기존 검토 알림 34)·import 406모듈(위반 0), 변경 파일 포맷 검사를 통과했습니다. Chromium·Firefox·WebKit에서 기간·블록 복사 관련 브라우저 63건을 실행해 61건 통과, 2건은 Chromium 전용 터치 검사의 기존 skip입니다. 잘못된 기간의 blur 오류와 클립보드 거부 토스트 검사를 추가했습니다. 서버·저장 코드는 바꾸지 않아 전체 Node/PG 검사는 다시 실행하지 않았습니다.

## 2026-11-10 — 저장한 이미지의 원본을 확대 팝업에서 확인

- 원본 보기를 이미지 크게 보기 팝업으로 옮겼습니다. 원본 보기·편집본 보기로 전환하며 수정창에서는 취소·적용을 제공합니다. 본문·HTML·PDF에는 편집본만 표시하고, 팝업에서 편집을 누르면 현재 보고 있는 이미지로 시작합니다. 좁은 화면의 팝업 버튼은 줄을 바꿔 표시합니다.
- 기존 Markdown 접기 블록의 일반 이미지 참조를 보관하고 일반 링크로 편집본과 연결합니다. 저장·새로고침·재편집 뒤에도 최초 원본을 유지하며 원본을 매번 추가하지 않습니다. 링크 없는 기존 보관 블록은 앞 블록에 이미지가 하나일 때 연결합니다. 조회만으로 기존 문서를 다시 저장하지 않고 원본 보관 영역으로 커서가 들어가지 않게 했습니다. DB 스키마·문서 형식 버전·이미지 권한·동기화·백업 계약 변경은 없습니다.
- Chromium·Firefox·WebKit 관련 브라우저 51건 통과. 적용 후 새로고침·최초 원본으로 재편집·같은 문단의 서로 다른 원본 연결·기존 보관 문서·모바일 팝업·숨겨진 영역 주변 본문 입력을 확인했습니다. 업무·사본 업무·원본/사본 꼬리 메모·일정의 실제 저장 경로, 취소·업로드 실패·원격 변경 보존, 직접 글자 입력·도형 편집, HTML/PDF 제외와 안전한 링크 처리도 검사했습니다.
- 프런트엔드/TypeScript·Edge 빌드, 구조 648파일(오류 0, 기존 검토 알림 34)·import 406모듈(위반 0), 변경 코드 포맷·diff 검사를 통과했습니다. Node.js 22.23.1·npm 10.9.8·PostgreSQL 17.11에서 전체 Node/PG 721건 통과(실패·취소·skip 0, 646초). 브라우저 검사와 순차 실행했고 소스·테스트를 변경하지 않았습니다. 모바일은 브라우저 화면 검증이며 실기기 OS 키보드는 미검증입니다. main/release 병합·운영 배포는 수행하지 않았습니다.

## 2026-11-10 — 이미지 위에서 글자 직접 입력

- 하단 글자 입력란을 없애고 글자 도구로 이미지의 원하는 위치를 누르면 해당 좌표에서 바로 입력합니다. 기존 글자는 더블클릭·글자 도구로 다시 편집하며 Enter는 줄바꿈, 바깥 클릭·Ctrl/Cmd+Enter는 확정, Escape는 현재 입력만 취소합니다. 확정 뒤 캔버스 포커스를 유지하여 실행취소 단축키도 이어서 사용합니다.
- 기존 인라인 편집기의 IME 방어와 `trackPointerDrag`를 재사용합니다. 터치 pointerup에서 동기적으로 입력창에 포커스를 주고, 화면 배율·회전에 맞춰 입력창을 배치합니다. 모바일의 작은 글자는 native font를 16px 이상으로 두고 시각적으로 축소합니다. 글자 한 번 입력/수정은 한 번의 실행취소로 되돌리며, blur와 적용 클릭이 연속되어도 마지막 DOM 값·최신 이력을 내보냅니다.
- canvas의 글자 줄 여백을 입력창과 맞췄습니다. 입력/확정 화면의 글자 위치를 픽셀로 비교하며 native textarea와 canvas의 글리프 가장자리 래스터 차이는 위치 이동과 구분합니다. 입력 테두리·커서는 저장 이미지에 넣지 않습니다. 기존 합성 이미지 업로드·원본 접기 블록을 그대로 쓰며 DB·문서 저장 형식은 바꾸지 않습니다.
- Chromium·Firefox·WebKit 관련 33건 통과 후, 툴바 버튼의 Enter 실행을 글자 편집으로 가로채지 않도록 경계를 보완하고 직접 입력 9건을 다시 통과했습니다. 직접 입력·줄바꿈·더블클릭 수정·취소·빈 글자 삭제·실행취소, 확대·회전·모바일 배치, 입력/확정의 글자 위치, 적용 직전 마지막 글자의 저장 픽셀과 원본 보관을 확인했습니다. Chromium은 실제 IME 엔진과 CDP 터치를 사용했고 Firefox/WebKit은 조합 이벤트 계약과 모바일 레이아웃을 확인했습니다. 실제 휴대폰 OS 키보드·자동 확대는 실기기 미검증입니다.
- 프런트엔드/TypeScript·Edge 빌드, 구조 646파일(오류 0, 기존 검토 알림 34)·import 404모듈(위반 0), 변경 코드 포맷·diff 검사를 통과했습니다. 로컬 검토 서버의 전체 페이지 문서에서도 PC·390px 화면의 이미지 위 입력과 날짜 입력 폭을 확인했습니다.
- 최종 제품 코드에서 Node.js 22.23.1·PostgreSQL 17의 전체 Node/PG 검사 721건 통과(실패·취소·skip 0, 632초). 브라우저 검사와 순차 실행했고 실행 중 소스·테스트를 변경하지 않았습니다. main/release 병합·운영 배포는 수행하지 않았습니다.

## 2026-11-10 — 이미지 편집 도구와 PC 날짜 입력 보완

- PC의 시작일·종료일 입력은 각각 150px로 줄이고 600px 이하에서만 가변 폭을 사용합니다. 이미지 크게 보기의 두 버튼은 28px 높이·8px 간격으로 맞추고 편집 버튼에도 기존 Pencil 아이콘을 붙였습니다.
- 이미지 편집에서 캡처 해제 직후 그리기가 사라지는 오류를 수정 전 `f76bb99`의 Chromium으로 재현했습니다. 캡처 해제 → buttons=0 이동 → 늦은 pointerup에서 적용 버튼이 비활성화되는 실패였습니다. 기존 캘린더의 `trackPointerDrag`를 재사용하여 마지막 누른 좌표를 한 번만 확정하고 실제 pointercancel·blur·Escape는 현재 작업만 취소합니다.
- 아이콘 도구 모음에 선택·화면 이동·펜·사각형·원·삼각형·글자를 제공하고 도형 이동·크기 조절·회전, 선/채우기 색상·굵기·글자 크기, 확대·축소·화면 맞춤, 실행취소·다시실행·선택 삭제·전체 지우기를 추가했습니다. 색 선택은 공통 ColorMenu/ColorPicker, 모달·버튼은 기존 UI를 재사용합니다. 원본 비교와 내보내기는 분리하여 선택 손잡이나 화면 배율이 저장 이미지에 들어가지 않습니다. 편집 이력은 편집창 메모리에서만 유지하며 적용은 기존 PNG 업로드와 원본 접기 블록을 사용합니다. DB·저장 형식·백업 계약 변경은 없습니다.
- Chromium·Firefox·WebKit 관련 브라우저 24건 통과: 트랙패드 종료·실제 취소·빠른 해제 좌표, 닫힌 펜 선, 이동·크기·회전·색·굵기·이력, 확대·원본 비교, 모바일 배치·화면 이동, 업로드 실패·원격 변경 보존, PC/모바일 날짜 입력을 확인했습니다. 업무 문서의 저장 후 픽셀과 업무·사본 업무·연간 메모·사본 메모·일정의 기존 API 저장·원본 참조를 검사했습니다. 수정 전 실패한 캡처 해제 검사는 세 엔진에서 통과했습니다. 실제 맥북 트랙패드를 손으로 조작하거나 휴대폰의 OS 키보드·확대를 확인한 검사는 아닙니다.
- 프런트엔드/TypeScript·Edge 빌드, 구조 645파일(오류 0, 기존 검토 알림 34)·import 403모듈(위반 0)을 통과했습니다. Node.js 22.23.1·PostgreSQL 17에서 전체 Node/PG 721건 통과(실패·취소·skip 0, 651초). main/release 병합·운영 배포는 수행하지 않았습니다.
- 최종 화면 확인에서 회전 손잡이의 x좌표가 도형 오른쪽으로 치우치는 오류와 글자 크기 `12`를 직접 타이핑하면 `241`이 되는 오류를 Chromium에서 각각 재현했습니다. 회전 손잡이는 위쪽 중앙에 두고 숫자 입력은 작성 중 문자열과 유효한 값 적용을 구분했습니다. 전체 페이지에서 문서 폭 제한이 이미지 편집창까지 적용되던 여백도 제거했습니다. 이는 전체 Node/PG 검사를 통과한 `5eab427` 이후의 프런트엔드 보완입니다. 최종본에서 관련 브라우저 24건(전체 페이지의 사본 업무·원본/사본 메모·일정 포함), 프런트엔드/TypeScript·Edge 빌드·구조·import·포맷 검사를 다시 통과했습니다.

## 2026-11-10 — 새 탭 문서 제목 보완

- PR #109 후속으로 문서 주소로 연 탭에 실제 문서·일정·메모 제목을 표시합니다. 기본 **문서 1**은 업무명을 사용하며 원본·사본 모두 같은 흐름을 따릅니다. 이름 변경·선택 전환·중첩 링크 닫기와 마지막 상세 닫기 때 제목이 갱신·복원됩니다. 일반 화면의 제목과 기존 인쇄 제목 처리는 유지합니다.
- 화면 제목 쓰기를 Workspace로 모으고 기존 링크 패널 순서와 문서·일정 상태를 재사용했습니다. DB·저장·API 변경은 없습니다. 변경 전 `4df8b98`의 실제 새 탭에서 업무명 대신 연간 화면 제목이 나오는 실패를 Chromium으로 재현했고, 보완 후 최초 세 엔진 9건을 통과했습니다.
- 문서 링크·내보내기·화면 개선 세 엔진 111건 중 108건 통과. 기존 메모 검사의 모바일 강제 리치 전환 기대값 3건을 이번 PR의 선택 모드 유지에 맞춰 수정한 뒤 모두 통과했습니다. 업무·사본 업무·일정·원본/사본 메모의 새 탭 제목, 이름 변경·문서 선택·중첩 링크 닫기·화면 복원을 확인했습니다. 프런트엔드/TypeScript·Edge 빌드, 구조 643파일(오류 0, 기존 검토 알림 34)·import 401모듈(위반 0)을 통과했습니다. Node.js 22.23.1·PostgreSQL 17에서 전체 Node/PG 721건을 다시 통과했습니다(실패·취소·skip 0). main/release 병합·운영 배포는 수행하지 않았습니다.

## 2026-11-10 — 발표 포인터·문서 편집·모바일 사용성

- 하단 꼬리 메모를 펼치거나 가리켜도 발표 레이저를 유지하고 연간 표에서 필기합니다. 실제 modal 팝업에서는 기존 일반 커서를 사용합니다. 메모 본문 위 필기는 이번 범위에 포함하지 않았습니다.
- 모바일 원문/리치 전환을 다운로드 왼쪽에 표시하고 선택 모드를 화면 폭 변경 중에도 유지합니다. 입력 글자 크기를 최소 16px로, 일정 날짜 입력은 가변 폭으로 조정했습니다. 기간 저장 버튼은 없애고 입력 영역을 벗어나거나 상세를 닫을 때 기존 flush로 저장하며 실패·충돌·초안 흐름은 유지합니다.
- 블록 복제를 Markdown·HTML 클립보드 복사와 `복사되었습니다.` 토스트로 변경했습니다. 업무 상세·꼬리 메모의 문서 탭은 마우스·Alt+방향키·메뉴로 순서를 저장하며 터치는 탭 위에서도 좌우 스크롤합니다.
- 이미지 편집에서 빨간 사각형·펜·글자·실행취소·원본 비교를 제공합니다. 기존 업로드 API로 편집본을 저장하고 원본은 기존 접기 블록 안 일반 이미지로 보관합니다. 취소·업로드 실패·원격 이미지 변경 때 본문을 보존합니다. DB 스키마·저장 형식·백업 계약 변경은 없습니다.
- 원본·사본 업무 순서 API는 기존 메모의 명령 검증과 저장 구조를 확장했습니다. SQLite/PG 계약과 실제 외부 HTTP에서 재시도·본문 보존·충돌·롤백을 확인했습니다. 연간 업무·문서·캘린더 이동 시 브라우저 제목도 갱신합니다.
- 검증: Node.js 22.23.1과 PostgreSQL 17에서 전체 Node/PG 721건 통과(실패·취소·skip 0, 656초). 구조·import 경계 검사, frontend·Edge 빌드를 통과했습니다. 핵심 브라우저 228건 통과. 추가 57건 중 예전 모바일 버튼 숨김을 기대한 로딩 검사 3건은 기대값을 새 요구사항에 맞춘 뒤 모두 통과했습니다(나머지 54건 통과). 기간 자동 저장·충돌·모바일 배치 검사 12건도 통과했습니다. 이미지 적용 후 다시 읽은 WebP의 빨간 픽셀과 원본 Markdown 참조를 검사했습니다.
- 최종 검토에서 목록 항목 복사의 체크·목록 기호 누락과 펜으로 시작점에 돌아오는 닫힌 선의 취소를 Chromium에서 재현했습니다. 목록 래퍼를 클립보드에 유지하고 펜의 전체 이동 경로로 유효한 선을 판단하도록 보완했습니다. 이는 전체 Node 검사 이후의 프런트엔드 변경입니다. 최종본에서 목록·여러 블록 복사, 이미지 저장·취소·실패·원격 변경, 시크릿 기간 충돌의 세 엔진 15건을 통과하고 frontend·Edge 빌드, 구조 643파일(오류 0, 기존 검토 알림 34)·import 401모듈(위반 0)을 재확인했습니다.
- 이미지 편집 입력란의 여백을 공통 modal 입력 폭 규칙과 맞춘 뒤 frontend 빌드와 이미지 세 엔진 3건을 재검증했습니다. 첫 추가 실행의 Chromium 검사는 이미지가 로드되기 전 빈 canvas를 실행취소 기준으로 잡아 실패했으며, 실제 원본 픽셀을 그린 상태를 기다리도록 수정한 뒤 3건 모두 통과했습니다.
- 검증 한계: 실제 휴대폰 OS 키보드·자동 확대는 실기기에서 확인하지 않았습니다. 탭 위 native touch 스와이프는 Chromium CDP, 나머지 엔진은 터치 허용 CSS·순서 보존·모바일 레이아웃을 확인했습니다. 클립보드 검사는 브라우저 API 대역을 포함하며 OS의 다른 앱까지 검사한 것은 아닙니다. Node 22.17.1의 모듈 로딩 오류가 발생한 핵심 검사는 설치된 22.23.1로 다시 실행했습니다. main/release 병합·운영 배포는 수행하지 않았습니다.


## 2026-11-10 — #98 차트 변경 시 상단 통계 설정 보존

- `55b7bc6`의 `saveCharts`가 `workColors`·`deadlinePropertyId`·`charts`만 새로 만들어 보내므로 차트 변경 때 `summaryPropertyId`를 지우는 결함을 보완했습니다. 현재 `settings.insights`를 포함해 기존 완전 객체/PATCH·revision CAS 경로로 전달합니다. 차트 추가·편집·복제·삭제·순서 변경이 같은 함수를 사용하며 설정 ID·명시적 null·색상·목표일을 유지합니다. 스키마/DB/프로토콜·서버의 객체 교체 계약·권한/오류 흐름은 바꾸지 않았습니다.
- 실제 설정 창에서 `분류` 또는 `전체 업무만 표시(null)`를 저장한 뒤 다섯 차트 동작 각각의 API 전체 설정·revision 1회 증가·기존 차트 구성/순서와 새로고침 후 상단 통계를 검사했습니다. 업무 3개/분류별 1개, 점수 합 6에서 작업 주 합 3으로 값 편집, 복제·이동·삭제를 확인하며 마지막 연간 업무 화면의 공통 머리글도 검사합니다. 수정 전 두 Chromium 회귀는 차트 추가 직후 실제 저장값에서 ID/null이 사라져 **2실패**로 재현했고 동일 검사 소스가 수정 후 세 엔진 **6/6**(18.2초)을 통과했습니다.
- 최종 관련 `insights.spec.ts` 전체는 Chromium·Firefox·WebKit **84/84**(2.5분, 실패·skip 0)입니다. 집중 6건은 84건과 중복이므로 합산하지 않습니다. 최초 합성 fixture의 차트 ID 길이 오류로 발생한 **2실패**는 별도 보존했으며 올바른 ID로 재검사한 필드 유실 재현과 구분합니다. 기존 단언/제한시간을 완화하거나 스키마를 우회하지 않았습니다.
- Node.js **22.23.1**에서 TypeScript/프런트엔드·Edge 빌드, 구조 **682파일/오류 0/검토 알림 36**, import **426모듈/위반 0**, 변경 코드 **2파일** 포맷·diff 검사를 통과했습니다. 실제 변경이 프런트엔드 payload 구성 한 줄과 브라우저 검사/안내에 한정되어 직전 `summary-trend-pie`의 Node/실제 PostgreSQL 17.11 **775/775**, 순수/저장 경계 **53/53**, 전체 인사이트 브라우저 **159/159**는 로그를 확인한 이전 근거로 남기며 이번에 재실행한 수치로 보고하지 않습니다.
- 사용자 설정 저장 오류 화면은 코디네이터가 확인한 이전 API(`53c8717`)와 새 프런트엔드(`55b7bc6`)의 엄격한 계약 불일치이며, 이번 필드 보존 결함과 별개입니다. 버전 혼재는 서버를 맞춰 적용하는 기존 순서를 따르고, 구버전 호환 fallback·필드 숨김·실패한 선택 자동 재전송을 추가하지 않았습니다. 작업자는 검토 서버/DB·원본·이미지/헬퍼·4398·main·전환 초안·코디네이터 전용 기록에 접근하거나 수정하지 않았습니다. 합성 4399의 로그·수정 전 실패·수정 후 화면·소스 hash/전달 기록은 Git 제외 `docs/validation/insights-98/settings-save-fix/worker/`에 있으며 커밋·push·PR/서버 갱신은 독립 검토 뒤에 남겼습니다.

## 2026-11-10 — #98 상단 통계 속성·업무 추이·파이차트

- 사용자가 `summaryPropertyId`, 차트 `line|pie`, 시간 단위 `week`의 **설정 형식 확장**을 승인한 범위로 구현했습니다. 기존 설정의 기본 상태 통계와 업무·셀을 유지하며 SQLite v34·PostgreSQL migration·JSON 반출 v7 번호나 기존 자료를 일괄 변환하지 않습니다. 운영 적용 승인은 포함하지 않았습니다.
- 인사이트 설정에서 상단 통계의 선택형 속성 또는 전체 업무만 표시를 저장합니다. `SheetSummary`는 기존 전체 업무 범위·옵션 순서/색·미지정/보관된 값 집계를 재사용합니다. 기본 분석에 업무 개수 추이를 추가해 주별/월별, 팀 전체/책임자별 비교/개인을 선택하고 이전 표시 구간 대비 증감과 같은 구간의 고유 업무 목록을 확인합니다. 정확한 선택 주차와 표시 월, 빈 구간의 0, 월 안의 중복 제거를 기존 aggregate 경로에서 계산합니다.
- 차트 편집·빠른 시작에 꺾은선과 파이를 추가했습니다. 꺾은선은 작업한/착수/완료 주·월·분기와 선택적 계열을, 파이는 시간이 아닌 분류와 가산 집계를 사용합니다. 음수 조각은 오류, 전체 0은 빈 상태, 양수 한 조각은 완전한 원으로 구분합니다. 색·수치·키보드 조작·드릴다운·인쇄 수치표는 기존 경로를 공유합니다.
- 사용 중인 속성 삭제는 기존 확인창에 상단·목표일·저장 차트의 사용처를 추가하고 기존 보관 동작을 유지합니다. 참조·셀 값·집계를 보존하고 보관 상태를 표시하며 복원 시 같은 설정을 사용합니다. 실제 누락 또는 종류 불일치는 해당 집계만 중단하고 재선택을 안내합니다. 보관된 필터도 기존 업무 값으로 계속 필터링합니다. 임의의 상태 속성 대체나 차트 삭제는 하지 않습니다.
- 실제 설정 저장·다른 탭 반영·보관/복원과 셀 값 보존, 서로 다른 두 책임자의 수치/정확한 업무 목록, 꺾은선·파이 저장/재진입, 100%/0/음수/누락 참조를 세 엔진에서 검증했습니다. 빈 기간으로 시작한 차트가 다시 표시될 때 ResizeObserver가 연결되지 않아 SVG 좌표 폭이 컨테이너보다 734px 작은 문제는 새 실제 UI 단언에서 수정 전 **1실패**로 재현했습니다. 데이터 행 유무가 바뀔 때 관찰을 다시 연결했고 같은 회귀는 최종 세 엔진에서 통과했습니다.
- Node.js 22.23.1·PostgreSQL 17.11에서 `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` **775/775**(667.9초, 실패·취소·skip 0)를 통과했습니다. 이후 변경은 빈 기간의 화면 관찰·누락 참조 안내 문구와 검사 보강이며, 인사이트 계산/양쪽 HTTP/백업 계약 **53/53**을 재실행했습니다. 최종 인사이트 브라우저 **159/159**(5.0분, 실패·skip 0), 프런트엔드/TypeScript·Edge 빌드, 구조 **682파일/오류 0/검토 알림 36**, import **426모듈/위반 0**, 변경 코드 **24파일** 포맷·diff 검사를 통과했습니다. 중복 실행을 새 통과 건수에 더하지 않습니다. 기존 큰 번들 안내는 유지됩니다.
- 초기 신규 브라우저 검사는 속성 행/업무 목록 제목/일반 아이콘 SVG를 잘못 고른 선택자 때문에 **6실패·1중단·2미실행**, 선택자 보정 중간 실행은 **6통과·3실패**였습니다. 첫 전체 인사이트 검사는 **156통과·3실패**였으며 마지막 3건은 다른 팀에서 돌아온 뒤 종류가 바뀐 저장 차트의 옛 수치 `6`을 기대하던 단언입니다. 재선택 오류와 수치 표 부재를 검사하도록 고쳤으며, 마지막 실행은 앞선 실패를 합산하거나 skip하지 않은 전체 159건입니다. 사용 중이던 4398 포트는 건드리지 않고 검사에 4473을 사용했습니다.
- 실제 Chromium **42페이지 PDF**에 주별 꺾은선과 파이, 전체 수치표를 포함하고 기존 매트릭스 6묶음의 소제목/첫 행 및 Top50의 39개 업무 보존 검사를 통과했습니다. Firefox/WebKit은 인쇄 내용과 흐름을 검증하며 네이티브 저장 창 조작·해당 엔진의 PDF 파일 직렬화는 자동화하지 않았습니다. 데스크톱/390px 화면을 시각 확인했습니다. 원본 로그·스크린샷·수정 전 실패·실제 PDF는 Git 제외 `docs/validation/insights-98/summary-trend-pie/`에 보존합니다. main/release 병합·운영 DB 변경·배포는 수행하지 않았으며 양쪽 서버 업데이트 후 새 설정을 저장하는 순서와 롤백 제한을 운영 문서에 반영했습니다.

## 2026-11-10 — #98 PDF 매트릭스 열 묶음 경계 보완

- Top50 제목 경계 보완 뒤 독립 검토에서 실제 37페이지 PDF의 19쪽 끝에 매트릭스 `열 묶음 3/6` 캡션만 남고 그 표는 20쪽에서 시작하는 별도 결함을 확인했습니다. 덮어쓰기 전에 당시 PDF·37개 전체 PNG·contact sheet·소스를 보존했습니다. 여섯 캡션 각각의 **뒤**에서만 해당 열 이름과 전체 첫 행을 찾는 새 실제 PDF 단언은 보존본의 3번 묶음에서 실패(종료 코드 1)하고 다른 다섯 묶음은 통과합니다. 앞 표의 머리글·행을 일치시켜 통과시키지 않습니다.
- Chromium의 table-caption 분리 경계를 피하도록 `splitMatrices`가 열 묶음명을 표 바로 앞의 의미 있는 `h4`와 해당 표의 고유 접근성 이름으로 제공합니다. 기존 keep-with-next가 소제목에서 머리글·첫 행까지 이어지며, 원본 교차값·합계·행 복제와 긴 표의 계속 분할은 유지했습니다. 표/카드 전체 분할 금지, 전역 축소, fixture 전용 페이지 나눔이나 인쇄 엔진 변경은 없습니다. 조회/집계·설정·공유 인쇄 수명주기·문서 출력 소유자는 변경하지 않았습니다.
- 보존본과 **같은 여섯 열 이름·첫 행 값**을 수정 PDF에 적용하면 모두 통과합니다. 실제 PDF는 여전히 **37페이지**이며 묶음 시작은 **15·17·20·22·24·27쪽**입니다. 각 소제목 뒤에 자기 표의 머리글과 첫 책임자/값이 있고, 19쪽의 외톨이 캡션은 없어졌습니다. Top50은 35쪽의 머리글·첫 업무와 함께 있으며 39개 업무 모두를 실제 해당 PDF 섹션에서 확인합니다. 매트릭스 6묶음×38행·긴 SVG 38행의 기존 단언과 세 엔진의 각 표/소제목 접근성 검사를 유지했습니다.
- Node.js **22.23.1**에서 Chromium 단일 실제 PDF 회귀 **1/1**(5.3초), 후속 최종 세 엔진 PDF **18/18**(실패·skip 0, 38.0초)을 통과했습니다. 단일 검사는 18건에 포함되므로 합산하지 않습니다. TypeScript/프런트엔드·Edge 빌드, 구조 **676파일/오류 0/검토 알림 36**, import **421모듈/위반 0**, 전체 변경 코드 **14파일** 포맷·diff 검사를 통과했습니다. 전체 Node/PG **768/768**, 관련 브라우저 **171/171**과 폰트/문서 **39/39**는 이전 검증 근거이며 이번에 재실행하지 않았습니다. 공유/백엔드/문서 인쇄 코드는 바뀌지 않았고 보고서 출력 변경에 맞춰 검증했습니다.
- 새 전체 PNG/contact sheet 37쪽과 여섯 캡션 경계 전체 페이지를 시각 확인했습니다. 수정 전 실패/수정 후 통과·실제 PDF·원본/수정본 이미지·소스 hash·범위 비교·명령/전달 기록은 Git 제외 `docs/validation/insights-98/pdf-download/matrix-caption-follow-up/`에 있습니다. 네이티브 PDF 저장 창 조작과 Firefox/WebKit 파일 직렬화는 자동화하지 않았으며 인쇄 설정에 따라 구분은 달라질 수 있습니다. 실제 검토 자료/4398·main·코디네이터 검토 기록/전환 계획은 변경하지 않았고 커밋·push·PR/서버 갱신은 독립 검토 뒤에 남겼습니다.

## 2026-11-10 — #98 PDF 표 시작 페이지 경계 보완

- 독립 검토에서 실제 37페이지 합성 PDF의 34쪽 끝에 `작업 상세 Top 50` 제목·필터만 있고 표는 35쪽에서 시작하는 문제를 확인했습니다. 보존한 수정 전 PDF에 새 실제 페이지 단언을 적용하면 제목 페이지에 `작업명` 머리글이 없어 종료 코드 1로 실패합니다. 기존 전 페이지 시각 검토에서 놓친 결함이며 과거 통과 기록으로 해소됐다고 보지 않습니다.
- 인쇄 CSS의 제목 뒤 필터/경고 문단·농도 범례·표 wrapper·표 머리글·첫 행 사이에 keep-with-next 규칙을 연결했습니다. 긴 카드나 표 전체를 분할 금지하지 않고 본문 행의 계속 인쇄를 유지합니다. 글자/표 크기 축소나 특정 업무에 맞춘 수동 페이지 나눔, 공유 인쇄 수명주기·문서 출력 코드 변경은 없습니다.
- 앱이 제공하는 인쇄 HTML로 실제 Chromium PDF를 다시 생성하고 Poppler로 페이지별 문구를 검사합니다. 수정본도 **37페이지**이며 Top50 제목·5개 열 머리글·전체 첫 업무명이 **35쪽에 함께** 있습니다. 해당 표 섹션에서 39개 업무명 전부를 확인하고, 기존 매트릭스 6묶음×38행·긴 SVG 38행의 보존 단언도 유지했습니다. 이전 PDF/전 페이지 PNG를 별도 보존하고 새 34·35쪽 및 표 계속 페이지를 시각 확인했습니다. 이 검사는 PATH의 `pdftotext`가 필요하며 도구 부재를 skip하지 않는 테스트 전용 의존성입니다.
- Node.js 22.23.1에서 단일 Chromium 실제 PDF 회귀 **1/1**, 이어 최종 세 엔진 PDF 브라우저 **18/18**(실패·skip 0, 37.1초)을 통과했습니다. 단일 회귀는 후속 18건과 중복입니다. 프런트엔드/TypeScript·Edge 빌드, 구조 **676파일/오류 0/검토 알림 36**, import **421모듈/위반 0**, 변경 코드 **14파일** 포맷·diff 검사를 통과했습니다. 이번 변경은 인쇄 CSS와 브라우저 회귀·안내뿐이므로 직전 전체 Node/PG **768/768**, 관련 브라우저 **171/171**, 폰트/문서 **39/39**는 이전 검증 근거로 구분하며 다시 실행한 수치로 합치지 않습니다.
- 수정 전 실패·후속 명령/로그·37페이지 PDF와 PNG·소스 비교·전달 기록은 Git 제외 `docs/validation/insights-98/pdf-download/table-heading-follow-up/`에 보존했습니다. 네이티브 저장 창 조작과 Firefox/WebKit PDF 직렬화는 여전히 자동화하지 않았습니다. main·실제 검토 자료/4398·코디네이터의 검토 문서/전환 계획은 변경하지 않았으며 커밋·push·PR/서버 갱신은 독립 검토 뒤에 남겼습니다.

## 2026-11-10 — #98 인사이트 PDF 보고서 출력

- 공유 연간 날짜·범위 필터·설정 행에 **PDF (인쇄 창에서 저장)** 다운로드 버튼을 추가했습니다. 읽을 수 있는 팀원·열람자도 사용하며, 로딩/조회 오류·업무 색상 미설정·표시 불가 차트 상태에서는 출력하지 않습니다. 현재 팀·연간 보기/정확한 선택 주차·실제 범위 필터·비교 속성/값/표시 방식·레이더 속성/책임자와 저장 순서의 차트를 클릭 시 동기적으로 고정합니다. 원본 조회·파생 집계·설정 저장 소유자를 새로 만들지 않았고 `App`·`useTaskData`·화면 전환 소유자는 변경하지 않았습니다.
- `insights-export.ts`는 실제 렌더링 결과와 메타데이터를 복제하고 조작 UI를 제거합니다. SVG와 같은 aggregate의 모든 값·0·제외 수·원값 합계를 inert template의 수치 표로 제공하며, 출력 복제본에서만 펼칩니다. 넓은 매트릭스는 값 열 묶음과 반복 행 이름/머리글, 긴 SVG는 행 사이 분할로 보존합니다. A4 가로용 스타일은 scroll/sticky 제한을 해제하고 한글 웹폰트·색·범례·단위·경고·페이지 번호를 포함합니다. 여러 리포트·템플릿 저장은 별도 계획이며 현재 단일 보고서·SQLite34/JSON7/설정 계약·업무 표식을 변환하지 않습니다.
- 문서의 Markdown/Milkdown·이미지 렌더링은 기존 경로에 유지하고, 폰트/iframe/인쇄 창/제목·포커스·실패·취소 정리만 `platform/browser-print.ts`로 공유했습니다. 실제 Firefox에서 재현한 종료 후 포커스 손실은 프레임 포커스를 먼저 해제해 해결했습니다. 인쇄 취소와 저장 완료를 구분하는 가짜 성공 알림을 만들지 않으며, 화면 이탈은 AbortSignal로 정리합니다. import graph는 존재하는 정확한 `.css?inline` 자산을 실제 의존성으로 해석하고, 없는 CSS·JS query는 계속 실패하도록 7건의 도구 검사를 통과했습니다.
- Node.js **22.23.1**, 실제 PostgreSQL **17.11**의 `PATH=/Users/hwantage/.nvm/versions/node/v22.23.1/bin:$PATH TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test`에서 **768/768 통과**, 실패·취소·skip 0(TAP 641.0초)입니다. 관련 인사이트 전체+문서 다운로드 브라우저는 **171/171**, 앱 출처의 웹폰트 로딩까지 강화한 출력/문서 검사는 **39/39** 통과했습니다(각 Chromium·Firefox·WebKit, 중복 실행 포함이므로 고유 210건으로 합치지 않음). 전체 Node 이후 변경은 인쇄 CSS의 표 간격/끝부분 배치와 PDF 문구·긴 SVG 단언/합성 fixture뿐이며, Node/shared 런타임은 유지한 채 빌드와 세 엔진 PDF **18/18**을 다시 통과했습니다.
- 프런트엔드/TypeScript·Edge 빌드, 구조 **675파일/오류 0/검토 알림 36**, import **421모듈/위반 0**, 변경 코드 **13파일** 포맷과 diff 검사를 통과했습니다. 초기 PDF 버튼 부재, 합성 fixture의 옵션 이름 상한, Firefox 포커스와 숨긴 표의 중복 문구에 의한 기존 숫자 레이더 실패, CSS 자산 import 해석 실패는 원본 로그와 수정 후 결과를 보존했습니다. 중단된 브라우저 실행(129통과·2실패·1중단·39미실행)을 통과로 합치거나 baseline이라고 부르지 않았으며 기존 단언·제한시간을 약화하지 않았습니다.
- 합성 39업무·38책임자·선택값 10개/값 4개의 실제 보고서를 Chromium으로 **37페이지 PDF** 생성했습니다. 앱과 같은 출처에서 Noto Sans KR 로딩/포함을 확인하고 전 페이지 PNG·반복 머리글·농도 색/흰 글자·한글 긴 이름·수치 표·긴 막대 6분할과 끝부분을 시각 확인했습니다. 긴 막대는 각 인쇄 viewBox 안의 38개 행이 누락·중복 없이 한 번씩 있는지도 세 엔진에서 확인했습니다. 네이티브 OS 저장 창 조작과 Firefox/WebKit의 실제 PDF 파일 직렬화는 자동화하지 않았으며 인쇄 설정에 따라 페이지 배치는 달라집니다. 모든 로그·합성 PDF/이미지·소스 hash·명령·수정 근거는 Git 제외 `docs/validation/insights-98/pdf-download/`에 있습니다. main 코드를 수정하지 않았고 검토 DB·이미지/4398에는 접근·변경하지 않았으며 커밋·push·PR 변경·서버 재시작은 코디네이터 검토 뒤에 남겼습니다.

## 2026-11-10 — #98 최신 main 통합과 조회·화면 책임 적용

- `feat/insights`의 `161d902`에 최신 `origin/main` `58bd9a8`(#107)을 이력을 보존하는 merge로 통합했습니다. App·개발 안내·이력의 충돌은 main의 추출된 소유자를 기준으로 해소하고 양쪽 이력을 보존했습니다. App에 옛 조회·저장·이력·필터·셀 명령 본문을 되살리지 않았으며, Grid·Calendar·리치 편집기와 관련 명령/수명·검사 모듈 22개는 main과 바이트가 같습니다. 삭제된 `components.tsx`는 복원하지 않고 구체적인 ui/auth 모듈로 연결했습니다.
- 연간 표·전체 머리글·인사이트는 하나의 `useTaskData` 원본 목록을 공유합니다. 별도 `useInsightsData`를 제거하고 기존 연간/순환 달력 API의 단일 요청으로 원본 연도 합집합을 읽으며 poll·SSE·취소·세대 검사를 재사용했습니다. `snapshot()`의 Task[] 계약과 내부 ref/커서 비공개를 유지하고 명시적 retry, 안정된 invalidate, 병렬 오류의 가장 긴 Retry-After, 늦은 bootstrap 억제, 변경 없는 행의 참조 재사용을 담당 소유자에 추가했습니다. 인사이트는 필터·파생 캐시·차트·설정만 소유합니다. `useWorkspaceNavigation`에 보고서 이동/저장 중 보호를 연결하고 빈 팀 필터 조회 guard는 `useSavedFilters`에 적용했습니다.
- 공유 View/PeriodPicker·실제 선택 주차·표시 월·순환 연도·드릴다운, 날짜 오른쪽 한 줄의 필터/설정, 팀별 동적 속성·매트릭스·기본 분석·차트 CRUD/정렬을 유지했습니다. 업무 버튼의 색상/명시적 work 표식을 추출된 시트 명령에 전달하며 일반 같은 HEX 채우기·서식·브러시·클립보드·이력·사본·백업/동기화 계약을 유지합니다. 이번 통합에 새 DB/JSON 버전·스키마·일괄 변환은 없습니다.
- 브라우저의 공유 strict 스키마가 Zod의 잡힌 eval 기능 확인으로 CSP 위반을 내는 것을 전체 검사에서 발견했습니다. App보다 먼저 실행하는 `platform/polyfills.ts`에서 브라우저만 jitless로 설정했습니다. CSP 헤더나 스키마 strictness를 완화하지 않았습니다. 실제 초기 진입·제목 검증·차트 저장·새로고침을 검사한 새 회귀는 수정 전 세 엔진 모두 실패했고, 수정 후 Mermaid·CSP·사본 관련 36건이 통과했습니다. 원본 main의 선택된 동일 기존 검사 57건도 통과했으며 의존성/라이브러리를 수정하지 않았습니다.
- 예비 Chromium 전체는 654통과·20실패·1제외였고 반복 CSP 실패를 확인한 Firefox 실행은 중단했습니다. 이 결과를 최종 통과 수에 합치지 않습니다. 이전 화면의 늦은 SSE 조회가 새 초기 조회 카운터에 섞이던 fallback 정책 검사는 기존 화면을 떠난 뒤 계측하며, 사본 검사에는 실제 탭 선택 완료 조건을 추가했습니다. 기존 수치·저장·권한 단언과 제한시간은 유지했습니다. 예비 작업공간의 시간 관련 실패는 원인을 해결했다고 단정하지 않으며 원본 main·현재 소스의 단독 재검증과 최종 전체 결과를 함께 보존합니다.
- 최종 고정 소스에서 Node.js 22.23.1·PostgreSQL 17.11(`TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin`) 전체 767건 통과, 실패·취소·skip 0(명령 650.9초)입니다. 프런트엔드/TypeScript·Edge 빌드, 구조 670파일·오류 0·검토 알림 36, import 418모듈·위반 0, 변경 코드 159파일 포맷·diff 검사를 통과했습니다. 고정 전환 소스/의존성 격리와 Node 재귀 수집을 보존했습니다.
- Chromium·Firefox·WebKit의 전체 2,028건을 엔진별 4개 shard로 순차 실행했습니다. 최초 전체는 2,000통과·1실패·27조건부 제외였고 소스 변경·누락·중복은 0입니다. Firefox 문서 브라우저 선택 실패는 원본 main과 현재 소스에서 각각 5회 모두 통과하여 단독 재현되지 않았습니다. 같은 소스/테스트의 전체 해당 shard 재실행은 172통과·5제외였고, 최종 선택한 완결 실행 집계는 2,001통과·27제외·실패/누락/중복 0입니다. 최초 실패를 baseline이나 원인 해결로 단정하지 않고 trace와 재실행을 구분했습니다. 제외는 기존 엔진별 IME·터치·클립보드·Worker/스크롤 표현 조건이며 임의 skip이나 timeout 변경은 없습니다.
- 합성 자료의 연간/인사이트 머리글과 390px 날짜/필터 팝업을 캡처·확인했습니다. 명령·원본/대상 SHA·고정 소스 해시·충돌 판단·모든 비정상 결과·집계/스크린샷은 Git 제외 `docs/validation/insights-98/main-refactor-merge/`에 있습니다. main 체크아웃은 수정하지 않았고 검토용 DB/이미지에 접근하거나 4398 서버를 테스트/변경하지 않았으며 push·PR 변경·배포·운영 전환은 수행하지 않았습니다.

## 2026-11-09 — 책임 리팩토링 회귀·성능 추가 검토

- #107의 제품 코드 `e1a5484`를 책임 분리 이전 `e2b2676`과 독립 사본에서 다시 비교했습니다. 현재 버전의 핵심 브라우저 228건·조회/저장/취소/재인증 경계 78건·Git 게시/아바타 반복 20건, 이전 버전의 동일 Git/아바타 반복 20건이 모두 통과했습니다. 총 346건이며 실패·skip·flaky 0, 핵심·경계 수집 목록의 누락·추가 0입니다. 이전 간헐 실패의 원인을 해결했다고 단정하지는 않습니다.
- Apple M4 Pro·Node 22.23.1·Chromium CPU 4배 감속에서 2천 행·1만 행·문서 16KiB를 가진 2천 행을 버전별 4회씩 번갈아 측정했습니다. 초기 표 표시의 실행 간 중앙값은 각각 783.5→799.0ms, 1,535.5→1,518.0ms, 795.0→782.0ms였고 셀 선택은 33→33ms, 렌더링 셀 수는 1,482개로 같았습니다. 문서 본문·리치 편집기 청크를 초기 표에서 미리 읽는 회귀는 관측되지 않았습니다. 초기 정적 JS의 gzip 합계는 299,662→305,317바이트(+1.89%)로 늘었습니다.
- 저장·문서·캘린더·문서 브라우저를 48회 반복한 결과 셀 저장은 91.0→91.2ms, 문서 자동 저장은 721.3→721.9ms, 리치 편집기 재진입은 246.9→247.8ms였습니다. 혼합 시나리오의 문서 브라우저→표 복귀는 195.1→209.9ms였으나, 목록 표시 완료를 확인한 별도 왕복 160개 시간 표본의 실행 간 중앙값은 177.7→179.9ms였습니다. 반복 복귀 후 현재 버전만 실시간 구독·DOM·리스너가 누적되는 현상은 발견하지 못했습니다. 단기 GC 후 힙 비교이며 장시간 누수나 운영 성능 보장은 아닙니다.
- 두 커밋의 프런트엔드/TypeScript 빌드와 현재 구조·import 경계·Edge 빌드를 다시 통과했습니다. 제품 코드는 이번 검토에서 수정하지 않았습니다. 기존 최종 Node/PG 721건과 전체 브라우저 1,896건을 새로 실행한 것으로 합산하지 않습니다. 이번 성능은 내부 SQLite·로컬 네트워크의 합성 데이터이며 실제 외부 배포·WAN·모바일 기기 성능은 별도입니다. 상세 보고서·원시 표본·준비 중 계측 오류 로그는 Git 제외 `draft/refectoring-result/regression-performance-review.md`와 `evidence/regression-performance-2026-11-09/`에 보관했습니다.

## 2026-11-09 — 책임 리팩토링 최종 검증

- 상태·저장·사용자 명령·Grid·Calendar·리치 편집기의 책임 분리와 서버 경계 점검, 고정 전환 의존성 격리, 개발 지침 정리를 완료했습니다. Node.js 22.23.1·PostgreSQL 18.6에서 최종 제품 코드의 전체 Node/PG 검사 721건 통과(실패·취소·skip 0, 644초), 프런트엔드/TypeScript·Edge 빌드 성공, 구조 641파일·오류 0·검토 알림 34, import 400모듈·위반 0입니다.
- `fa082d2`의 고정 소스/빌드로 전체 브라우저 1,896건을 수집·집계했습니다. 1,865통과·4실패·27조건부 제외이며 최종 사례의 누락·중복은 없습니다. 중단·시작 실패했던 shard는 전체를 다시 실행하고 중간 결과와 구분했습니다. 제외는 기존 엔진별 IME·터치·클립보드·Worker 제어·배율/스크롤 표현 조건이며 timeout·skip을 완화하지 않았습니다.
- 연결 중 세션 만료 후 새 행 조회 실패는 같은 소스의 단독 3회 중 2회 재현했습니다. `useTaskData`가 인증된 셀 복구 스냅샷을 받으면 이전 401 조회 대기와 조회 오류를 해제하도록 보완했습니다. 429와 다른 오류, 저장하지 못한 입력은 기존 정책을 유지합니다. 재인증 이후 실제 1초 조회 판단 타이머도 차단하도록 검사를 강화했고, 동일 검사에서 수정 전 `fa082d2`는 3회 중 1회 실패, 수정 후 두 만료 방식 × 세 엔진 × 3회는 18건 모두 통과했습니다. 조회 오류·제한/셀 동기화 51건도 통과했습니다. `9de80a5`의 별도 기존 검사 3회는 통과했으므로 그 기준에서 실패를 재현했다고 보지 않습니다.
- Firefox 표 붙여넣기의 입력 전 커서 위치 실패는 인접 검사와 같은 선택 반영 대기를 메뉴 열기 전에 적용했습니다. 커서·표 보존·실행취소·저장 단언을 유지한 36회가 통과했습니다. Git 초기 게시의 완료 대기, 아바타 radio 선택의 최초 실패는 코드/단언 변경 없이 각각 단독 3회 통과했지만 간헐 원인은 미확정입니다.
- 최초 Node 실행은 브라우저와 겹쳐 713통과·2실패·6제한시간 취소였습니다. 같은 소스의 단독 전체 실행은 721통과(823초), 인증 복구 보완 후 단독 전체 재검사도 721통과였습니다. 전체 브라우저 집계 이후의 제품 변경은 인증 복구 한 곳이며, 이에 대한 후속 검사와 전체 Node 재검사를 구분합니다. 마지막 보완본에서 브라우저 1,896건 전체를 다시 실행한 것은 아닙니다.
- 현재 절차에는 전체 DB·브라우저 순차 검증, shard의 포트/출력 분리와 누락·중복 확인, 역사적 migration 옵션과 일상 구조 검사의 구분을 반영했습니다. 초기 JS의 정적 import 합계는 1단계 `9de80a5` 981,916바이트 → 최종 989,612바이트(압축 전)이며 성능 개선으로 주장하지 않습니다. 로컬 통합 보고서와 원본 로그·JSON·실패 트레이스는 `draft/refectoring-result/responsibility-refactoring-final.md` 및 `evidence/final/`에 보관합니다. DB·API·저장 형식·동기화 프로토콜은 유지했으며 main/release 병합과 운영 배포는 수행하지 않았습니다.

## 2026-11-09 — 책임 리팩토링 8단계: 통합 검증에서 확인한 수정

- 일반 메모 카드의 `<dialog open>`을 모달로 오인해 발표 커서와 Escape를 막던 기존 문제를 `dialog:modal` 판별로 수정했습니다. 열린 메모에서 서식 복사를 취소하는 회귀는 `9de80a5` 기준 Chromium에서 실패하고 수정본에서는 3개 엔진 모두 통과했습니다. 실제 업무/이미지 팝업이 열린 동안의 우선 처리도 기존 검사를 유지합니다.
- 캘린더 검사의 모바일 숨김 버튼·실행 날짜에 종속된 기간, 계정 메뉴의 누락된 접속 토큰, 마지막 문서 삭제 후 재작성 흐름, 비모달 메모까지 세던 선택자를 현재 UI와 맞췄습니다. 지연 로딩 검사는 공용 이미지 유틸 청크와 편집기/문서 API를 구분합니다. Mermaid Tab 검사는 미리보기 클릭으로 코드 편집에 들어가도록 수정한 뒤 3개 엔진 모두 통과했습니다. timeout·skip·권한/저장 단언은 완화하지 않았습니다.
- 문서 342건의 중간 실행은 329통과·7실패·6skip, 캘린더 354건은 343통과·9실패·2skip이었습니다. 시트 720건 중간 실행은 531통과·39실패·3skip·1중단·146미실행에서 종료하고, 수정 내용을 포함한 고정 스냅샷의 전체 검사로 대체합니다. 실패 원인 수정과 재검사는 최종 결과와 구분합니다. Firefox의 40회 탭 제목 편집 제한시간 실패는 기준 제품에서도 재현됐으며 최종 결과에서 추적합니다.
- 현재 프런트엔드·Edge 빌드, 구조 641파일·오류 0·검토 알림 34, import 400모듈·위반 0을 확인했습니다. 개발 안내의 흩어진 책임 설명을 신규 기능 절 아래에 모으고 셀·일정·문서·API 확장 예시를 추가했습니다. 고정 의존성 분리 회귀도 경량 CI에 연결했습니다. 전체 Node/PG·브라우저 마감 결과는 후속 최종 기록에 남깁니다.

## 2026-11-09 — 책임 리팩토링 7단계: 고정 의존성 격리

- 고정 전환 checkout에 원본 lockfile로 의존성을 별도 설치합니다. 최신 앱 lockfile 일치 조건과 앱 node_modules 공유를 제거하고, 전체 Node 실행에서는 고정 의존성 설치를 한 번만 준비합니다. commit·보호 바이트·checkout 청결성은 계속 검사합니다.
- 현재 앱 lockfile과 pg 패키지를 다르게 만든 격리 checkout에서도 고정 변환 함수를 로드하는 회귀, 잘못된 lockfile·앱 모듈 symlink·다른 Node 설치 표식 거절 검사를 추가했습니다. 도구/실행기 6개 통과, 원래 고정 전환 16개 통과(실제 PG, skip 0).
- 반복 개발용 `test:e2e:core` 명령을 추가했습니다. 전체 회귀 완료 기준은 유지합니다.

## 2026-11-09 — 책임 리팩토링 6단계: 서버 경계 점검

- 그래프와 실제 소스에서 `createApp` → SQLite repository → 공통 서비스, 외부 `taskRoutes`/`calendarRoutes` → PG repository → 동일 서비스 경로를 확인했습니다. `callBusinessRoute`의 14개 호출 지점, 외부 dispatcher의 인증·팀 판별·최신화·커밋 후 게시 순서도 확인했습니다.
- 공통 규칙과 엔진별 트랜잭션 경계가 이미 분리되어 있으므로 추가 서비스 계층이나 통합 repository는 만들지 않았습니다. 확인된 역방향 import는 1단계에서 제거했고 현재 구조를 유지합니다.
- 신규 API 등록 절차와 본문에 팀 ID가 없는 경로의 연결 항목을 개발 안내에 보완했습니다. 저장소 경계와 실 DB 계약 검사는 최종 Node/Edge 검증에 포함합니다. DB·API·동기화 형식 변경은 없습니다.

## 2026-11-09 — 책임 리팩토링 5단계: 리치 편집기

- 편집기 수명/원격 반영, 입력·붙여넣기, 이미지 업로드 수명, 링크·슬래시 조작, 편집 명령, Markdown 보존 검사로 분리했습니다. UI는 약 1,880줄에서 550줄로 줄었으며 자동 저장과 문서 저장소는 기존 경로를 유지합니다.
- 내보내기가 UI 컴포넌트에서 스키마를 import하던 관계를 제거했습니다. 편집과 내보내기는 동일 Markdown 모듈을 참조합니다.
- 29개 이름 기반 함수 비교에서 원본과 동일한 변환 결과를 확인했습니다(이름이 중복된 내부 함수는 마지막 항목만 비교하므로 완전한 동등성 증명은 아닙니다). 타입 검사·빌드·import 검사(400개 모듈, 위반 0)를 통과했습니다. 문서 브라우저 검사 결과는 후속 기록에 추가합니다.
- 3·4단계 넓은 검사에서 확인한 기존 실패 7개(발표 커서 2개, 계정 메뉴, 비활성 dialog 선택자, 캘린더 팔레트 선택자, 기간 이동 2개)는 9de80a5 기준에서도 모두 재현했습니다. 전체 검증 정리 단계에서 원인을 수정하고 재검사합니다.

## 2026-11-09 — 책임 리팩토링 4단계: 캘린더

- 요청 수명·중복 실행 차단, 새 일정 임시 작성, 일정/태그/주간 할 일 명령과 삭제 복원의 소유자를 분리했습니다. 기존 조회·드래그·시크릿 저장 경로를 유지합니다.
- 이동한 21개 함수의 TypeScript 제거 후 코드가 원본과 동일함을 확인했습니다. 타입 검사·브라우저 빌드·import 검사(392개 모듈, 위반 0)를 통과했습니다. 브라우저 전체 캘린더 검사는 이 커밋의 별도 검증 사본에서 실행하며 결과를 후속 기록에 추가합니다.
- 3단계의 크기 조절 취소 회귀 검사는 변경 전 코드에서 Chromium 열·행 2개 모두 실패하고 변경 후 3개 브라우저 6개가 통과했습니다.

## 2026-11-09 — 책임 리팩토링 3단계: Grid

- 선택·포커스, 행 이동, 크기 조절, 가상 스크롤 소유자를 분리했습니다. 공통 범위 계산·타입도 UI 컴포넌트와 분리했습니다.
- 크기 조절은 Escape·pointercancel·blur·unmount·보드 변경 시 미리보기를 폐기하고, 정상 해제 시 한 번만 기존 보기 저장 경로로 전달합니다.
- 빌드·구조 검사(629개 파일, 오류 0)·import 검사(389개 모듈, 위반 0) 통과. 기존 크기 손잡이 검사 6개, 새 취소·저장 검사 6개 통과(3개 브라우저). 새 검사의 초기 실패는 초기 보기 저장을 섞어 센 것과 포인터 ID 수집의 capture 누락을 수정했습니다. 전체 시트·전체 회귀 결과는 후속 기록에 합산합니다.

## 2026-11-09 — 책임 리팩토링 2단계: 시트 명령과 화면 이동

- `9de80a5`에서 이어서 행·문서 보존 명령을 `useSheetRowCommands`, 셀·서식·붙여넣기를 `useSheetCellCommands`, 실행취소 전달을 `useSheetUndo`로 분리했습니다. 복사한 행과 서식 브러시 상태/해제는 명령 훅이 소유합니다. 원본 저장·이력·사본 초안은 1단계 담당 모듈을 재사용하며 App에는 UI 상태와 콜백 연결을 남겼습니다. 화면 이동의 메모/문서 저장 조정은 `useWorkspaceNavigation`, URL 기록은 기존 `useWorkspaceRoute`가 맡습니다.
- 24개 명령 함수는 분리 전후 TypeScript 컴파일 본문이 같습니다. 프런트엔드 빌드·타입/미사용 검사, 구조·의존성 검사(383모듈·위반 0)를 통과했습니다. App은 4,063줄에서 2,994줄이 됐습니다. API·DB·저장 형식은 변경하지 않았습니다.
- 세 브라우저의 행 메뉴·공통 서식·선택/실행취소·화면 이동·사본 117건이 통과했습니다. 추가 workspace 45건은 최초 39통과·4실패·2skip으로, 3건은 메모 dialog를 모달로 세는 기존 단언 오류였습니다. Chromium/WebKit의 기준 코드에서도 재현해 열린 dialog 역할로 수정한 뒤 세 엔진 3건이 통과했습니다. WebKit 재인증 후 새 업무 조회 1건은 재실행에서 통과했으며 간헐 실패 원인은 전체 검증에서 추적합니다. skip 2건은 기존 Chromium 전용 실제 클립보드 권한 검사입니다. 전체 Node·Edge·브라우저 마감 결과는 후속 단계의 최종 기록으로 구분합니다.

## 2026-11-09 — #100 후속: 상태·저장 책임 분리와 의존성 검사

- 기준 `e2b2676ea3dcd6365a9472df5cc63de80e2086fa`의 `App`에서 원본 조회·SSE·요청 세대(`useTaskData`), 필터 목록·순차 저장(`useSavedFilters`), 개인 배치 저장(`useSheetLayout`), 원본 저장 전달·실패 입력·재시도(`useSheetOperations`), undo/redo(`useSheetHistory`)를 분리했습니다. 상태와 내부 큐는 담당 훅이 소유하고 App은 명령과 화면을 연결합니다. 이름 입력은 `SavedFilterDialog`가 담당합니다. App에는 선택·서식·행 명령 연결이 남아 있으며 4,782줄에서 4,063줄로 줄었습니다.
- 통합 `components.tsx`를 공용 UI 5개와 인증 2개로 분리하고, 공유 확대 UI를 `ui/`로 옮겼습니다. 동기화 연결 검사 표시·타입과 PostgreSQL 제어 저장소의 `userRecord` 참조도 원래 책임으로 연결해 런타임 import 순환 3개와 시트 → App 역참조 1개를 제거했습니다.
- 새 `check:architecture`는 저장소 내 런타임 import·re-export·문자열 dynamic import의 순환, 프런트엔드 역참조와 브라우저의 간접 서버/Node 의존을 검사합니다. 실제 파일에 금지 의존·순환·누락 import를 넣는 회귀 6건을 추가했고, 기존 저장소 경계 검사는 Edge 진입점과 격리 fixture도 포함하도록 보완했습니다. 현재 378개 모듈에서 위반 0개이며 CI에 연결했습니다. 타입 전용 import, npm 내부·계산된 import 경로는 이 런타임 검사의 범위와 구분합니다.
- 팀 A → B → A 이동 뒤 지연된 필터 조회가 현재 목록이나 오류를 덮던 문제를 조회 소유 범위로 차단했습니다. 성공·503 응답의 새 회귀 2건은 기준 제품 코드에서 모두 실패하고 수정본에서는 세 엔진 모두 통과했습니다. 기존 셀 재시도 검사는 실제 HTTP 본문의 동일성을, 충돌 재적용은 새 operation ID·최신 버전을 추가 확인합니다. 메모 영역의 `dialog` 태그까지 세던 기존 단언 오류는 기준 코드에서 재현한 뒤 실제 열린 모달을 대상으로 수정했습니다. timeout·skip을 완화하지 않았습니다.
- Node.js 22.23.1·npm 10.9.8·PostgreSQL 18.6에서 `TEST_PG_BIN=/tmp/graeboard-pg18/bin npm test` 전체 **719건 통과, 실패·취소·skip 0**을 확인했습니다(약 648초). 프런트엔드 TypeScript/빌드와 Edge 빌드, 구조 검사 618개·오류 0·검토 알림 34개, 변경 파일 Prettier와 `git diff --check`를 통과했습니다. 프런트엔드 빌드에는 기존 대형 chunk 안내가 남아 있습니다.
- 관련 브라우저 **87개 흐름 × Chromium·Firefox·WebKit = 261건**이 통과했습니다. 인증·로그인 유지·외부 로딩·기간/셀 동기화·선택/실행취소·화면 이동·사본 129건, 원본 저장/필터/세션 복구/발표/새 회귀 87건, 동기화 설정 30건, 외부 계정 연결·문서 저장·캘린더 권한 15건입니다. 전체 수집은 기존 43개 spec·엔진별 630건·총 1,890건이며 전체 브라우저 suite를 실행한 결과는 아닙니다.
- 개발 안내에 신규 기능의 폴더 등록 → 공통 서비스/두 저장소 → Node/외부 dispatch·`mutationTeam` → 실제 진입점 검증 순서와 책임 표, 검증 Node 버전을 추가했습니다. 배치 가이드·구성도도 갱신했습니다. 상세 보고서와 원시 증거는 로컬 `draft/refectoring-result/responsibility-refactoring-result.md` 및 `evidence/responsibility/`에 있습니다. DB·API·동기화 저장 형식·의존성/lockfile·고정 전환 소스는 변경하지 않았으며 별도 고정 전환 suite 재실행·운영 배포는 이번 검증에 포함하지 않습니다.

## 2026-11-09 — #103 후속: 대형 충돌의 원본 JSON 표시

- 비교 화면에 이어 원본 JSON을 펼칠 때 전체 텍스트를 한 번에 배치하던 경로를 보완했습니다. `SyncConflictRaw`는 펼친 동안만 세 버전을 직렬화·표시하고 긴 값은 기존 비교 화면과 같은 가상 스크롤 라이브러리를 사용합니다. 긴 JSON 문자열도 조각별로 배치하며 이모지의 서로게이트 쌍, 작은 JSON의 표시 형식, 직접 편집과 기존 해결 흐름을 유지합니다. DB·API·동기화 저장 형식은 변경하지 않았습니다.
- 기준 `fc67629`에서 닫힌 원본 보기에도 전체 JSON DOM이 남는 회귀 검사가 실패했습니다. 수정 후 내부·외부 모드의 900업무×30셀 사본 세 버전과 긴 한글·이모지 문자열의 처음/끝 이동, 키보드 스크롤, 접기/다시 열기, 작은 JSON 일치, 기존 비교·일괄 해결을 Chromium·Firefox·WebKit에서 총 15건 통과했습니다. 긴 줄 측정 후 끝 위치가 밀리는 현상은 끝 기준 고정으로, WebKit ResizeObserver 오류는 프레임별 측정으로 보완했으며 오류를 제외하지 않고 재검증했습니다. 세 엔진의 스크린샷도 확인했습니다.
- 프런트엔드·Edge 빌드, 구조 검사(601개·오류 0), 변경 코드 Prettier와 `git diff --check`를 통과했습니다. 브라우저 검사는 Node.js 22.23.1의 기존 CJS 모듈 로딩 오류를 피하기 위해 기준·수정본 모두 설치된 Node.js 24.18.0으로 실행했으며 프로젝트 런타임·의존성은 변경하지 않았습니다.
- Node.js 22.23.1에서 `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 전체 713건 통과, 실패·취소·skip 0을 확인했습니다(약 649초). Playwright 수집은 기존 43개 spec에 내부·외부 원본 보기 각 1건을 더해 각 엔진 628건, 총 1,884건입니다. 이번 브라우저 실행 범위는 관련 15건입니다.
- 검증에는 임시 DB와 합성 자료를 사용했습니다. 현재 세션에 연결된 개발 브라우저가 없어 실제 개발 사이트의 충돌 화면은 확인하지 못했습니다. 사용자 요청에 따라 새 PR을 만들지 않고 이미 병합된 #103의 후속 변경으로 기록합니다.

## 2026-11-09 — #98 팀 유무 전환의 훅 순서 리뷰 보완

- 같은 `feat/insights`/b8ffc3f 워크트리에서 `updateInsightsTasks`의 본문·의존성·ready/scope 가드를 그대로 두고 팀 없음 조기 반환 앞에 옮겼습니다. 같은 사용자 Workspace가 bootstrap으로 빈 팀/배정 팀을 오갈 때도 모든 훅을 같은 순서로 호출합니다. 기존 날짜 옆 버튼 portal 배치는 유지하며 좁은 화면에서 날짜의 실제 가로 스크롤 후 필터를 여는 검사를 명시했습니다.
- 새 합성 사용자·팀과 별도 관리자 창의 실제 구성원 저장/포커스 bootstrap으로 수정 전 첫 배정의 React #310과 해제의 #300을 각각 재현했습니다(Chromium 2 fail). 전체 문서 요청 없이 같은 로그인 ID·창을 유지하고, 열린 Workspace 설정 상태가 해제/재배정 뒤에도 유지되는지 검사하여 재마운트로 회피하지 않음을 확인합니다. 모든 응답은 격리된 실제 합성 서버에서 받습니다.
- 훅만 고친 첫 집중 검사는 1 pass / fail2였습니다. 첫 배정에서 팀 ID가 없는 필터 조회의 400 거절이 관찰됐으며 기존 보기 조회와 같은 `!teamId` 가드를 필터 초기 조회에 추가했습니다. 다른 실패는 기존 빈 팀 분기에도 열린 설정이 남는 동작을 검사에서 잘못 가정한 것이어서, 기존 상태의 연속성을 검사하도록 바로잡았습니다. 원시 로그·API400/trace 근거를 보존하고 페이지 오류 검사를 유지했습니다. 현재 Chromium 집중 검사는 3 pass / fail0입니다.

- 최종 관련 검사는 **111 pass / fail0 / skip0**(172.20초·Chromium/Firefox/WebKit)입니다. 공유 기간 27건(신규 팀 유무 전환 6건 포함)·기존 인사이트 66건·화면 이동 18건을 실행했으며 신규 6건 모두 페이지 오류 0건입니다. build·build:edge·구조 검사(630파일·오류0·역할 검토36건)·변경 코드/검사 12파일 Prettier·diff 검사를 통과했습니다. 계산/서버/Node 검사 소스는 기존 실제 Node 22.23.1/PostgreSQL 17.11 전체 758 pass 때와 해시 동일하여 이 화면 후속 수정에서 장시간 전체 검사를 반복하지 않았습니다. 이전 174건과 이번 선택 111건을 구분하며, 새 스크롤/배치 geometry·1366/700/390/360px 스크린샷·수정 전/중간/최종 로그와 인계는 Git 제외 `docs/validation/insights-98/shared-period/review-hooks/`에 보존합니다. 전체 17파일을 미커밋 상태로 유지하며 실제 추가 소스 차이는 4파일이고 사용자 미리보기/원본 DB·이미지·4398 서버는 건드리지 않았습니다.

- 후속 훅 위치 확인 요청에서 실제 `src/app/App.tsx`의 콜백 3236행이 팀 없음 반환 3250행보다 앞에 있음을 다시 읽고, 직전 수정/111건 검증 때의 17파일 해시와 동일함을 확인했습니다. 현재 소스를 다시 빌드하고 두 전환을 세 엔진에서 재실행해 **6 pass / fail0 / skip0**(14.12초), 6건 모두 페이지 오류 0건을 확인했습니다. build:edge·구조(630/오류0/검토36)·12파일 포맷·diff 검사도 통과했습니다. 174건은 이전 행 배치 검증으로 구분하고 실제 훅의 수정 전 #300/#310과 동일 소스 111건 및 새 6건을 근거로 남깁니다. 소스/검사는 추가 변경하지 않았고 재확인 명령·절대 경로/행/해시·결과는 `shared-period/review-hooks/reconfirm/`에 보존합니다.

## 2026-11-09 — #98 날짜 옆 보고서 조작부 배치 보완

- 추가 요청에 따라 범위 필터·인사이트 설정을 공유 연간 날짜 선택기 오른쪽 한 행에 붙였습니다. App의 날짜 행에 호스트를 놓고 기존 Insights의 상태·권한·설정 저장·usePopover 이벤트를 portal로 연결했습니다. 인사이트에만 한정한 flex 규칙으로 모바일의 기존 연간 도구 줄바꿈 규칙을 덮으며 날짜 영역은 지역 스크롤하고 두 버튼은 함께 유지합니다. 일반 연간 도구·PeriodPicker·공유 View와 계산·조회·저장 계약은 바꾸지 않았습니다.

- 신규 실제 브라우저 회귀는 수정 전 날짜/버튼 중심 Y 차이 54.5px로 실패했습니다. 수정 후 세 엔진 모두 1366·700·390·360px에서 날짜/버튼 중심이 각각 100/101px로 일치하고 문서 가로 넘침 없이 날짜만 지역 스크롤합니다. 좁은 화면에서 실제 필터로 수치를 바꾸고 Escape·설정 모달·포커스 복귀까지 검사했습니다. WebKit 기본 Tab이 버튼을 건너뛰는 진단을 보존하고 해당 엔진의 전체 컨트롤 탐색인 Option+Tab으로 같은 순서/Enter 동작을 확인했습니다.
- 첫 후속 174건은 173 pass / fail1입니다. Chromium 드롭 검사가 서버 순서만 기다리고 앱의 후속 bootstrap 반영 전에 이전 카드 좌표를 읽었습니다. trace에서 테스트 GET은 20643~20647ms, 앱 GET은 20658~20663ms이고 20657ms UI는 busy 상태이며 좌표는 20660~20664ms에 측정됐습니다. 제품 코드를 바꾸지 않은 같은 검사 3회 재실행은 3 pass였습니다. 서버 저장 순서와 실제 DOM 순서를 모두 검사하도록 드롭 검사를 강화했으며 기존 좌표 오차 2px 기준·미리보기·저장 검사는 그대로 유지했습니다. 보조 함수 보완 중 중단한 실행(23 pass/미실행151·exit130)도 별도로 남겨 성공/기존 skip으로 세지 않습니다.

- 최종 같은 전체 묶음은 **174 pass / fail0 / skip0**(294.90초·세 엔진)이며 인사이트 117건과 순환 달력·화면 이동·메모·사본을 포함합니다. Node 22.23.1·실제 PostgreSQL 17.11의 공유 기간 전체 758 pass 소스/검사는 해시 동일하며 행 배치만의 후속 작업에서 반복 실행하지 않았습니다. 후속 build·build:edge·구조 검사(630파일·오류0·역할 검토36건)·12파일 Prettier·diff 검사를 통과했습니다. 실제 명령·실패/중단/최종 로그·trace·12개 geometry와 데스크톱/좁은 화면 스크린샷·인계는 Git 제외 `docs/validation/insights-98/shared-period/row-actions/`에 보존했습니다. 수동 4398 서버·미리보기/원본 DB·이미지·main은 건드리지 않았고 코디네이터의 독립 검토·커밋·서버 갱신을 남깁니다.

## 2026-11-09 — #98 연간 날짜 선택 공유와 팀별 동적 구성

- `feat/insights`의 `b8ffc3f4eac784edfe8c5a11646550594337bd65`에서 후속 작업했습니다. 상단 주 메뉴의 인사이트 텍스트를 제거하고 연간 제목·연도·전체 업무 통계 오른쪽에 기존 Button/ChartColumn·툴팁·선택 상태를 가진 아이콘을 놓았습니다. App의 `annualHeading`·`dateControls` JSX를 공유하며 같은 View/changeView/moveYear/moveCalendar/PeriodPicker를 사용합니다. 모바일에서 숨기는 기존 heading-actions 밖에 아이콘을 두고, 연간 표의 기존 작업 버튼·검색·서식·필터·격자는 유지합니다. 보고서에는 셀 서식 도구를 노출하지 않습니다.
- 독립 시작/끝 월 입력과 날짜 세션 소유를 제거했습니다. 보고서 필터는 기존 사용자·팀별 세션에 남기고 이전 Insights.period는 무시합니다. `periodForWeeks`가 실제 visibleWeeks의 key/year/month를 내부 문맥에 전달하므로 월/주 범위·숨김·접힘·빈 선택과 선택된 끝점의 착수/완료 집계를 정확히 반영합니다. 1999-12-27은 2000년 첫 달력의 1월, 2026-12-28은 연간/순환 달력에 따라 2026년 12월 또는 2027년 1월에 포함합니다. 업무 전체 기간·진행·목표일 상태는 불러온 전체 작업 주를 유지합니다. 이전 최대 24개월 화면 대신 연간 업무의 순환 12개월을 사용하며 레거시 월 전용 순수 계산 문맥은 호환합니다. DB·저장 차트·View 형식·버전·자료 변환은 없습니다.
- 조회는 선택 주의 Monday/표시 연도가 아니라 연간 달력의 한두 원본 연도를 합칩니다. 따라서 1999년 API를 추가 호출하지 않고, 2026년 업무의 마지막 주가 2027년 1월로 표시되는 경우도 연도별 갱신 뒤 보존합니다. 필터 전 원본 자료를 scope 확인 뒤 App에 전달해 상단 전체 통계를 갱신하고, 현재 순환 달력에 이미 불러온 다음 해 업무의 상세는 기준 연도와 선택 날짜를 유지합니다. 기존 공유 요청·취소·SSE·429/Retry-After와 개인 보기 저장 debounce를 유지하며 설정 저장 중 날짜 이동도 막습니다.
- 임의 ID/표시명의 Option·Number를 가진 두 팀과 실시간 이름/종류 변경을 검사했습니다. 고정 속성별 통계의 참조가 없어지거나 Option이 아니면 유효한 선택으로 돌아가며, 비교·레이더·숫자 후보는 현재 팀 설정과 자료를 따릅니다. Number/숫자 Text가 없으면 공통 측정값만 제공합니다. 저장 차트의 종류 변경·보관 숫자 참조는 경고와 합계를 유지하고 정의·순서를 지우지 않습니다. 분류/category는 기본 선택 우선순위이며 값·팀원 목록을 고정하지 않습니다.
- 정확한 기준 번들의 신규 아이콘/공유 기간 브라우저 검사는 수정 전 1 fail, 기존 계산만 사용한 주차/경계/끝점/빈 선택 회귀 5개도 수정 전 모두 실패했습니다. 현재 집중 계산/매트릭스/기간 검사는 26 pass이며 새 순수 검사 6개를 포함합니다. 다음 해 업무 상세가 기준 연도를 2027년으로 바꾸는 실패도 기존 번들에서 별도로 재현한 뒤 수정했습니다. 로그는 `shared-period/pre-browser.log`, `pre-node-final.log`, `pre-drilldown.log`입니다. 중간 새 fixture의 잘못된 월 이름·초기화·숫자 라벨·옵션 HEX와 View 저장 대기, drillDown 호출 인자 오류도 원시 로그에 남기고 바로잡았습니다.
- 실제 Node 22.23.1·PostgreSQL 17.11의 `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test`는 **758 pass / fail0 / cancelled0 / skip0**(651.76초)입니다. 전체 실행 뒤 Node/shared 소스는 바꾸지 않았으며 후속 보완은 App의 상세 진입·모바일 배치와 브라우저 검사에 한정됩니다. 최종 build·build:edge·구조 검사(630파일·오류0·역할 검토36건)를 통과했습니다. 새 역할 검토 1건은 같은 주제의 Node 계산/브라우저 통합 검사 파일명이며 서로 다른 검증 경계를 유지합니다.
- 첫 세 엔진 171건은 170 pass / fail1입니다. Chrome의 새 순환 달력 검사 보조 함수가 조회 중 disabled인 월에 키를 보내고 기존 전체 선택의 true 하나만 확인한 문제였습니다. trace의 6165/6167ms focus/Enter 당시 disabled 속성이 있고 6182ms에 활성화된 것을 `helper-timing-evidence.json`으로 확인했습니다. 활성 대기와 선택된 전체 월·주 목록/혼합 상태를 검사하도록 보조 함수를 강화했으며 기존 제품의 잠금·집계·시간 제한을 완화하지 않았습니다. 같은 최종 묶음 재실행은 **171 pass / fail0 / skip0**(4.8분)이며 신규 공유 기간 6개×3엔진 18건, 기존 인사이트 96건과 순환 달력·화면 이동·메모·사본의 실제 회귀를 포함합니다.
- 변경 코드/검사 12파일 Prettier와 최종 `git diff --check`를 통과했습니다. 1366px 및 390px의 공통 머리글/달력과 순환 날짜·드릴다운 화면을 합성 자료로 확인했으며 WebKit 좁은 화면의 아이콘도 직접 확인했습니다. 실제 명령·모든 실패/최종 로그·trace·스크린샷과 인계는 Git 제외 `docs/validation/insights-98/shared-period/`에 보존합니다. 이전 넓은 141건의 비정상 결과나 cell-sync 선택자 문제를 이번 성공으로 재분류하지 않습니다. 사용자 편집 복사 DB·이미지·원본 main과 수동 4398 서버는 열거나 변경·재시작하지 않았고 커밋·푸시·서버 갱신은 코디네이터 독립 검토 뒤 작업입니다.

## 2026-11-09 — #98 기본 분석 구성·표 정렬·차트 드롭 위치

- `feat/insights`의 `4888cbad8d3e974579936f4e1f1172cb8e044381`에서 후속 작업했습니다. 인사이트 숫자 열의 머리글·본문·합계는 같은 오른쪽 정렬과 여백을 사용하고 책임자·작업명·상태는 왼쪽 정렬합니다. 보조 통계 표, 한 값/네 값 매트릭스와 실제 업무 목록을 브라우저에서 확인했습니다. 앱 전체 표 스타일은 바꾸지 않았습니다.
- 저장 차트만 기존 `useListReorder`의 격자 전략을 선택합니다. 같은 높이의 수평 이동도 시작하며, 유효한 카드에 옅은 색을 입히고 반 폭/전체 폭·서로 다른 높이·빈 간격을 반영한 실제 도착 칸과 순번을 표시합니다. hover는 카드를 이동하거나 저장하지 않습니다. 드래그 중 실시간 높이 변경·스크롤·크기 변경은 관찰해 투영을 갱신하고 종료/취소 때 해제합니다. 밖/무효/같은 순서 드롭은 저장하지 않으며 Alt+방향키·권한·revision CAS·오류 흐름과 주간 업무/속성의 세로·메모 탭의 가로 기본 동작을 재사용합니다.
- 요약·책임자×속성 비교 다음에 월별 작업 주 합, 선택한 책임자들의 속성별 업무 비중 레이더, 전체 작업 주 기준 기간 분포, 목표일 상태별 업무 수를 기본 분석으로 제공합니다. 기존 보조 표·저장 차트·목록·점검을 유지합니다. 레이더는 분류를 우선 선택하고 범위 내 업무 수/ID 순으로 최초 최대 3명을 고르며 선택 범위와 개인별 100% 분모를 표시합니다. 기존 속성/책임자 필터로 고른 사람은 실시간 갱신에 재선택하지 않습니다. 실제 축이 3~12개 밖이거나 사람이 8명을 넘으면 같은 집계의 표로 대체하고, 실제 0 계열·보관/누락 값·빈 범위를 정직하게 표시합니다.
- 기본 분석은 기존 aggregate/Chart와 드릴다운→연간 상세 경로를 공유합니다. 작업 월/분기는 실제 선택 달력 칸, 기간은 4구간, 목표일은 작업 없음 외 6상태를 0으로 완성하되 업무 ID·분모를 만들지 않습니다. 레이더 빠른 시작도 기존 radar/count/property/owner/series %와 include 필터만 저장합니다. 기존 사용자 차트 배열·순서·내용은 보기만 할 때 바꾸지 않으며 새 테이블·설정 필드·버전·자료 변환은 없습니다. 사용자 편집 복사 DB·이미지, 원본 main 자료와 수동 4398 서버는 열거나 수정·중지하지 않았습니다.
- 수정 전 정확한 기준 번들의 신규 Chromium 통합 검사 3건은 숫자 머리글 왼쪽 정렬·기본 분석 부재·수평 드래그 도착 칸 부재로 실패했습니다(`report-polish/pre-browser.log`). 달력/분포 0칸의 독립 원자료 기대값 검사도 수정 전 실패했습니다(`pre-node.log`). 자체 검토에서는 다른 탭의 차트 값 추가 뒤 도착 칸 높이가 82.1875px 낡는 실패를 재현하고 활성 관찰/정리로 수정했습니다(`pre-live-height.log`). 기존 단언·timeout·skip은 완화하지 않았고 중간 fixture/좌표/선택자 오류와 원시 실패 trace를 보존합니다.
- 집중 계산/매트릭스/격자 검사는 22 pass입니다. 최종 신규 브라우저 10개×세 엔진은 30 pass로 수평/전체 폭/간격 드롭의 미리보기와 실제 저장 위치, 취소/밖/뷰어/팀 전환/키보드/CAS/실시간 높이 변경, 기본 통계의 원자료·기간/필터·분모·축 한도 대체·기존 차트 보존과 편집기 저장을 확인했습니다. 1404·390·360px 실제 SVG 축 경계·가로 넘침·표 정렬을 검사하고 합성 자료 스크린샷을 직접 확인했습니다.
- 인사이트 두 spec과 공통 주간 업무·메모·속성 정렬의 넓은 실행 141건은 135 pass / 4 fail / 기존 skip2입니다(19.2분). Firefox의 기존 메모 3건은 총 30초 제한을 넘겼고 외부 일반 재시도 1건은 초기 loading 화면에서 5초 안에 카드를 찾지 못했습니다. 실패한 메모 3건과 양 사이트 재시도 검사를 원문 그대로 분리 실행한 5건은 22.7초에 모두 통과했습니다. 앞선 138건 시도는 자체 runner를 중단한 50 pass / 6 fail / interrupted1 / skip1 / 미실행80이며 최종 성공으로 합산하지 않습니다. cell-sync 기준 선택자 실패와 이전 WebKit 사본 대상의 일회성 실패는 이번 선택에 없고 기존 근거를 그대로 보존합니다.
- 같은 Firefox 5건을 넓은 실행과 같은 Node 22.17.1로도 재실행해 25.0초에 모두 통과했습니다. 브라우저 넓은 묶음 자체를 단일 성공 실행으로 바꾸어 기록하지 않습니다. `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test`의 첫 전체는 752건 중 747 pass / fail1 / cancelled4 / skip0(3665.00초)였으며 기존 동기화의 20·120·180초 제한과 H5의 enable 500 응답을 남겼습니다. 같은 Node/shared 검사 소스와 단언을 바꾸지 않고 전체를 재실행한 최종 결과는 실제 Node 22.23.1·PostgreSQL 17.11에서 **752 pass / fail0 / cancelled0 / skip0**(857.38초)입니다. SQLite·PostgreSQL 설정/API·권한/CAS·업무 표식·동기화·사본·백업 회귀를 포함합니다. 별도 기준 브리지는 통과했으므로 첫 비정상 결과를 재현된 기준 결함으로 주장하지 않습니다.
- 최종 `npm run build`, `npm run build:edge`, `npm run check:structure`(627파일·오류0·기존 역할 검토35건), 변경 코드 17파일 Prettier와 `git diff --check`를 통과했습니다. 기존 Vite 큰 청크 경고는 남습니다. 실제 명령·최초/중간/최종 실패와 trace·전후 스크린샷·전체 소스 경계와 최종 인계는 Git 제외 `docs/validation/insights-98/report-polish/`에 보존합니다. 전체 브라우저·운영·실자료 검증으로 주장하지 않으며 커밋·푸시·사용자 서버 갱신은 코디네이터 독립 검토 뒤 작업입니다.

## 2026-11-09 — #98 기본 분석·배치 안내 후속 독립 리뷰

- `4888cba` 이후 구현을 회수해 기본 분석→공통 aggregate/renderer/drillDown, 레이더 사람 선택/0계열/표 대체, 빠른 시작의 기존 저장 필드, grid 전용 히트 검사·배치 계산과 포인터 취소·CAS 경로를 독립 검토했습니다. 기존 세로/가로 재정렬 사용처와 비교했으며 추가 수정할 결함은 발견하지 못했습니다. 계산·매트릭스·격자 22건을 별도로 실행해 통과했습니다.
- 최종 전체 Node/PostgreSQL 752건 성공 로그와 신규 세 엔진 브라우저 30건, 빌드/Edge/구조/서식 근거를 대조했습니다. 넓은 브라우저 실행 135 pass/4 fail/기존 skip2와 실패 항목 재실행 5 pass를 별도 실행으로 유지합니다. 이전 실패를 기준 결함으로 재분류하거나 모든 브라우저 검사가 한 번에 통과했다고 기록하지 않습니다.
- 기존 사용자가 수정한 복사 DB의 4398 화면에서 업무 405건·작업 주 739주, 월별 값, 기간/목표일 분포, 기본 세 사람 레이더를 확인했습니다. 숫자 TH/TD의 오른쪽 정렬, 실제 드래그 중 목적지 배경과 두 번째 위치의 예상 크기, Escape 뒤 표시 제거 및 원래 차트 순서 보존을 확인했습니다. 390px 실제 레이더의 축 글자가 카드 안에 들어오고 문서 폭이 390px를 넘지 않습니다. 사용자 데이터·저장 차트를 다시 준비하지 않았고 main 체크아웃도 수정하지 않았습니다.

## 2026-11-09 — #98 비교 보고서 독립 리뷰와 복사 데이터 화면 확인

- 구현을 회수한 뒤 `Insights → InsightsComparison → aggregate → Matrix/Bar → drillDown → 업무 목록`과 편집기 빠른 시작의 기존 저장/CAS 경로를 검토했습니다. 행·열·전체 합계의 원자료 중복 제거, 평균/비율 재계산, 숫자 제외, 빈값과 0/음수, 기간/범위 공유, 기존 표와 저장 계약을 확인했으며 이 변경 범위에 추가 수정 사항은 없었습니다. 원자료 기대값을 쓰는 계산 검사 19건을 독립 재실행해 모두 통과했습니다.
- 작업자의 최종 Node 749건, 인사이트 브라우저 66건, 스크롤 추가 3건과 빌드/Edge/구조/서식 로그를 대조했습니다. 넓은 브라우저 검사 224/228은 전부 통과한 것으로 처리하지 않았습니다. cell-sync 3건의 기준 재현과 별도로 WebKit 사본 편집의 일회성 실패 원시 PATCH/GET을 확인했습니다. 요청한 다른 업무에 값이 저장된 기록이며 기준·현재 각각 20회 재실행은 통과했으므로 원인과 기준 재현은 미확정으로 남깁니다.
- 기존 개발 DB 복사본을 사용하는 4398 실제 화면에서 2026년 업무 405건/작업 주 739주, 매트릭스 행·열 합계, 차별화 교차값과 해당 책임자 16건 목록, 같은 값의 누적 막대 전환을 확인했습니다. 1404px 및 390px 화면을 직접 확인했고 좁은 화면은 페이지 넘침 없이 표 내부 가로 스크롤을 제공합니다. 사용자 편집 자료·기존 저장 차트를 재준비하거나 덮어쓰지 않았습니다. 실자료 스크린샷과 검토 로그는 Git 제외 로컬 검증 경로에만 보존합니다.

## 2026-11-09 — #98 책임자×속성 비교와 보고서 표현 개선

- `feat/insights`의 `9e1a061b8a4fba2f180e092f3a3079e7143ac3b8`에서 후속 작업했습니다. 요약 6개를 좁게 배치하고 책임자×활성 선택형 속성 비교를 기본 화면의 전체 폭에 추가했습니다. 분류를 우선 선택하며 업무 수·작업 주 합·숫자 열 합계를 같은 집계로 매트릭스/가로 누적 막대 전환합니다. 기존 전체 속성 통계와 Top 10·점검은 유지했습니다. 원본/사용자 편집 복사 DB와 수동 4398 서버는 열거나 수정·중지하지 않았습니다.
- 기존 table의 row/column 계약을 재사용해 0·보관/누락/미지정 값, 행·열·전체 합계와 정확한 기여 업무 드릴다운을 지원했습니다. 내부 rowTotals는 ID·주차 집합에서 평균·비율까지 다시 계산하고, 계열 안 %의 행/전체 합계는 원값으로 표시합니다. 새 저장 필드·차트 종류·DB/JSON 버전·변환은 없습니다. 빠른 시작 3개도 기존 table/bar 필드만 저장합니다. 업무 표식·일반 설정 색상·권한/CAS·미리보기·조회 backoff 경로는 유지했습니다.
- 농도 범례·합계 분리·고정 행 이름/머리글·가로 스크롤·탭 숫자·키보드 드릴다운을 구현하고 표 값 1~4개를 지원합니다. 다섯 테마의 최대/중간 농도는 실제 브라우저에서 글자 대비 4.5 이상을 검사했습니다. 막대는 0 길이를 부풀리지 않고 음수/0 기준과 눈금·수치를 표시하며, 평균·비율·최댓값·계열 안 %는 누적 대신 묶음으로 비교합니다. 레이더는 같은 안정적 계열색과 눈금·값·숫자 제외 표시를 사용합니다. 1404·390·360px 합성 자료 스크린샷을 직접 확인했습니다.
- 별도 임시 소스의 정확한 기준 커밋에서 최종 집계 회귀 4개는 모두 실패했고 새 비교 조작부를 사용하는 Chromium 회귀 1개도 실패했습니다(`pre-fix-node-final.log`, `pre-fix-browser.log`). 현재 계산 검사 19개는 모두 통과했습니다. 최초 현재 Chromium 21건 중 실패 1건은 합성 사용자를 생성한 응답의 `user.id` 대신 `id`를 사용한 새 fixture 오류로 수정했으며 로그를 보존했습니다. float 비교 1건은 허용 오차로 고쳤고 기존 회귀 단언·timeout·skip은 완화하지 않았습니다.
- `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test`는 실제 Node v22.23.1·PostgreSQL 17.11에서 **749 pass / fail0 / skip0**(697.75초)입니다. 실제 SQLite·외부 PostgreSQL 설정/API·백업·권한/CAS·생략 보존·사본·Git 동기화 회귀를 포함합니다. 후속 변경은 화면/브라우저 검사만으로 shared 계산 소스는 이 전체 실행 뒤 바뀌지 않았습니다. `npm run build`, `npm run build:edge`, `npm run check:structure`(622파일·오류0·기존 역할 검토35건), 변경 코드 Prettier를 통과했습니다.
- 인사이트·query-policy/외부 로딩·색 메뉴·공통 서식·셀 동기화·화면 이동·사본 편집 8개 spec을 세 엔진에서 새로 실행한 228건은 **224 pass / 4 fail**(5.9분)입니다. 3건은 기존 `cell-sync.spec.ts:259/:281`의 같은 strict dialog 선택자 오류이며 정확한 `fc67629` 기준 재현 증거는 이전 인계에 있습니다. 추가 WebKit `sheet-clone-editing.spec.ts:209/:221` 1건은 첫 업무의 dblclick 뒤 다른 업무 ID로 PATCH가 나간 trace를 보존했습니다. 이번에 바꾸지 않은 사본 경로이며 현재/정확한 기준의 원래 검사 독립 20회는 각각 모두 통과했고, 기준에 GET 응답 40ms 지연을 추가한 진단 10회도 통과했습니다. 그 일회성 실패의 원인은 확정하지 않았고 기준 실패로 단정하지 않습니다.
- 최종 표현 조정 뒤 인사이트 22개×Chromium/Firefox/WebKit은 **66 pass / fail0 / skip0**(1.7분)입니다. 4개 신규 흐름×3엔진 12건을 포함하며 정확한 교차값/합계 목록·연간 상세, 네 값 저장/편집, 0/음수 도형, 비가산 누적 방지와 테마·기간/필터를 검사했습니다. 그 뒤 합성 책임자 18명으로 기존 비교 검사를 확장해 실제 세로 스크롤의 고정 머리글과 가로 고정 행 이름·차트 폭을 세 엔진에서 추가 **3 pass**로 확인했습니다. 앱 소스 변경은 없으며 이 검사의 1404·390·360px 스크린샷도 확인했습니다. 로그·기준 소스 위치·전체 원시 실패/trace·전후 스크린샷·명령/실제 건수와 최종 인계는 Git 제외 `docs/validation/insights-98/matrix-report/`에 보존합니다. 전체 브라우저/운영/실데이터 검증으로 주장하지 않으며 커밋·푸시·배포·사용자 서버 교체는 코디네이터 검토 뒤 별도 작업입니다.

## 2026-11-09 — #98 후속 독립 리뷰와 개발 DB 복사본 준비

- 후속 구현을 회수해 서식 표식의 기본/행/열/셀 우선순위, 일반 채우기의 상속 해제, 정규화와 compact 저장, 실제 SQLite/PG 설정·셀 저장, 복사·초기화·이력·동기화 및 설정 CAS 경로를 독립 검토했습니다. 새 회귀의 수정 전 실패·최종 통과 로그와 실제 호출부를 대조했으며 검토 범위에 남은 수정 사항은 없었습니다. 최종 전체 Node 745건과 인사이트 브라우저 54건의 로그를 확인했습니다. 관련 브라우저 189건 중 기존 cell-sync 선택자 실패 3건은 이전 기준 비교와 구분합니다.
- 메인 체크아웃의 테스트 DB를 읽기 전용 연결과 SQLite online backup으로 별도 파일에 복사했습니다. 미가공 복사본도 따로 보존하고, 테스트 서버는 수정한 복사본과 복사 이미지 디렉토리만 사용합니다. 원본 DB·이미지·main 코드에 쓰지 않았고, 외부 동기화 프로필과 자동 실행을 비워 loopback 4398에서만 구동했습니다.
- 복사본의 활성 업무 439건 중 기존 `#0066cc` 유효 배경을 가진 업무 405건, 작업 주 750개에 기존 셀 API로 업무 표식을 적용하고 재조회했습니다. 전체 기간은 2025·2026년이며 2026년 화면의 작업 주 합은 736입니다. 원본 업무/셀 행 수 484/26,517, 업무 문서 7, 문서 버전 2,352, 연간 메모 4, 사본 4, 사본 문서 18, 일정 2,329와 이미지 파일 2,169개를 보존했습니다. `integrity_check=ok`, `foreign_key_check` 오류 0이며 자료와 스크린샷은 Git 제외 경로에만 보관합니다.
- 복사 자료로 열린 실제 브라우저에서 기간 입력의 한 줄 배치, 범위 필터의 표시와 EDR 선택 시 405→47건 변경, 필터 해제, 테마 아래 업무 색상 배치, 독립 툴바 아이콘을 확인했습니다. 원본 팀·업무는 유지하고 테스트 계정과 팀 차트 5개를 복사본에 준비했습니다. 서버 재시작 후에도 복사 DB는 보존됩니다. 이 로컬 확인은 운영 배포·운영 DB 버전 확인을 대신하지 않습니다.

## 2026-11-09 — #98 사용자 검토: 명시적 업무 표시와 설정/필터

- `feat/insights`의 `f6dd78733765a5eb759e385128e6400f38f81494`에서 후속 구현했습니다. 승인된 선택적 서식 `work: boolean|null`(`wk`)으로 같은 HEX의 일반 채우기와 업무 표시를 구분합니다. 기존 색만 있는 자료는 외형을 유지하고 집계하지 않으며 일괄 보정·테이블/버전 변경은 없습니다. 소스 DB와 코디네이터 소유 검증용 복사 DB는 읽거나 수정하지 않았고 수동 4398 서버도 중지하지 않았습니다.
- 일반 배경 ColorPicker의 업무 프리셋을 제거하고 색별 가방 모양 버튼이 한 번 클릭으로 `{backgroundColor,work:true}`를 저장하게 했습니다. 일반 채우기는 동일 색이어도 상속된 work를 해제하며 글자·폰트·테두리는 유지합니다. strict schema·STYLE_KEYS·정규화·행/열 순서·초기화/실행취소·서식 브러시·행 복사·클립보드 JSON/HTML·사본·JSON/백업·Git 동기화까지 실제 호출 경로에 연결했습니다. PG의 빈 스타일 reset이 적용되지 않던 경로도 SQLite와 같은 ordered reset과 재적용 우선순위로 맞췄습니다.
- 기간 label/input을 한 줄로, 작은 화면의 제목과 조작부는 별도 행으로 놓습니다. 범위 필터는 기존 usePopover와 portal로 헤더 overflow 밖에 배치하고 PropertyFilter를 재사용합니다. 1366·390·360px에서 위치/실제 클릭/집계 변경을 검사하고 스크린샷을 확인했습니다.
- 업무 색상 편집기를 `Settings > General`의 ThemePicker 바로 아래로 옮겼습니다. 기존 팀 일반 PATCH가 색상 배열·필수 settingsRevision을 받아 이름·테마와 원자적으로 저장하고 현재 차트·목표일을 유지합니다. 초안 revision을 고정하고 관리자 설정의 최초 최신 조회 전에 편집기를 마운트하지 않아 stale bootstrap으로 시작하지 않습니다. 충돌 시 초안을 보존하고 인사이트 설정에는 목표일 선택만 남겼으며 미설정 링크는 팀 일반으로 엽니다.
- 수정 전 Chromium 신규 검사2건은 일반 색을 업무로 세는 결함과 label/input 배치에서 모두 실패했습니다(`user-review-fixes/pre-fix-browser.log`). 중간 검사에서 24개월 흐름의 이전 details 선택자를 새 팝오버 역할로 갱신했고, 390px 헤더 줄바꿈과 재진입 직후 관리자 revision 경쟁을 실제 브라우저 실패로 확인해 수정했습니다. 기존 cell-sync 선택자 단언/timeout/skip은 수정하지 않았습니다.
- 첫 세 브라우저 묶음은189건 중185 pass / 4 fail이었으며 새 실패1건은 WebKit의 Escape였습니다. 위치·클릭 단언은 통과했지만 Safari 포인터 클릭은 포커스를 body에 남겨 패널 keydown에 전달하지 않았습니다. 열린 패널에 tabindex/focus를 부여해 수정했고 마지막 같은 명령은186 pass / 기존 선택자 실패3건입니다(5.5분). 인사이트18개×3엔진54건과 새 사용자 흐름5개×3엔진15건은 모두 통과했습니다. 일반 ColorPicker·공통 서식·셀 복사/실행취소·화면 이동·사본 회귀를 함께 실행했습니다.
- 실제 SQLite/PG HTTP·백업, 순수 서식/집계와 Git 왕복을 포함한 집중 검사는47 pass / fail0 / skip0입니다(`node-contracts-2.log`). 최초 집중 검사에는 새 reset의 불필요한 null 표현과 잘못 고른 fixture 테마 `violet`을 바로잡은 중간 실패 로그도 있습니다. 신규 사용자 UI 흐름5건은 Chromium에서 통과했고, 기본 서식 객체에 불필요한 false를 합성하던 후속 호환성 수정은 기존 행 삽입/복사와 새 표식13건으로 통과했습니다. 첫 전체 실행은745건 중744 pass / 1 fail로 기존 행 삽입의 기본 서식 객체에 합성한 work:false가 드러났고, 기대값을 바꾸지 않고 구현을 수정했습니다. 수정 후 마지막 `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test`는745 pass / fail0 / skip0(650.76초)이며118개 Node 파일 전체를 다시 실행했습니다(`node-full-final.log`).
- 최종 `npm run build`, `npm run build:edge`, `npm run check:structure`(615파일·오류0·역할 검토35건), 변경 코드 Prettier와 `git diff --check`를 통과했습니다. Vite의 기존 큰 청크 경고는 남습니다. 전체 브라우저 수집은44파일·1,932건이며 이 전체를 실행한 것은 아닙니다. 실제 명령·중간/최종 로그·브라우저 실패 trace·세 엔진/1366·390·360px 스크린샷·API 인계는 Git 제외 `docs/validation/insights-98/user-review-fixes/`에 보존합니다. 이전 코디네이터 재현 파일3개도 SHA-256 동일합니다. 커밋·푸시·배포·복사 DB 보정·사용자 서버 교체는 코디네이터에게 남겼습니다.

## 2026-11-09 — #98 최종 리뷰와 개발 자료 대조

- 구현 에이전트로부터 변경을 회수해 계산·차트·설정 권한/CAS·SQLite/PG 저장·동기화·사본 제외·실시간 갱신·업무 상세 이동 경로를 독립 검토했습니다. 확인한 두 결함을 수정하도록 다시 전달했고, 수정 전 실패/수정 후 통과한 회귀 근거와 최종 소스를 재검토했습니다. 같은 Chromium 재현에서도 숫자 레이더의 `제외 1건`과 429 이후 반복 조회 중단을 확인했으며 페이지 오류는 없었습니다.
- 메인 개발 체크아웃의 `.env`에 지정된 테스트 DB를 `DatabaseSync({readOnly:true})`와 `query_only` 읽기 트랜잭션으로 확인했습니다. 초기화·migration·정리·서버 쓰기는 실행하지 않았습니다. 이 개발 DB는 SQLite v34, 팀 설정 JSON 4,466바이트였으며 운영 DB의 버전 확인으로 간주하지 않습니다.
- 업무 색상 `#0066cc`와 목표일 속성은 메모리에서만 적용했습니다. 이슈 기준일 2026-11-08을 재현하면 전체 439·작업 있음 405·작업 없음 34, 작업 주 750·평균 1.85185·중앙값 1·최장 14주(3건), 완료 394·진행 중 11, 지연 69/331·20.8459%·평균 지연 2.1884주가 일치합니다. 목표일 상태별 건수, 분류/업무유형별 원자료 건수와 작업 업무 평균, 익명 책임자 작업 주 합도 이슈의 대조값과 일치했습니다. 실명·업무 제목·개인별 지연율은 기록하지 않았습니다. 현재 2026-11-09는 새 주이므로 같은 자료의 완료 405·진행 중 0으로 바뀌는 것도 확인했습니다.
- 검증용 서버에는 운영/개발 DB를 연결하지 않고 기존 e2e 스크립트의 새 임시 합성 DB와 예시 업무·차트 5종을 사용합니다. 개발 자료의 읽기 전용 대조와 별개입니다. 검토/대조 근거는 Git 제외 `docs/validation/insights-98/development-readonly-results.json`과 `review-fixes/coordinator-findings-fixed.json`에 보존합니다. 전체 Node 736건, 후속 Node 58건, 인사이트 브라우저 39건, 기존 기준에서도 재현된 브라우저 선택자 실패 3건의 범위는 아래 기록과 같습니다. 운영 배포는 수행하지 않았으며 실제 운영 DB 버전 확인은 남아 있습니다.

## 2026-11-09 — #98 독립 리뷰 수정

- 리소스 SSE 갱신의 실패가 `useResourceSync`의 150ms 재시도로 이어져 인사이트 GET과 bootstrap이 반복되는 결함을 수정했습니다. `useInsightsData`에서 기존 site/query-policy·ApiError의 Retry-After를 사용하고, 내부 7초/외부 30초 보완 주기와 일반 오류 대기·429 최대 대기를 적용했습니다. 같은 팀·연도 범위의 자동 갱신은 대기 기한 전에 HTTP를 보내지 않으며 업무/설정 요청을 공유합니다. 연도 추가·공유 취소·팀 전환·늦은 응답 보호와 기존 셀 실시간 병합은 유지합니다. Workspace의 탭 복귀 회원정보 bootstrap 1회는 기존대로 남깁니다.
- 숫자 레이더에 막대와 같은 `제외 N건` 표시를 추가했습니다. 실제 저장 차트와 편집 미리보기에서 Text `1`·`완료`·`3`과 빈값을 집계해 제외 1건을 확인합니다. 빈값을 제외 2건으로 세지 않습니다.
- 브라우저 통합 검사 5개를 추가했습니다. 실제 팀 설정 PATCH→SSE 실패, 60초 Retry-After 표시/조기 GET·bootstrap 차단/자동 복구와 보류한 복구 요청 공유, 내부/외부 보완 주기와 503 대기를 검사합니다. 최초 수정 전 Chromium은 5 fail이며 가상 58초 동안 업무 GET 360회/361회를 관찰했습니다(`review-fixes/pre-fix-chromium.log`). 최종 검사 코드로 수정 전 두 런타임 파일만 복원하고 재빌드한 실행도 5 fail입니다(`pre-fix-final-chromium.log`): 포커스 뒤 bootstrap 예상 4회/실제 7회, 내부 보완 조회 지연, 외부 일반 오류 복구 지연, 레이더 제외 표시 누락을 각각 재현했습니다. 실행 후 수정 파일을 복원하고 빌드를 통과했습니다.
- 중간 수정 후 Chromium 검사 3회는 기존 회원정보 조회와 성공 후 별개로 시작할 수 있는 갱신까지 한 요청으로 가정한 단언 때문에 각각 2 fail / 3 pass였습니다. 실제 흐름에 맞춰 회원정보 확인 1회를 별도로 검사하고, 성공 응답을 보류한 동안 SSE·주기 소비자의 요청 공유를 단언했습니다. 원시 실패 로그를 보존했으며 기존 회귀 단언·timeout·skip은 수정하지 않았습니다.
- `node --test --test-concurrency=1 tests/site/frontend-query.test.mjs tests/events/event-stream-client.test.mjs tests/events/event-stream-broker.test.mjs tests/insights/insights-calculation.test.mjs`는 58 pass / fail0 / skip0입니다. 이 후속 수정은 브라우저 훅·렌더링·브라우저 검사와 문서에 한정되며 Node/shared/저장 경로는 바꾸지 않았습니다. 앞선 전체 Node/실제 PG 736 pass는 최초 구현 당시 검증으로 보존하고 후속 전체 재실행으로 주장하지 않습니다.
- `E2E_PORT=4398 npx playwright test tests/browser/insights/insights.spec.ts tests/browser/platform/api-errors.spec.ts tests/browser/platform/external-loading.spec.ts tests/browser/sheet/cell-sync.spec.ts`는 Chromium/Firefox/WebKit 합계102건에서99 pass / 3 fail입니다(2.5분). 인사이트는13개×3엔진39 pass이며 신규5개×3엔진15건을 포함합니다. 나머지 실패3건은 모두 앞서 기준 SHA에서 재현한 `cell-sync.spec.ts:259`의 동일한 `locator('dialog')` strict 오류이며 현재 trace와 기준 비교를 보존했습니다. 조회 정책·로딩 기존 회귀에는 실패가 없습니다.
- 후속 `npm run build`, `npm run build:edge`, `npm run check:structure`(613파일·오류0·역할 검토35건), 변경 코드 Prettier와 `git diff --check`를 통과했습니다. 전체 브라우저 수집은44파일·1,917건이며 이 전체를 실행한 것은 아닙니다. 로그·수정 전/후 소스·실패 trace·명령/건수 JSON과 최종 인계는 Git 제외 경로 `docs/validation/insights-98/review-fixes/`에 남겼고 기존 코디네이터 재현 파일3개는 SHA-256 동일함을 확인했습니다. 운영/실데이터 미검증 한계는 그대로이며 커밋·게시·배포·사용자 테스트 서버 기동은 하지 않았습니다.

## 2026-11-09 — #98 연간 업무 인사이트

- 승인받은 팀 설정 JSON의 선택 항목 `insights`만 추가했습니다(업무 색상·목표일 기준·팀 차트). SQLite v34·JSON 반출 v7과 PostgreSQL migration 번호·기존 데이터는 유지하며 운영 반영·변환·배포는 하지 않았습니다. 작업은 `fc67629338b74c6c6d54990fb76f42c6bbbdccfe` 기준의 별도 `feat/insights` 워크트리에서 수행했습니다.
- `/insights`와 주 메뉴, 기존 화면 전환 prepare 흐름, 고정 통계·데이터 점검·다섯 차트·즉시 미리보기·CRUD/복제/순서·원본 업무 상세 이동을 구현했습니다. 700px 이하는 한 열과 표 스크롤, 차트 편집은 넓은 화면에만 제공합니다. 팀장/시스템 관리자만 저장하고 팀원/열람자는 임시 미리보기만 사용합니다. 기간·범위 필터는 사용자·팀별 세션에만 유지합니다.
- `cell()` 서식 상속, 정확한 정규화 HEX, 미래 주·KST 이번 주·금요일 월 귀속·전체 업무 기간/상태와 선택 범위 작업 주의 분리·숫자 제외·보관/누락 속성 경고를 적용했습니다. 연도별 실제 GET에서 다른 연도 셀의 반환을 SQLite·PG HTTP로 확인했고 기존 API와 SSE를 재사용해 중복 ID·공유 조회·변경 없는 행/파생값·취소와 늦은 응답을 처리합니다. 데이터 점검의 작업 없음은 불러온 연도의 필터 자료, 책임자 미지정은 선택 범위 기준입니다.
- 공통 Zod·prepareSettings와 양쪽 repository의 기존 권한/revision CAS를 사용합니다. 속성·서식·테마 저장, 실제 백업·JSON 반출과 Git/SQLite/PG 왕복의 보존을 검사하고 SheetClone 생성·가져오기 스냅샷은 제외했습니다. ColorPicker 업무 프리셋은 시트 툴바의 배경색(행·열 포함)에만 넘기며 최근 색·글자/테두리/옵션 메뉴의 기존 동작을 유지합니다.
- 마지막 화면 비교에서 완료 카드와 표 합계의 드릴다운 범위가 넓은 점을 수정했습니다. 값별 기여 업무와 선택 계열을 반영하고 단위 검사·세 브라우저 회귀를 추가했습니다. 표의 합계·평균·중앙값·비율은 원자료에서 다시 계산하며 수치 열 레이더는 음수도 공통 축 범위로 표시합니다.
- 확인된 개발 DB·운영 접속 대상이 제공되지 않아 실제 운영 DB 버전·팀 설정 크기와 이슈의 2026-11-08 개발 DB 관찰값 대조는 실행하지 않았습니다. 당시 값과 2026-11-09 KST 상태의 일치를 주장하지 않으며 실제 사용자 이름·업무 제목·개인 통계를 자료에 남기지 않았습니다. 검증은 임시 합성 DB만 사용했습니다.
- 실제 Node v22.23.1·PostgreSQL 17.11(`/opt/homebrew/opt/postgresql@17/bin`)에서 `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test`를 두 번 실행했고 각각 736 pass / fail0 / skip0입니다(최종 666.38초). 마지막 전체 실행은 값/계열 드릴다운 수정과 회귀 단언을 포함합니다. 별도 `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin node --test --test-concurrency=1 tests/insights/*.test.mjs`는 계산15건·실제 SQLite/PG HTTP 및 백업8건, 총23 pass / fail0 / skip0입니다. 최초 fixture의 배치 필수 필드·공통 서식 revision·압축 JSON 해제·`schemaVersion` 이름과 상속 예상값을 바로잡은 중간 실패 로그도 보존했습니다.
- `E2E_PORT=4398 npx playwright test tests/browser/insights/insights.spec.ts tests/browser/platform/color-picker.spec.ts tests/browser/sheet/common-formatting.spec.ts tests/browser/sheet/workspace-navigation.spec.ts tests/browser/sheet/cell-sync.spec.ts tests/browser/sheet-clones/sheet-clone-editing.spec.ts`는 Chromium/Firefox/WebKit 합계147건에서144 pass / 3 fail입니다. 3건 모두 기존 `cell-sync.spec.ts:259`의 `locator('dialog')`가 메모 region과 충돌 모달 두 개를 잡는 strict 선택자 실패이며 정확한 기준 `fc67629338b74c6c6d54990fb76f42c6bbbdccfe`의 별도 Git archive/build에서도 같은 세 엔진·같은 오류로 재현했습니다. 기존 단언·timeout·skip은 수정하지 않았습니다.
- 마지막 계열 색상과 날짜 고정 회귀를 포함한 `E2E_PORT=4398 npx playwright test tests/browser/insights/insights.spec.ts`는 신규8개 흐름×3엔진,24 pass / fail0입니다. 미설정 팀장/팀원, 기간·필터 세션 복원, 색 설정/배경 프리셋/수치 반영과 글자·테두리 제외, 다섯 차트 CRUD/복제/순서·상세, 열람자 임시 미리보기, 다른 탭 SSE, CAS 초안 보존, 느린 조회/팀 전환 및 값·합계 드릴다운을 확인했습니다. 상태 검사는 고정 KST 시각으로 미래 실행 시 날짜에 따른 실패를 피합니다.
- `npm run build`, `npm run build:edge`, 변경 코드 Prettier, `git diff --check`를 통과했습니다. 구조 검사는613파일·오류0·역할 검토35건이며 신규 Insights 화면/계산/CSS의 확장자 유사 이름은 배치 가이드에 역할을 기록했습니다. 전체 수집은 Node117파일·Playwright44 spec/1,902건이며 전체 Playwright1,902건을 실행했다는 뜻은 아닙니다. Vite의 기존 대형 청크 경고는 기준 빌드에도 있습니다.
- 원시 로그·스크린샷·기준/현재 실패 trace·비교 JSON·인계 기록은 Git 제외 경로 `docs/validation/insights-98/`에 보존했습니다. 테스트 서버는 모두 임시 DB로 종료했고 사용자 최종 테스트 서버 기동은 독립 리뷰 후 코디네이터에게 남겼습니다. 기존 서버는 중지하지 않았습니다.


## 2026-11-09 — #105 감독 리뷰: 배포 CLI의 버전 간 호출 계약 복원

- 정기·수동 workflow 정의와 fork sync 결과 checkout SHA가 다른 버전일 때 P7에서 이동한 배포 CLI를 찾지 못하는 회귀를 수정했습니다. 구현 바이트를 바꾸지 않고 `scripts/team-site-deploy.mjs` 자체를 원위치로 고정했으며 두 workflow 호출·설치 안내 명령·문서·manifest의 keep entry와 정확한 경로 예외를 맞췄습니다. wrapper·복제는 없습니다. 최종 P7은 32개 이동과 외부 호출 계약 1개 고정으로 완료했으며 P4~P8 기존 이동은 402개입니다. 아래 33개/403개 기록은 수정 전 단계의 실제 이력입니다.
- `7fec065`의 실제 workflow·CLI와 현재 파일로 구·신 workflow × 구·신 checkout 4개 조합을 실행하는 회귀를 기존 배포 suite에 추가했습니다. 수정 전 양방향 교차 조합의 실제 `--check`와 마지막 배포 명령은 MODULE_NOT_FOUND/exit1, 같은 버전 조합은 exit0을 재현했습니다. 수정 후 네 조합 모두 설정 확인 exit0·누락 설정 거절 exit1·마지막 배포 명령 exit0입니다. 외부 실행 파일과 상속 자격 증명 없이 fake 설정·로컬 subprocess stub으로 검증했고 실제 배포는 하지 않았습니다. 실제 옛 release `0a313fe8944c159987a6dea7c0d2b62fac1f04b3`의 동일 CLI도 별도 모형에 포함해 수정 전6조합 중 교차3조합 실패 → 수정 후6조합 모두 통과를 확인했습니다. 구조 CI에도 배포 suite를 포함했습니다.
- 실제 Node v22.23.1에서 배포 suite 12 pass와 설치 안내/도구/수집/저장소 import 경계를 포함한 관련 6개 suite 46 pass / fail0 / cancelled0 / skip0, CI와 같은 선택 명령도30 pass, 기본/P8 구조 600개·오류0, diff 검사를 통과했습니다. 기존 배포7건은 CLI 경로·서식 외 AST 차이0도 확인했습니다. 새 회귀는 상위1건·조합 하위4건이며 기존 배포7건을 유지했습니다. Node 수집 파일115개·브라우저43 spec과 assertion/timeout/skip·DB/lockfile/migration은 유지합니다.
- 전체 Node708 pass·고정 전환16 pass·브라우저 최초75 fail(기준 동일48 + 기준/현재 재실행 통과27)은 아래 기존 소스(`acc878e22d7a7e7e7100c04ff9dc5e2580a668ba`, 문서 최종 `201513d60e08ac89903d7ca27ce2233f582e87cd`와 검사 관련 tree 동일) 검증입니다. 이번 경로 복원 뒤의 전체 재실행 결과로 바꾸지 않습니다. 앱 실행 변경은 설치 안내의 CLI 문자열·주석뿐이며 기존 소스와의 정확한 차이·원시 로그는 `/tmp/graeboard-code-organization-rest-100-evidence/worker-review-fix-23d2f7c8d473/`에 별도 보존했습니다. 운영 전환·배포·main/release 병합은 후속 작업입니다.

## 2026-11-09 — #100 P4~P8 최종 검증과 인계

- P4 shared 45개, P5 업무 API/저장소 109개, P6 sync 48개, P7 scripts 33개, P8 기존 검사/helper 168개와 새 현재 앱 호환성 suite 1개를 파일명·공개 계약을 보존해 모두 분류했습니다. P1~P3의 138개 배치는 유지했습니다. 기준608개 중 고정 소스로 분리한18개를 removals에 기록했고 원래16개 보호 hash·package-lock·배포 SQL/checksum은 그대로입니다. 최종 구조 대상600개, basename/대소문자 목적지 충돌/누락0입니다.
- 실제 Node v22.23.1·PostgreSQL18.6(`/tmp/graeboard-pg18/bin`)에서 `TEST_PG_BIN=/tmp/graeboard-pg18/bin npm test`를 전체 실행했고 마지막 PG 준비 오류 안내 보완 후 최신 코드에서 다시 실행했습니다. 두 번 모두708 pass / fail0 / skip0입니다(각630초). 기준717건에서 전환 unit12건을 고정 소스로 분리하고 구조/고정 소스 회귀3건을 추가한 수이며 일반 권한/migration suite3개는 유지했습니다. Node 파일 수는116−2+1=115개입니다.
- `TEST_PG_BIN=/tmp/graeboard-pg18/bin npm run test:cutover:frozen`은 exact HEAD/clean tree와 lockfile/원본16 hash를 검증한 전체 고정 Git source에서 원래 전환16건 pass / fail0 / skip0입니다. 현재 앱의 별도 호환성 suite는 같은 고정 도구로 전환한 f744ead 합성 자료를 최신 SQLite/외부 PG API에서 읽고 수정·동기화 재개·protocol4 전환·checkpoint 신규 합류/복구하는 원래 단언을 유지하며 전체708건에 포함됩니다.
- Playwright는43 spec·각 엔진626건/총1,878건을 이동 전후 파일·제목·프로젝트까지 일대일 대응하고 Chromium→Firefox→WebKit 순서로 전체 실행했습니다. 최초 결과는 Chromium600 pass/25 fail/1 skip, Firefox588/24/14, WebKit588/26/12로 총1,776 pass/75 fail/27 기존 skip입니다.
- 최초 실패75건을 정확한 기준`7fec065`의 별도 source/build/DB에서 같은 엔진으로 비교했습니다. 엔진별16건, 총48건은 오류 문구·실제 소스 줄·테스트 내 위치가 모두 같게 재현됐습니다. 기준에서 통과한27건(9/8/10)은 현재 소스 재실행에서도 모두 통과했습니다. 신규로 지속 재현되는 차이는 관찰하지 않았으며 이27건의 타이밍·실행 순서·상태 원인은 확정하지 않았습니다. 최초 실패는 로그/trace/스크린샷으로 그대로 보존했습니다. 43 spec의 skip/fixme/slow/setTimeout26개 호출 변경0도 확인했습니다. assertion·timeout·skip 변경으로 결과를 맞추지 않았습니다.
- `npm run build`, `npm run build:edge`, 기본 구조 검사와 `--migration-phase P8`, `git diff --check`를 통과했습니다. runtime401개를 같은 방식으로 정규화한 코드·해석된 import/동적 import·Worker URL·비존재 출력 경로 비교에서 앱 차이/새 graph·SCC 변화0입니다. 차이는 구조 검사기의 명시적 제거 manifest 지원과 필요한 CLI 경로 문구입니다. 오래된 참조는 과거 BASE archive/수동 source-root probe의 명시적11개뿐이고 불필요한 참조0, 새 local 문서 broken link0입니다.
- 원시 증거와 전체 명령/이동 목록/비교/최초 실패 보완 기록은 `/tmp/graeboard-code-organization-rest-100-evidence/worker-c8ca19c5734d/`의 Markdown/JSON handoff와 각 로그에 보존했습니다. 원본/고정 워크트리와 사용자 개발 서버는 수정·중지하지 않았습니다. 실제 운영 전환·배포·main/release 병합은 하지 않았으며 운영은 리팩토링 후 별도 작업입니다. 수동 Deno probe/전체 수동 부하 도구와 실제 cloud/운영 데이터 검증도 이 결과와 구분합니다.

## 2026-11-09 — #100 최종 상대 경로 점검

- 성능 도구의 아직 존재하지 않을 수 있는 `docs/validation/` 출력 폴더도 scripts/performance 위치에서 기존 저장소 루트로 해석하도록 보완했습니다. 상대 경로 비교에 비존재 출력 디렉터리를 포함했습니다. 실제 대규모 부하 실행은 하지 않았고 URL 해석과 기준 실행 코드/경로 정규화 비교로 확인했습니다.

## 2026-11-09 — #100 P8 검사·fixture/helper 배치와 수집 보존

- 기존 Node/Playwright/helper 168개와 현재 앱 호환성 suite 1개를 기능별로 이동했습니다. 수집기·소스 직접 읽기/변환 로더·재시작 서버·CI와 현재 문서를 갱신하고 legacy schema helper·수동 Deno probe를 support에 보존했습니다.
- baseline 116개 Node suite에서 전용 전환 2개를 고정 소스로 분리하고 현재 앱 호환성 1개를 추가해 115개를 수집합니다. 일반 3개 suite는 유지했습니다. 이동 전후 브라우저 43개 spec·각 엔진 626건(총 1,878건)의 파일 대응·제목·프로젝트 차이와 Node 누락/중복은 0입니다.
- 검증: P8 구조 600개/오류 0, 수집/경계/소스 로더 선택 검사 60건 pass/fail 0/skip 0. 고정 소스의 exact Git HEAD/clean tree·원본 hash 변조 실패·누락 history 명시 실패 회귀도 추가했습니다. 전체 Node·빌드·브라우저 결과는 최종 검증 기록에 별도로 남깁니다.

## 2026-11-09 — #100 P7 개발·배포·운영 도구

- 기존 scripts 33개를 admin/deploy/performance/sync/testing/transfer로 이동했습니다. npm·CI·Playwright webServer·운영 문서·설치 안내의 실행 명령과 소스 기준 상대 경로를 갱신했습니다. CLI의 직접 실행 분기와 환경/데이터 경로 의미는 유지합니다.
- 검증: P7 구조 600개/오류 0, strict PG 실행기·재귀 수집·배포·SQL 초기화·외부 가져오기·프로토콜 전환·백업 선택 검사 21건 pass/fail 0/skip 0. 기준 import/Worker URL graph 차이 0이며 AST 차이는 구조 검사기와 필요한 배포 명령 문구 갱신으로 한정됩니다.

## 2026-11-09 — #100 P6 이식 가능한 동기화와 Node/외부 호스트

- sync 48개를 core 17개·Node 20개·외부 11개로 이동했습니다. 직접 허용 portable 16개·공통 서비스/규칙 14개의 정확한 경로와 간접 의존 제한, background Worker·동적 import·설치 안내 읽기 경로를 유지했습니다.
- 과거 성능 BASE archive의 경로는 보존하고 수동 Deno probe는 입력 source root의 현재/과거 배치를 명시적으로 구분했습니다. 자동 수집에는 probe를 포함하지 않습니다. 경계 검사 모형의 문자열 import도 새 실제 경로로 갱신했습니다.
- 검증: P6 구조 600개/오류 0, 프로토콜 3/4·checkpoint·백업·사람 참조·내부/외부 Git/PG 왕복과 import 경계 선택 검사 66건 pass/fail 0/skip 0, tooling 결함 탐지 10건 pass. 기준 런타임 AST와 import/Worker URL의 앱 차이 0입니다.

## 2026-11-09 — #100 P5 인증·제어·이력·이관과 이벤트 경계

- P5 나머지 인증·계정/제어·감사/정리·이관·HTTP/SSE 라우트와 저장소를 분류해 총 109개 이동을 완료했습니다. 진입점과 공통 database adapter, 배포 SQL·checksum은 유지했습니다.
- 검증: P5 구조 600개/오류 0, 실제 SQLite/PG 권한·제어·이력·이관 및 import 경계 선택 검사 15건 pass/fail 0/skip 0. 기준 런타임 AST와 import/Worker URL 비교의 앱 차이 0입니다.

## 2026-11-09 — #100 P5 업무·사본·설정 저장 경계

- 업무·셀·필터·설정·사본의 Node/외부 라우트와 공통 서비스, SQLite/PG repository를 분류했습니다. API·권한·CAS·서식/사본 저장 및 공통 서비스 경계는 유지합니다.
- 검증: 구조 오류 0, 실제 SQLite/PG 업무 명령·저장·설정/필터·사본 계약 및 사이트 일치·import 경계 선택 검사 17건 pass/fail 0/skip 0. 기준 런타임 AST와 import/Worker URL 비교의 앱 차이 0입니다.

## 2026-11-09 — #100 P5 문서·일정 라우트와 저장소

- 문서·메모·이미지 준비 Worker와 일정의 Node/외부 라우트, 공통 서비스, SQLite/PG repository를 대응표대로 이동했습니다. 공통 서비스는 server/storage, PG 구현은 worker/storage 경계를 유지했습니다.
- 검증: 구조 오류 0, 실제 SQLite/PG 문서·일정 저장 계약과 task-documents·import 경계 선택 검사 57건 pass/fail 0/skip 0. 기준 런타임 AST와 정적/동적 import·Worker URL 비교에서 앱 차이 0입니다.

## 2026-11-09 — #100 P4 shared 도메인 배치

- 대응표의 shared 45개를 파일명·공개 심벌 그대로 기능별 폴더로 이동하고 브라우저/Node/Edge import와 현재 문서 참조를 갱신했습니다. 루트 통합 계약 5개와 실행 환경 경계는 유지합니다.
- 검증: P4 구조 600개/오류 0, 프런트엔드 빌드 성공, 사본 저장·동기화·사이트 일치 및 import 경계 선택 검사 30건 pass/fail 0/skip 0. 고정 소스 원본 전환 suite는 Git metadata를 갖춘 전체 detached checkout으로 보완한 뒤 16건 pass/fail 0/skip 0입니다.
- 기준 `7fec065`의 런타임 401개 AST와 정적/동적 import·Worker URL을 대응 경로로 정규화해 비교했습니다. 의미 변경은 구조 검사기의 명시적 제거 manifest 지원뿐이며 앱 모듈·실행 import graph 차이는 0입니다.

## 2026-11-09 — #100 후속: 한시적 전환 소스 분리

- 최신 앱의 도구 5개·원본 fixture 11개·전환 전용 suite 2개와 npm 실행 명령을 분리했습니다. 원본 16개 hash를 변경하지 않고 고정 커밋/lockfile 검증 설정으로 보관합니다.
- 일반 권한·SQLite/PG migration suite 3개는 그대로 유지하고 변환 생성/CLI 실행만 전체 고정 소스에 연결했습니다. 기존 cutover suite의 현재 앱 API·동기화·checkpoint 복구 단언을 호환성 suite로 유지했습니다.
- Git 전체 소스 재현과 고정 suite 실행 명령, 누락/의존성 불일치 시 실패, CI 전체 history 준비 및 manifest의 명시적 제거 기록을 추가했습니다.
- 검증: 일반 3개·현재 앱 교차 검증·기존 tooling 선택 실행은 33건 pass/fail 0/skip 0, P3 구조 검사는 소스 600개·오류 0입니다. 이후 추가 tooling 검사는 다음 단계에서 재검증합니다.

## 2026-11-09 — #100 후속: 운영 전환 소스 고정 정책

- 사용자 지시에 따라 개발 SheetClone 전환 완료와 운영 전환 예정 상태를 구분하고, 운영 전환을 P4~P8의 선행 조건에서 해제했습니다.
- 전체 커밋 `7fec065d1adc241da29d54474af06b390d12d72b`와 lockfile·원본 보호 hash를 미래 전환 기준으로 고정했습니다. 도구 일부 복사·import 수정·digest 변경 없이 별도 checkout에서 실행·재개합니다.
- 고정 소스와 최신 앱의 분리, 일반 회귀 유지, 최신 앱과 전환 결과의 교차 검증, 실제 환경 파일·절대 DB/Git/이미지/journal 경로와 전환 후 앱 배포 순서를 문서화했습니다. 이 변경은 운영 DB/Git 전환이나 배포를 실행하지 않습니다.
- 검증: 문서의 종전 P4 차단 조건과 소스 실행 위치를 대조했고 `git diff --check`를 수행했습니다. 고정 소스의 합성 전환 회귀 16건 통과는 감독이 준비한 별도 증거이며 후속 앱 호환성 검사를 대신하지 않습니다.

## 초기 검증 기록

초기 저장소 등록 시점의 검증(2026-10-09): 빌드 성공, API·도메인·백업 검사 **43건**, Chromium·Firefox·WebKit의 **45개 흐름 × 3종 = 135건** 통과. 임시 DB를 이용한 로그인 화면·브라우저 제목·메뉴·하단의 그래보드 표기와 XLSX·CSV·JSON 파일명, 엑셀 작성자 정보도 확인했습니다.

## 셀 서식과 저장 성능

2026-10-12, 기준 커밋 `5a79eaf`와 v14 코드를 같은 합성 업무 100행으로 비교했습니다. 임시 메모리 SQLite DB·로컬 HTTP 서버를 각각 만들고 2,000셀 공통 서식 변경을 번갈아 실행했습니다(준비 4회, 측정 24회, Node.js v22.23.1). 요청 인코딩부터 응답 해석까지의 중앙값은 31.24→29.16ms, P95는 34.75→32.62ms였습니다. 마지막 작업 기준 요청 JSON은 830,105→214,310바이트, 응답 JSON은 1,676,634→443,003바이트, 이력·재시도 저장 본문은 1,676,685→443,076바이트로 줄었습니다. gzip(level 1) 응답은 23,505→17,572바이트입니다. 공백 주차에 null 테두리가 채워진 별도 합성 행은 54→4셀로 저장되고, 응답 JSON은 6,937→591바이트였습니다. 같은 환경의 비교값이며 운영 네트워크·디스크 지연의 보장은 아닙니다. 상세 결과는 `docs/validation/compact-storage-performance-20261012.json`에 있습니다.

공통 서식의 범위 판정은 요청별로 행·열·제외 열을 `Set`으로 한 번 인덱싱하고 재사용합니다. 각 셀마다 선택 행 배열 전체를 다시 검색하지 않습니다. 2026-10-13 로컬 Node.js 22.23.1·메모리 SQLite·HTTP API에서 10,000행, 기존 190,000셀에 배경색 공통 규칙을 적용한 3회 측정의 중앙값은 10,227.75→335.82ms로 줄었습니다. 요청 인코딩부터 응답 해석까지 측정했으며, 요청·응답 크기와 셀 레코드 수는 동일합니다. 운영 환경의 지연 보장은 아닙니다.

압축 응답을 풀 때는 참조가 바뀌는 경로만 복제하며 원본 전송 데이터는 변경하지 않습니다. 같은 Node.js 22.23.1·Chromium 환경에서 기준 커밋 `5a79eaf`와 당시 변경 코드를 순서대로 측정한 1만 행 화면 표시 10회의 중앙값은 209→251ms, P95는 713→841ms였습니다. 동시 30명 조회 P95는 1,001→1,050ms, 저장은 46→31ms, 검색은 170→167ms였습니다. 초기 표시에는 소폭 증가가 남아 있으며, 상세 로컬 결과는 `docs/validation/precommit-performance-20261013.json`에 있습니다.

2026-10-12 로컬 Node.js 22.23.1에서 변경 직전 코드와 참조 저장 코드를 별도 임시 SQLite DB·API 서버로 실행해 비교했습니다. 합성 업무·텍스트·서식을 동일하게 구성하고 두 서버에 번갈아 HTTP 요청을 보냈습니다. 각 서버 6회 준비 실행 후 한 셀은 120회, 2,000셀은 30회 서식 저장을 측정했으며, 요청 시작부터 응답 JSON 읽기까지의 시간입니다. 한 셀의 중앙값은 2.13→2.10ms, P95는 2.48→2.55ms로 비슷했고, 2,000셀 중앙값은 45.84→39.04ms, P95는 49.45→42.58ms였습니다. 2,000셀 작업의 이력·재시도 JSON 합계는 작업당 평균 4.18→2.09MB로 약 50% 감소했습니다. 저장량 평균에는 준비 실행을 포함한 36개 작업을 사용했습니다. 운영 환경의 지연 보장이 아니며, 기존 DB를 변환한 결과도 아닙니다.

커밋 전 전체 리뷰에서는 `1543a6e`와 최종 코드를 같은 임시 데이터로 교차 측정했습니다. 한 셀 240회·2,000셀 100회(각 6회 준비 실행 제외)의 HTTP 요청·응답 시간이며, 2,000셀 작업의 이력·재시도 본문 저장량은 약 50% 줄었습니다.

| 셀 수 | 저장 중앙값, 변경 전 → 후 | P95, 변경 전 → 후 |
| ----- | ------------------------- | ----------------- |
| 1     | 2.14 → 2.14ms             | 2.58 → 2.95ms     |
| 2,000 | 46.11 → 38.72ms           | 50.02 → 43.74ms   |

리뷰 중 열 너비 드래그마다 셀 표시 서식이 다시 만들어지는 것을 수정했습니다. 표시 서식은 너비와 독립적인 열 키와 업무·경계선이 바뀔 때만 계산합니다. 2,000행·Chromium CPU 4배 감속 조건에서 드래그 단계 중앙값은 수정 전 42ms에서 34ms로 줄어 기준 커밋의 34ms와 같았습니다. 셀 선택 중앙값도 기준 커밋과 최종 코드 모두 33ms였습니다. 별도 1만 행·45.5MB 스냅샷 샘플의 gzip 압축은 level 9의 534~546ms·1.60MB에서 level 1의 64~67ms·2.42MB로 바뀌었습니다. 이 수치는 로컬 합성 데이터 측정이며 압축 시간은 스냅샷 API 전체 응답 시간이 아닙니다.

2026-10-13, 당시 코드의 셀별 저장과 공통 규칙 저장을 같은 합성 업무 100행·56열에서 비교했습니다. 별도 메모리 SQLite·로컬 HTTP API를 사용해 4회 준비 후 24회씩 번갈아 측정했습니다(Node.js v22.23.1, 요청 생성·인코딩부터 응답 해석까지). 행 전체 서식 요청은 597,953→10,804바이트, 응답은 1,237,800→11,005바이트, gzip(level 1) 응답은 49,959→2,990바이트였습니다. 원래 제목 셀만 100개인 데이터에서 셀별 저장은 5,600셀을 만들었고, 공통 규칙 저장은 100셀을 유지하고 규칙 하나를 추가했습니다. 중앙값은 73.05→3.92ms, P95는 84.86→4.24ms였습니다. 이는 같은 코드 안의 두 저장 경로 비교이며 운영 디스크·네트워크 지연 보장이 아닙니다. 로컬 상세 결과는 `docs/validation/common-formatting-performance-20261013.json`에 있습니다.

## 에디터 선택

2026-10-14 공식 문서·저장소·npm 메타데이터를 비교해 MIT 라이선스의 **Milkdown 7.22.3**을 선택했습니다. [공식 소개](https://milkdown.dev/docs/guide/why-milkdown), [설치와 Kit 사용법](https://milkdown.dev/docs/guide/getting-started), [소스·라이선스](https://github.com/Milkdown/milkdown), [유지보수 이력](https://github.com/Milkdown/milkdown/releases)을 확인했습니다. ProseMirror의 편집·IME·history와 Remark의 Markdown 파이프라인을 사용하며, 공식 CommonMark·GFM 확장 및 명령 API를 연결합니다. React peer dependency를 요구하지 않는 Kit 인스턴스를 React 19 effect에서 생성·정리하고 TypeScript/Vite 빌드로 확인합니다. 자체 contenteditable 엔진은 만들지 않습니다.

| 후보                | 공식 자료에서 확인한 차이                                                                                                                         | 판단                                                                                    |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Milkdown Kit 7.22.3 | MIT, TypeScript, ProseMirror/Remark, CommonMark·GFM 확장, 선택적 플러그인                                                                         | Markdown 원본과 리치 편집을 중심에 두기 적합. 앱의 기존 버튼·팀 테마·접근성 이름을 사용 |
| Tiptap React 3.32.0 | MIT 코어, React 19 peer 지원, ProseMirror 기반. [공식 Markdown 확장](https://tiptap.dev/docs/editor/markdown)은 beta로 명시                       | 양방향 확장은 가능하지만 현재 Markdown 지원의 제한을 추가 관리해야 함                   |
| BlockNote 0.55.0    | MPL-2.0 코어/React, React 19 지원, 기본 블록 UI 제공. [Markdown export](https://www.blocknotejs.org/docs/features/export/markdown)는 lossy로 명시 | 블록 JSON 중심 구조가 Markdown 원본 보존 요구와 덜 맞음                                 |

세 후보 모두 오픈소스의 필요한 편집 기능은 제공하지만, 한국어 OS IME 품질이나 접근성 전체를 패키지 설명만으로 보장하지 않았습니다. 선택한 에디터에 한글 조합·붙여넣기·실행취소·버튼/체크박스/모드의 키보드 경로를 실제 브라우저로 검증합니다. 후보 전체의 완성 번들 크기를 같은 UI로 벤치마크한 것은 아닙니다. 채택한 구성의 번들은 빌드 청크와 초기 네트워크 요청으로 측정합니다. 패키지 설치 크기는 실제 브라우저 전송량과 구분합니다.

## 캘린더와 부하 검증

2026-10-18 로컬 합성 데이터에서 표시 일정 한 개를 반복 이동했습니다. 해당 사용자의 무관한 과거 일정 1만 개에서 요청부터 JSON 읽기까지 중앙값은 약 30→3ms, 5만 개에서는 약 159→3ms였습니다. 5만 개의 위치를 모두 반환하던 응답은 영향받는 위치 한 개와 좌표만 반환해 압축 해제한 JSON 기준 약 2.75MB→515바이트로 줄었습니다. 메모리 SQLite·로컬 HTTP·준비 실행 제외 후 6회 측정이며 운영 장비와 네트워크의 지연 보장은 아닙니다. 상세 수치는 `docs/validation/calendar-layout-performance-20261018.json`에 있습니다. 화면 밖 연결 구간·개인/공용 분리·1천 개의 무관한 이력 제외·160개 연쇄 확장과 재시도는 API 회귀 테스트로, 세 캘린더 보기의 미리보기/저장 행 일치는 브라우저 회귀 테스트로 검증합니다.

2026-10-21 캘린더 개선은 Apple M4 Pro·Node.js 22.23.1·Chromium 156의 같은 로컬 환경에서 기준 커밋 `f7130a5`와 비교했습니다. 합성 일정 1,000개의 화면 표시 중앙값은 179→181ms, 월간 조회 P95는 17.8→17.7ms였습니다. 256KiB 문서를 저장해 30개 HTTP SSE 연결 모두에 전달하는 P95는 전송 직렬화 공유 전 82.1ms에서 적용 후 42.5ms로 감소했습니다. 1만 행·30명 동시 조회 P95는 기준 968~1,000ms, 변경 후 1,045~1,063ms였으며, 저장 P95는 38~41→31~33ms였습니다(각 2회 실행). 실제 사내망이나 30개 브라우저 동시 실행을 측정한 결과는 아닙니다. 로컬 상세 결과는 `docs/validation/calendar-performance-20261021.json`에 있습니다.

2026-10-22 최종 로컬 검증에서는 1만 행·30개 HTTP 세션 동시 조회 P95 1,059ms, 저장 P95 33ms, 편집 화면 843ms, 검색 177ms를 측정했습니다. 같은 장비에서 합성 일정 1,000개의 화면 표시 중앙값은 187ms(기준 179ms), 64KiB 리치 문서 열기는 325ms(기준 368ms)였습니다. 256KiB 문서를 30개 SSE 연결 모두에 전달하는 P95는 48.2ms, 1,000개 일정·20개 태그를 가진 원본의 번호 붙인 복제 P95는 4.3ms였습니다. 독립 수정 병합과 커서 위치 계산의 256KiB P95는 34ms였습니다. API·도메인 검사 231건, Chromium·Firefox·WebKit의 문서/시트 동기화·사본 편집·복제 재시도 및 로딩 관련 최종 회귀 검사가 통과했습니다. 상세 수치는 로컬 `docs/validation/all-document-sync-performance-20261022.json`에 있으며, 합성 데이터·로컬망 측정이므로 운영 동시 사용자 지연을 보장하지 않습니다.

같은 날 로그인 유지·꼬리 메모 후속 개선 후 API·도메인 검사 232건과 세 브라우저의 관련 회귀 검사 54건이 통과했습니다. 브라우저 프로세스 종료 후 같은 프로필의 자동 로그인, 직접 로그아웃·비밀번호 변경, 메모의 독립 폭·취소·로컬 복원·항목별 메뉴, 원본/사본 메모와 문서 동기화, 표 스크롤·배율·고정 열·키보드 편집을 포함합니다. 폭 조절은 본문 API 쓰기를 만들지 않는 것도 확인했습니다. 마지막 1만 행·30개 HTTP 세션 측정은 조회 P95 1,032ms, 저장 P95 42ms, 편집 화면 803ms, 검색 163ms였습니다. 위와 동일한 로컬 합성 데이터 측정 조건이며 운영망의 보장 수치는 아닙니다.

## 동기화와 외부 설치

2026-11-08 큰 사본의 충돌 비교를 펼칠 때 화면 전체가 사라지는 문제를 수정했습니다. 개발 외부 사이트에서 **겹치지 않은 항목 12개**를 눌러 `RangeError: Maximum call stack size exceeded`를 확인했습니다. `sideLines`와 diff 결과 조립에서 큰 배열을 함수 인자로 펼치던 코드를 순차 추가로 바꾸고, 긴 비교는 기존 업무표의 가상 스크롤을 재사용해 화면에 들어오는 줄만 그립니다. 전체 줄·번호·강조·접힌 같은 줄 펼치기와 기존 해결 동작을 유지합니다. DB·동기화 형식 변경은 없습니다.

기준 `cb87426`에서 16만 줄 비교 회귀 검사 2건과 외부 모드의 11문서·900업무×30셀 사본을 포함한 12개 항목 브라우저 검사가 실패하고, 수정 후 통과하는 것을 확인했습니다. Chromium·Firefox·WebKit에서 기존 비교·일괄 해결과 새 재현 검사 총 9건이 통과했습니다. 새 재현 검사에 1,000줄의 같은 내용 펼치기를 추가해 세 브라우저에서 다시 통과했고, 사본의 마지막 136,804번 줄까지 스크롤한 스크린샷을 확인했습니다. Node.js 22.23.1·임시 PostgreSQL 17에서 전체 검사 704건 통과·실패 0·skip 0, 프런트엔드/Edge 빌드, 변경 코드 Prettier와 `git diff --check`를 확인했습니다. 합성 fixture와 임시 DB를 사용했으며 실제 개발 사이트의 충돌을 해결하거나 배포하지는 않았습니다.

PR 리뷰에서 가상 행의 높이 캐시가 펼치기 전의 인덱스에 남는 문제도 보완했습니다. 원래/비교 줄 번호와 행 종류로 React·가상 스크롤의 키를 고정합니다. 긴 줄 300개를 위아래로 스크롤해 측정한 뒤 같은 줄 1,000개를 펼치는 회귀 검사는 `ada5556`에서 높이가 약 4,050px 어긋나 실패하고, 수정 후 세 브라우저에서 통과했습니다. 이 보완 뒤 프런트엔드 빌드와 충돌 보관함 브라우저 검사 9건을 다시 통과했습니다.

2026-11-08 외부 사본 생성 뒤 동기화 CPU 누적 개선: 수신마다 같은 packed 사본 명령을 다시 파싱·검증·직렬화하고, 원격 수신과 사본 발행까지 같은 실행에 누적하던 비용을 줄였습니다. 동기화 실행 안에서 직접 파싱하고 깊게 동결한 outbox JSON만 제한된 캐시로 재사용하며, 현재 상태의 의존성·충돌·이름·부모·수신 이력 검사는 유지합니다. 외부 기본 실행은 1MiB의 명령 바이트 예산에 이르면 완료한 canonical 트랜잭션/CAS 경계에서 다음 실행으로 넘기고, 큰 원자 명령은 통째로 처리합니다. 큰 outbox 묶음은 편집 요청과 CPU를 공유하는 `waitUntil`에서 시작하지 않고 기존 Cron 또는 직접 실행이 처리합니다. 스키마·저장/전송 형식·프로토콜 3/4와 리스 기간은 변경하지 않았습니다.

합성 fixture는 480업무·공유 서식 8개·34주 셀·문서 11개, 23,720,758바이트/19,697엔티티 기준본, 2,470,156바이트 사본 생성과 약 32,867바이트 문서 편집 3건입니다. 실제 외부 생성 API → 임시 PostgreSQL → GitHub API 에뮬레이터/로컬 bare Git → 내부 SQLite를 연결했습니다. `scripts/sync-sheet-clone-performance.mjs`로 **같은 PG 행·outbox·Git 부모를 복원**해 b87155c와 비교한 원격 backlog 3건 측정은 실행 수 1→5, 수신 수 [3]→[1,1,1,0,0], 사본 파싱 합계 10→4(수정 후 실행당 최대 1), Node CPU 합계 995.442→595.376ms·실행당 최대 995.442→163.958ms, wall 합계 1,605.451→1,597.631ms였습니다. backlog 없는 단일 대형 사본 발행도 확인했고 CPU 합계 337.503→205.345ms·실행당 최대 337.503→170.490ms, wall 합계 794.707→907.679ms, 실행 수 1→2였습니다. 각 전후 쌍의 canonical 해시·본문·ID·셀/업무 서식·receipt가 일치했고 모든 pending이 0으로 수렴했습니다. 실행을 나누므로 Git 커밋 수와 head는 달라지며 양쪽 모두 해당 Git head와 일치하는지 검사했습니다. 캐시 scope와 PG의 canonical 합계는 양쪽 모두 첫 실행부터 새로 시작했고, 같은 프로세스·OS 캐시와 JIT 효과가 있는 로컬 측정입니다.

Deno 2.5.6의 같은 합성 명령 핫패스 보조 검사(반복 투영/검증/직렬화)는 첫 실행 451.609→114.528ms, 워밍 후 391.279~397.583→96.208~109.396ms였으며 이벤트 바이트와 결과 해시가 일치했습니다. 이 보조 검사는 PG·Git I/O를 포함하지 않습니다. `TEST_PG_BIN=/tmp/graeboard-pg18/bin npm test`는 Node.js 22.23.1·실제 임시 PostgreSQL 18.6에서 **696건 통과, 실패·skip 0건**, 관련 선행 검사 29건과 집중 검사 9건·최종 입력/커밋 경계 검사 13건, Deno 캐시/검증 검사 3건, `npm run build`·`npm run build:edge`도 통과했습니다. 회귀 검사는 baseline에서 실행별 중복 파싱/작업 분리 조건으로 실패하고, 수정 후 대형 명령 단독 발행·remote backlog·CAS 이동·동일 이름 충돌·의존 문서 편집과 서식을 보존합니다. 화면 변경은 없어 브라우저 검사는 추가 실행하지 않았습니다. 실제 개발/운영 Supabase·R2·GitHub에는 접속하거나 배포하지 않았고 기존 미전송 데이터도 건드리지 않았습니다. 이 Node/Deno 수치는 Supabase 호출당 CPU 상한 내 완료 보장이 아니므로 승인된 배포 뒤 기존 lease 만료와 자연 재시도, pending 감소·최종 0, 내부/외부/Git head와 문서·서식, `commitCanonical`/`commitPublished` 뒤 CPU 종료 부재를 확인해야 합니다.

2026-10-29 한도 상향·동기화 오류 표시 검증은 Node.js 22.23.1과 실제 임시 PostgreSQL 18.6에서 567건을 통과했고 실패·skip은 없었습니다. Chromium·Firefox·WebKit의 동기화 화면 검사 39건에서 버튼 아래 붉은 오류, 작은 화면 내 표시, 재진입 시 오류 보존, 성공 재시도 후 해제, 실행 성공 후 상태 조회 실패의 구분을 확인했습니다. Firefox는 이 개발 PC의 시스템 프록시가 loopback을 우회한 실패를 확인한 뒤 테스트 실행에만 `network.proxy.type=0`을 적용했습니다. 앱의 네트워크 설정은 변경하지 않았습니다. `tests/sync-error-message.test.mjs`는 내부·외부 HTTP 경계의 알려진 원인 안내와 알 수 없는 오류의 상세 정보 비공개를 검사합니다. 프런트엔드·Edge·Pages 빌드도 통과했으며 실제 사내망·Supabase 배포에서의 전송 완료는 별도 점검 대상입니다.

2026-10-29 단계별 설정 검증: Node.js 22.23.1·임시 PostgreSQL 18.6을 사용한 전체 테스트 573건, 후속 변경의 설정·동기화·연결 수명주기 회귀 33건, 최종 설정 전용 8건이 실패·skip 없이 통과했습니다. Chromium·Firefox·WebKit의 설정/동기화/상태 표시 81개 항목은 신규 탭 요구에 맞춘 기대값 갱신 후 모두 통과했고, 진행 단계 표시도 세 브라우저에서 추가 확인했습니다. Firefox는 테스트 전용 설정에서 loopback 시스템 프록시를 해제했습니다. 프런트엔드·Edge·Pages 빌드와 gateway `--dry-run`을 통과했습니다. 실제 클라우드 로그인·자원 생성·배포·운영 DB 변환은 수행하지 않았습니다.

2026-10-30 즉시 적용·리뷰 반영 검증: 임시 PostgreSQL 없이 Node.js 22.23.1 전체 테스트 569건 중 534건 통과, 35건은 PostgreSQL 전용으로 skip, 실패 0건입니다. 설정 전용 11건(`--env-file` 재시작 후 연속 저장·연결 전 수정·즉시 적용 후 토큰 저장과 연결, 시작 시 거절될 프로필 목록, 쓸 수 없는 파일 포함)과 Chromium·Firefox·WebKit의 설정 마법사·데이터 동기화·상태 표시·외부 로딩 105건이 통과했습니다. 브라우저 검사는 `npm run build` 결과를 서빙하므로 프런트엔드 변경 후 빌드를 먼저 실행해야 합니다. 실제 클라우드 자원·외부 런타임 실행은 포함하지 않습니다.

2026-10-30 운영 적용 후속: 실제 외부 사이트 최초 가져오기가 Supabase Edge의 호출당 한도(546)와 커밋당 GitHub 요청 예산(600건, 이미지 2,162개)으로 끝나지 않아 운영자 PC용 `scripts/sync-external-import.mjs`를 추가했고, 실제 Supabase PostgreSQL·R2·GitHub 저장소로 31,374개 엔티티와 이미지를 가져와 외부 팀을 `active`로 전환했습니다. 이 과정에서 외부 동기화 코드에 운영자 전용 옵션(전송기 예산·이미지 보류·커밋 수·리스 길이·변경 행만 기록)을 추가했고 Edge 기본 동작은 유지했습니다. 사내 사본 복사가 4 MiB 이벤트 한도에 막히는 문제는 이벤트 파일 상한을 공유 상태와 같은 32 MiB로 올려 해결했으며, 관련 테스트는 셀 10,000자·문서 256 KiB 한도 안에서 32 MiB를 넘는 명령으로 다시 구성했습니다. Node 전체 테스트 573건 중 538 통과·실패 0·PostgreSQL 전용 35건 skip, 외부 흐름 브라우저 12건 통과, 빌드·포맷·공백 검사 통과입니다.

2026-10-30 사본 동기화 형식 통일: 이벤트 한도를 32 MiB로 올린 뒤에도 사내 사본 저장이 같은 한도에 막혔습니다. 외부 DB의 실제 사본과 업무 438건·공통 서식 규칙 8개(약 87 KB, 규칙 5개가 각각 약 430개 행 ID 보유)를 재현한 임시 DB에서 측정한 결과, 업무 목록이 업무마다 팀 공통 서식 전체를 붙이고 사본이 그 객체를 그대로 담아 동기화 payload가 37.39 MiB(서식 중복 36.41 MiB)가 되었습니다. 저장 BLOB은 `$formats` 공유 사전으로 0.03 MiB였습니다. 동기화 `report` payload의 `data`를 저장과 같은 공유 사전 형태로 직렬화(`shared/report-sync-data.js`, 키 정렬 후 pack)하고, 검증·v2 행 분할·사내 반영·외부 `DataSession` 읽기에서 풀며, reducer·투영·복구의 base·현재값 비교를 내용 기준으로 바꿨습니다. 기존 평문 payload는 변환 없이 읽습니다. 검증: 운영 규모 재현 사본의 명령이 4 MiB 미만이고 평문으로 풀면 32 MiB를 넘는 것, 사이트별 키 순서와 무관한 동일 바이트, 공유 사전 payload 검증·거절, 평문 기준본에 대한 편집·삭제가 충돌로 바뀌지 않는 것, 실제 PostgreSQL 외부 사이트의 저장·전송·조회 형태, 사내 공통 서식이 있을 때 외부에서 만든 사본의 사내 전파(`tests/sync-report-format.test.mjs`, `tests/worker-sync-integration.test.mjs`). `TEST_PG_BIN=/opt/homebrew/Cellar/postgresql@17/17.11_1/bin`으로 임시 PostgreSQL을 사용한 Node 전체 테스트 587건 통과·실패 0·skip 0, Edge 번들 빌드, 변경 파일 Prettier, `git diff --check` 통과입니다. 프런트엔드 변경은 없어 브라우저 검사는 생략했습니다. 배포는 두 형태를 모두 읽는 외부 서버(Supabase `graeboard` 함수)를 먼저, 사내 서버를 그 다음에 적용합니다.

2026-10-30 설정 안내 재구성: 토큰 입력을 저장소 단계로 옮기고 GitHub 게시까지를 첫 과정으로 묶었습니다. 2026-10-31 후속으로 등록 토큰 앞부분 표시·삭제와 연결 검사·실행 결과의 버튼 아래 표시를 더했습니다. Node.js 22.23.1에서 `tests/sync-setup.test.mjs`·`tests/sync-integration.test.mjs` 26건, Chromium·Firefox·WebKit의 `sync-setup`·`data-sync`·`team-sync-indicator` 브라우저 검사 93건이 통과했습니다. WebKit에서 오류 표시가 스크롤 반올림으로 0.34px 잘리는 회귀를 확인해 고쳤습니다. 같은 PC의 `npm test`는 446건 통과, 실패 42건은 모두 로컬 `node_modules`에 잠금 파일의 `pg`·`jose`·`esbuild`가 설치되지 않아 테스트 파일이 로드되지 않은 경우이므로 전체 검증으로 보지 않습니다. 이 파일들은 내부 연결 검사·설정 API를 호출하지 않습니다. 실제 GitHub·클라우드 연결은 수행하지 않았습니다.

2026-10-31 연결 기록 초기화: `createNodeSync.forget`이 연결 해제한 팀의 동기화 상태 행과 로컬 Git 복제본을 지워 저장소 변경·재연결을 허용합니다(`POST /api/admin/teams/:id/sync-reset`). 설정 마법사의 저장소 수정 가능 여부는 기존처럼 연결 기록 유무로 정해지므로 별도 상태를 추가하지 않았습니다. `tests/sync-setup.test.mjs`는 연결 해제 전·확인 누락·미해결 충돌·보관본·권한 거절, 업무 자료 보존, 복제본 삭제, 시스템 감사, 초기화 뒤 저장소 수정과 새 `repo_id` 연결을, `tests/browser/sync-setup.spec.ts`는 확인창 취소·승인과 마법사의 주소 수정 재개를 확인합니다. 세 브라우저의 동기화 화면 검사 96건과 동기화 Node 검사 132건(로컬 `pg`·`jose` 미설치로 로드되지 않은 14개 파일 제외)이 통과했습니다. 같은 날 후속: 저장소만 바꾸고 이전 토큰으로 연결 검사하면 GitHub가 404를 돌려주는데 이 오류가 번역되지 않아 "서버에서 처리하지 못했습니다"만 보였습니다. `syncErrorMessage`에 `GitHub request failed (404)`를 저장소 주소·토큰 Repository access 확인 안내로 추가했고, 초기화가 같은 트랜잭션에서 그 프로필의 `sync_credentials` 행도 지우도록 바꿨습니다(`tokenEnv` 환경 변수는 서버 설정이라 유지). 초기화 단위 검사가 토큰 삭제를, 오류 문구 검사가 404 안내를 확인합니다.

2026-10-31 저장소·토큰 한 번에 저장: 저장소 주소와 내부 GitHub 토큰은 함께 있어야 연결되므로 GitHub 저장소 단계의 프로필 생성·수정 버튼과 토큰 저장 버튼을 한 양식의 **저장소·토큰 저장**(연결한 팀은 **토큰 저장**)으로 합쳤습니다. 서버 API는 그대로 두고 화면이 프로필 저장(`PUT sync-setup`) 뒤 토큰 저장(`PUT sync-credential`)을 이어 호출합니다. 토큰 없는 첫 저장과 형식이 틀린 토큰은 프로필을 쓰기 전에 거절하고, 프로필 저장 뒤 토큰 저장이 실패하면 입력한 토큰을 남겨 같은 버튼으로 토큰만 다시 저장합니다. 최초 설치처럼 재시작이 필요한 경우 토큰은 재시작 뒤 다시 저장합니다. 작업 중 거절 문구도 "작업이 끝난 뒤 토큰을 다시 저장하세요"로 바꿨습니다. `tests/browser/sync-setup.spec.ts`가 토큰 누락·형식 오류·프로필 저장 실패 시 미기록, Enter 제출, 한 번에 저장, 변경 없음, 삭제 후 재저장, 최초 설치 재시작 뒤 토큰 저장을 확인합니다.

2026-10-31 GitHub Fork 단계: Cloudflare 단계 안에 섞여 있던 Fork 설명을 외부 서비스 설정의 첫 단계 **GitHub Fork**로 분리했습니다(`setupSteps`·`setupStep`에 `fork: 2`, 이후 단계 번호 한 칸씩 이동). Fork가 필요한 이유, 원본 Fork 화면 링크, **Copy the main branch only** 해제와 release 확인, 실수했을 때 다시 Fork하는 방법을 안내하고 확인 체크를 받습니다. Cloudflare 단계는 Fork를 만든 계정으로 GitHub 앱을 설치해 Fork만 선택하고 Select a repository에서 같은 Fork를 고르도록 바꿨습니다. 팀장 전용 화면에서는 다른 운영자 단계처럼 보이지 않습니다. `tests/browser/sync-setup.spec.ts`가 외부 서비스 설정 진입 시 Fork 단계, Fork 화면 링크, 체크 없이 다음 거절, 이후 단계 번호를 확인합니다.

2026-10-31 gateway Worker 이름 위치: 대시보드에서 만들지 않는 gateway Worker 이름이 Cloudflare 단계의 R2 bucket 옆에 있어 무엇을 하라는지 알기 어려웠습니다. 이름 입력과 검사를 실제로 쓰이는 배포 단계의 ① gateway Worker로 옮기고, gateway가 Pages 요청을 받아 화면·R2 이미지를 내주고 API를 Supabase Edge 함수로 넘기는 중계 Worker이며 배포 때 자동으로 만들어진다는 설명을 붙였습니다. gateway 자원 주소는 `https://이름.하위도메인.workers.dev`처럼 그 이름으로 시작해야 하도록 검사합니다(`validateSetupStep`). 단위 검사가 이름 형식·주소 불일치를, 브라우저 검사가 추천 이름 기본값·불일치 거절·이름 변경의 설정 JSON 반영을 확인합니다.

2026-10-31 Access 설정 안내 상세화: Cloudflare 단계 ③을 Zero Trust 무료 가입(팀 이름·Free 플랜·0원 결제 수단 등록) → Google Cloud OAuth 클라이언트(동의 화면 External·Web application) → Zero Trust Identity providers에 Google 추가·Test → Pages Enable access policy로 운영·미리보기 앱 분리 → 허용 계정 정책과 Google만 쓰는 Login methods → AUD 복사·시크릿 창 확인의 6단계로 나눴습니다. Access 발급자를 입력하면 Google OAuth의 Authorized JavaScript origins·redirect URI를 복사 칸으로 채웁니다. 메뉴 경로는 2026-10-31 Cloudflare 문서(Google IdP, Zero Trust 가입, Pages known issues, self-hosted 앱, AUD 확인)와 대조했고 실제 콘솔 화면은 확인하지 않았습니다. 브라우저 검사가 발급자 입력 전후의 OAuth 값 표시를 확인합니다. 같은 날 실제 콘솔 화면을 따라가며 Google Cloud 메뉴의 한글 이름(API 및 서비스, 사용자 인증 정보, 동의 화면 구성, Google 인증 플랫폼·개요·대상·클라이언트, 승인된 JavaScript 원본·리디렉션 URI)을 병기했습니다. 개인 계정의 External 앱은 브랜딩에 홈페이지·개인정보처리방침·서비스 약관 링크가 없으면 앱 게시가 비활성이어서 Publish app 안내를 뺐고, 운영자 결정으로 대상(테스트 사용자) 안내도 넣지 않았습니다. Pages 설정 화면의 Enable access policy가 General의 **Preview access**(켜져 있으면 설명 문구와 Manage만 표시)로 바뀐 것을 확인해 4)의 경로를 고쳤습니다. 기본 상태의 버튼은 **Restrict previews**이고 Access 앱은 Applications 목록에서 이름을 눌러 편집하므로 그 경로로 적고, 앱 이름 변경·자체 도메인 안내는 빼고 운영·미리보기 앱을 Destinations로 구분하게 했습니다. 정책은 목록의 Policies 열(기본 `Allow Members - Cloudflare Pages`, 계정 구성원만 허용)에서 엽니다. 허용 규칙은 운영자 결정에 따라 Include **Login Methods: Google**을 기본으로 안내합니다. 업무 접근은 앱의 팀장 승인으로 제한되고, Everyone과 달리 다른 로그인 방법이 켜져도 Google 로그인만 통과합니다. Emails 선택자에 도메인만 넣으면 도메인 허용이 되지 않는다는 점과 무료 플랜 50명 한도도 함께 적었습니다. 앱 편집 화면(Destinations·Access policies·Authentication 구역, 오른쪽 아래 Save, 맨 위 Additional settings 탭)에 맞춰 Subdomain 수정, 정책 열기, 로그인 방법(One-time PIN 제거·Google 선택·Apply instant authentication), AUD 위치 문구를 고쳤습니다. 기본 정책은 앱별 Legacy 정책이라 5)의 정책·로그인 방법을 목록의 두 앱 모두에 똑같이 적용하라고 명시했습니다.

2026-10-31 외부 DB 초기화 SQL(승인된 DB 초기화 경로 추가): 설정 안내의 Supabase 단계가 운영자 PC의 `npm run migrate` 대신 Supabase SQL Editor에 붙여 넣을 초기화 SQL을 보여 줍니다. `server/migrations/site-initialize-sql.mjs`가 `migrateSite`의 빈 DB 분기와 같은 released SQL·순서·checksum을 한 트랜잭션으로 렌더링하고(기존 `scripts/site-key-migration-sql.mjs`와 같은 방식), 두 스키마에 relation이 있으면 변경 전 거절, PUBLIC·anon·authenticated 권한 회수, `graeboard_app`이 있으면 권한 부여, 마지막에 팀 UUID·버전 표를 냅니다. 팀 이름은 SQL 문자열로만 넣고 주석에는 UUID만 씁니다. `tests/site-initialize-sql.test.mjs`는 실제 PostgreSQL 17에서 이 스크립트와 migrate 명령의 결과(컬럼·인덱스·제약·트리거·함수·sequence·이력 checksum·초기 행)가 같은지, migrate가 결과를 최신으로 인식하는지, anon 기본 권한이 회수되는지, 재실행 거절과 중간 실패 전체 롤백을 확인합니다. `tests/sync-setup.test.mjs`는 시스템 관리자 전용 API를, 브라우저 검사는 SQL 표시와 명령 문구 제거를 확인합니다. 이 PC의 누락 의존성(`pg`·`jose`·`esbuild`)은 잠금 파일 변경 없이 `npm install`로 추가했습니다.

2026-10-31 Workers 요청 수 절감: Pages Functions가 모든 경로를 gateway로 넘겨 화면 파일과 15초마다의 실시간 재연결이 모두 Workers 무료 하루 요청 수로 세지는 점을 줄였습니다. ① `worker/gateway.mjs`는 내용 해시 이름(`/assets/이름-8자해시.확장자`, 현재 빌드 1,443개 모두 해당)인 200 응답에만 `private, max-age=31536000, immutable`을 붙이고, `index.html`·HTML 대체 응답·해시 없는 경로에는 붙이지 않습니다(`tests/edge-gateway.test.mjs`). ② `src/event-stream.ts`는 탭이 60초 넘게 숨겨지면 pagehide와 같은 방식으로 공유 워커 구독을 해제하고(마지막 탭이면 브로커가 요청을 닫음), 숨긴 동안의 구독 변경으로 다시 연결하지 않으며, 다시 보이면 처리한 커서로 재구독합니다. 60초 안에 돌아오면 연결을 유지합니다(`tests/event-stream-client.test.mjs`, 모의 시간을 5초씩 진행해 health ping을 실제 순서대로 처리). 연결 유지 시간(15초) 연장은 Edge CPU 측정 후 별도로 판단합니다.

2026-10-31 배포 단계 웹 화면 전용 재구성: 자동 배포(GitHub Actions)를 기본 경로로 두고 ① gateway 이름·주소 → ② 비밀 키 → ③ Supabase Edge Secrets → ④ Fork Variables·Secrets·첫 실행과 Worker Secret 추가 → ⑤ Pages binding 순서로 바꿨습니다. `openssl rand` 안내 대신 화면이 `crypto.getRandomValues`로 서로 다른 32바이트 base64 키 세 개를 만들어 보여 주며(서버 미전송, 새로고침 시 재생성 안내), PC 수동 배포 명령은 접힌 선택 항목으로 옮겼습니다. 브라우저 검사가 세 키의 길이·서로 다름과 명령 숨김을 확인합니다.

2026-10-31 배포 값 자동 반영: 배포 단계에서 운영자가 Worker 이름·workers.dev 주소를 입력하고 키를 Supabase·Cloudflare 화면에 옮겨 적던 과정을 없앴습니다. 설정 안내는 Cloudflare Account ID만 입력받아 Fork Variable `TEAM_SITE_CONFIG`(Account ID, Supabase Reference ID, gateway 설정, Edge 설정)와 브라우저에서 만든 Secret `TEAM_SITE_KEYS`(키 세 개 JSON)를 보여 줍니다. 새 `scripts/team-site-deploy.mjs`가 설정을 검사한 뒤 Edge → gateway 순서로 배포하고, wrangler 출력에서 그 Worker 이름의 workers.dev 주소를 찾아 `RESOURCE_ORIGIN`으로 쓰며, gateway 키는 `wrangler secret bulk`(실행 중 0600 임시 파일, 끝나면 삭제)로, Edge 설정·키·`GIT_TEAM`·`RESOURCE_ORIGIN`은 `supabase secrets set`으로 넣습니다. `--check`는 Actions에서 키 값을 `::add-mask::`로 가립니다. 워크플로는 `TEAM_SITE_CONFIG` 또는 기존 `TEAM_SITE_DEPLOY`로 실행되며, 기존 변수만 있는 Fork는 이전처럼 배포만 하고 Secret을 바꾸지 않습니다. `validateSetupStep`의 배포 단계 검사는 Account ID 32자리로 바꿨습니다. `tests/team-site-deploy.test.mjs`가 명령 순서·인자·임시 파일 삭제·Edge 값 구성, 누락·형식 오류 시 명령 전 거절, 기존 변수 경로, 주소 추출, `--check` 가리기를, 단위·브라우저 검사가 `TEAM_SITE_CONFIG` 구성과 입력 칸 제거·키 형식을 확인합니다. 실제 GitHub Actions·Cloudflare·Supabase 실행은 하지 않았습니다.

2026-11-01 배포 값 두 개로 통합: 운영자가 Secret 네 개를 하나씩 넣고, 새로고침 뒤 Cloudflare·Supabase 단계 값이 비어 `TEAM_SITE_CONFIG`가 빈 값으로 만들어지던 문제를 고쳤습니다. 배포 단계는 토큰 세 개와 Account ID 입력란, 앞 단계 값 요약, **배포 설정 만들기** 버튼을 두고, 앞 단계 값·Account ID·토큰을 검사한 뒤 Variable `TEAM_SITE_CONFIG`와 Secret `TEAM_SITE_SECRETS`(토큰 세 개와 새 키 세 개)를 만듭니다. 입력이 바뀌면 만든 값을 숨깁니다. 비밀이 아닌 앞 단계 값만 `localStorage`(`graeboard:sync-setup:<팀 ID>`)에 저장하고 토큰은 메모리에만 둡니다. `scripts/team-site-deploy.mjs`는 `TEAM_SITE_SECRETS`의 토큰을 각 CLI 환경 변수로 넘기고, `--check`에서 모든 값을 가리며, `supabase secrets list`에 `GRAEBOARD_ACCESS_TOKEN_KEY`가 있으면 그 값을 덮어쓰지 않습니다. PC 수동 배포 파일 `team-site-config.json`·`team-site-secrets.json`은 `.gitignore`에 추가했습니다. 검사: 묶음 값 전달·누락 거절·접속 토큰 키 유지(`tests/team-site-deploy.test.mjs`), 앞 단계 값 요약·버튼 검사 순서·만든 값의 내용과 키 형식·입력 변경 시 숨김·`localStorage`에 토큰이 남지 않음(`tests/browser/sync-setup.spec.ts`).

2026-10-31 release 자동 배포: 팀 Fork가 원본 `release`를 따라 배포하는 `.github/workflows/team-site-release.yml`을 추가하고, 설정 안내의 Pages Production branch를 `release`로, 배포 단계를 자동(Fork)·수동(PC) 두 방법으로 바꿨습니다. 워크플로는 PyYAML 구문 검사와, 동기화 스크립트를 가짜 `gh`로 7가지 경우(새 release 배포, 이미 배포한 release 건너뜀, 강제 재배포, Fork에 release가 없을 때 생성, 원본에 release가 없을 때 오류, 원본 저장소에서는 동기화 없이 배포, main 동기화 실패 시 경고)로 실행해 확인했습니다. 실제 GitHub Actions·Cloudflare·Supabase 배포는 실행하지 않았습니다.

2026-11-01 외부 저장 비용을 변경 크기에 맞춤: 외부 사이트에서 Score 열 전체를 오른쪽 정렬하자 `HTTP 546 · WORKER_RESOURCE_LIMIT`가 났습니다. 업무 430여 개 팀이라도 셀·문서·일정 등 공유 엔티티가 31,541개이고, 저장·서식·게시가 매번 이를 모두 읽고 비교했기 때문입니다. ① 저장 캡처(`worker/data.mjs`의 `projectedFor`)는 바뀐 항목과 상위 항목, 미전송 명령이 건드린 항목, 복원 대상의 하위 항목, 태그를 쓰는 일정, 필요한 영수증·충돌만 읽어 reducer 검증 문맥(`entities`·`names`·`tagUsers`)을 만들고, 용량은 `capacityTotals`(SQL 합계, `assertStateCapacity`와 같은 측정)에 이번 변경분만 더합니다. ② 열·행 서식은 `cellsStyling`으로 그 열·행 중 해당 속성을 가진 셀만 읽습니다. ③ 게시는 결과 해시용으로 전체 상태를 한 번 읽되, 크기는 읽은 시점의 SQL 측정에서 바뀐 레코드만 더하고(`assertStateCapacityFrom`), 게시가 브랜치를 실제로 옮겼을 때(`publish`가 `true`)만 같은 결과를 바로 기록합니다(`commitPublished`). 다른 작성자가 먼저 올려 `false`이면 이전처럼 원격을 받습니다. Edge의 DB 반영은 바뀐 행만 비교하고(`incrementalMaterialize` 기본값), 게시 이미지는 새 명령이 참조하는 것만, 수신 이미지 확인은 바뀐 레코드가 참조하는 것만 R2에 묻습니다(이전에는 커밋마다 팀의 이미지 2,168개 전부). ④ 업무 한 건의 응답(`taskView`)은 `listChildren`으로 그 업무의 셀·문서만 읽고, 업무 목록은 같은 규칙 묶음의 서식 객체를 공유해 응답 인코딩이 팀 서식(87KB)을 업무마다 다시 직렬화하지 않습니다. 운영 외부 팀 자료를 옮긴 로컬 PostgreSQL 17에서 Node로 측정한 값(Deno·Edge 측정 아님)은 셀 저장 CPU 270ms·31,550행 → 2~17ms·약 150행, 열 서식 조회 26,294행·105ms → 446행·5ms, 게시 1회 CPU 4.26초·RSS 497MB → 0.41초·170MB, 업무 한 건 응답 → CPU 4~5ms, 목록 응답 인코딩 76 → 50ms입니다. 남은 게시 비용의 대부분은 결과 해시(약 110ms)입니다. `tests/format-scope-contract.test.mjs`가 열 서식 결과를 SQLite와 실제 PostgreSQL에서 비교하고, `tests/worker-sync-integration.test.mjs`의 R2 장애 시나리오는 이미지가 든 문서를 수정해 수신이 R2를 실제로 확인하게 바꿨습니다. `databaseCapacity` 응답 형태는 그대로이고 동기화 저장소만 `measureDatabaseCapacity`로 C 크기를 따로 받습니다. 동기화 수명주기 테스트의 임시 폴더 삭제는 종료된 워커가 남긴 git 자식 프로세스가 임시 index를 쓰는 경우 전체 삭제를 다시 시도합니다. Node 전체 테스트 602건 통과(PostgreSQL 17), 동기화·서식 브라우저 검사 210건 중 208건 통과입니다. 실패한 발표 중 업무 문서 이미지 팝업 2건(포인터 커서 CSS)은 변경 전 커밋에서도 같은 단계에서 실패합니다.

2026-11-01 외부 게시 단계별 시간 기록: 위 변경을 배포한 개발 외부 사이트에서 열 전체 오른쪽 정렬 2건(명령 386KB·416KB)의 게시가 여전히 `CPU Time exceeded`(546)로 중단되고, 남은 리스 때문에 10분 동안 **지금 동기화**가 아무 작업 없이 끝났습니다. Node 측정(0.41초)과 Edge 상한(2초) 사이의 차이를 단계별로 보기 위해 `SyncService`에 `trace`와 `phaseTimer`를 추가했습니다. 게시·수신 단계가 끝날 때마다 한 항목을 넘기며, 변경이 없는 주기는 기록하지 않습니다. 외부의 `serviceFor`는 `SYNC_PHASE_LOG=1`일 때만 `GraeBoard sync phase` 로그로 출력하고, 저장소의 `readState`·`commitCanonical`은 넘겨받은 `mark`로 SQL 크기 측정과 상태 기록·반영 단계를 나눕니다. 기본값은 꺼짐이며 꺼진 상태에서는 상세값(명령 바이트·엔티티 수)을 계산하지 않습니다. 사용법은 [외부 게시의 실행 자원 한도 초과](CLOUD_SETUP.md#외부-게시의-실행-자원-한도-초과-546)에 있습니다.

2026-11-01 외부 게시·수신을 바뀐 기록만으로 처리: 단계별 기록으로 개발 외부 사이트의 게시 한 번을 재 보니 Edge에서 대기 2건 읽기 1.6초, SQL 크기 측정 0.5초, 팀 전체 31,541건 읽기 1.3초, 변경 적용 0.14초, 전체 상태 해시 0.43초를 쓴 뒤 GitHub 커밋 생성 중 `CPU Time exceeded`로 끝났습니다. 같은 해시가 이 맥의 Node에서는 약 0.12초로, Edge가 약 3.5배 느렸습니다. ① `worker/sync-partial.mjs`의 `CanonicalSlice`가 저장 경로(`projectedFor`)에서 쓰던 부분 투영을 맡고 게시·수신·저장이 함께 씁니다. 명령이 건드리는 기록, 상위·복원 하위 기록, 태그, 태그를 쓰는 일정, 프로토콜 표시, 관련 수신 이력·충돌만 읽고 이름 색인은 SQL로 만듭니다. `reduceSlice`가 그 위에서 `reduceMany`와 같은 명령별 롤백·영수증·충돌을 적용합니다. ② `canonicalHashes`는 저장된 정규 JSON 문자열로 PostgreSQL이 `canonical(state)`를 조립해 현재 상태와 변경 후 상태의 SHA-256을 한 번에 계산합니다. 현재 값이 연결의 `canonical_hash`와 같을 때만 변경 후 값을 `resultHash`로 쓰고, 키에 기본 다국어 평면 밖 문자가 있거나 다르면 전체 상태 경로로 넘어갑니다. JS의 UTF-16 정렬과 PostgreSQL `"C"` 정렬이 다를 수 있는 경우는 이것뿐입니다. ③ `SyncService.reduceCanonical`이 게시와 원격 `operations` 커밋 수신에서 이를 먼저 시도합니다. 체크포인트·형식 전환·v2 팀은 기존 경로이며, 수신한 명령의 검증 오류 분류(`protocolValidation`)도 그대로입니다. ④ 부분 커밋은 `materializeSlice`로 이번 커밋이 바꾼 기록과 남은 미전송 명령이 건드린 기록만 사이트 행과 비교합니다. 전체 사이트 행의 퇴역 검사는 하지 않습니다. CPU 상한이 없는 운영자 PC의 팀 가져오기(`scripts/sync-external-import.mjs`)는 커밋 64개를 메모리의 C에 이어 적용하는 편이 커밋마다 SQL 해시를 계산하는 것보다 빨라 `slices: false`로 기존 경로를 씁니다. 저장소 구조·영속 형식·프로토콜은 바뀌지 않습니다. ⑤ 팀 사이트 배포가 gateway Cron(`* * * * *`)을 직접 설정합니다. 이전 설정 안내가 만든 `triggers.crons: []` 때문에 개발 fork에는 Cron이 없어, 중단된 게시를 아무도 다시 시도하지 않았고 상태 브랜치도 갱신되지 않았습니다(상대 화면의 "현재 확인 불가"). 멈출 때는 `"cron": false`를 씁니다. ⑥ 내부·외부의 **지금 동기화**는 다른 실행이 리스를 잡고 있으면 `busy`를 돌려주고, 화면은 완료 대신 처리하지 않았다고 표시합니다. ⑦ Edge 리스를 10분에서 7분으로 줄였습니다(Supabase Edge 실행 상한 400초). ⑧ Supabase Edge에는 `process.cpuUsage()`가 없어 단계 기록에서 `processCpuMs`를 뺐습니다. `tests/sync-slice-hash.test.mjs`가 이스케이프·한글·숫자·삭제 기록·영수증·충돌·정렬을 넣은 실제 PostgreSQL에서 SQL 해시와 `digest()`가 같은지 확인합니다. `tests/worker-sync-integration.test.mjs`와 `tests/worker-publisher.test.mjs`는 단계 기록을 켜고, 모든 게시·수신이 검증된 부분 경로를 탔으며 전체 상태 읽기(`readState`)가 한 번도 없었는지 확인합니다. 내부 SQLite가 외부의 `resultHash`를 자체 전체 계산으로 다시 검증하는 경로도 포함합니다.

2026-11-01 외부 업무 API의 DB 왕복 줄이기: 외부 Edge는 싱가포르 PostgreSQL에 문장마다 네트워크 왕복을 하는데, 여러 읽기 경로가 SQLite처럼 항목마다 한 번씩 조회하거나 팀 전체를 읽고 JS에서 걸렀습니다. 그래서 캘린더 한 달 화면(일정 73건)이 일정마다 본문 조회, 주간 항목마다 업무·제목 조회를 따로 했습니다. 내부 SQLite는 미리보기 열이나 JOIN으로 한 번에 처리하던 일입니다. ① `DataSession.getMany(entity, keys)`가 한 종류의 여러 기록을 한 문장으로 읽어 `get()`과 같은 캐시에 넣습니다. 캘린더 일정 본문, 주간 항목의 업무·제목, 일정 태그 확인, 주간 가져오기의 업무·주간 항목·제목, 셀 일괄 저장의 업무·셀, 셀 이벤트의 업무, 쓰기마다의 구성원 확인이 이를 씁니다. ② 태그 사용 수는 일정을 태그마다 다시 훑지 않고 한 번에 셉니다. 캘린더 업무 선택기와 가져오기 기준은 업무 전체 대신 필요한 열의 셀만 SQL로 읽습니다(`taskCells`). ③ 업무 목록(`taskList`)은 문서 본문 3.3MB를 읽지 않습니다. 업무별 문서 수와 내용 유무를 SQL이 집계하며, 내용 판정은 `markdown.trim()`과 같은 공백 집합을 씁니다. ④ 문서 목록은 해당 소유자의 문서만 읽고(`listChildren`), 사본 문서는 사본 단위로 한 번 읽어 업무별로 나눕니다(`documentListsUnder`, 사본 보기·사본 문서 일괄 조회·편집). 사본 목록은 1.6MB 사본 데이터를 빼고 이름·연도·날짜만 SQL에서 받습니다. jsonb로 읽지 못하는 사본은 전체 payload로 대신 읽습니다. 문서 탐색기는 업무별 문서를 한 번에 묶고, 원본 보기에서는 사본을 읽지 않습니다. ⑤ 트랜잭션 시작(BEGIN·search_path·팀 잠금·팀 확인)을 한 문장 묶음으로 보냅니다. 풀에서 다시 꺼낸 연결은 스키마 버전을 다시 조회하지 않습니다. 업무 쓰기의 사전 검사 4개(정리 작업, 형식 전환, 제외 연도, 같은 요청 ID)도 한 문장으로 합쳤습니다. 새 이벤트가 없는 셀 이벤트 조회는 보존 연도를 읽지 않고 바로 끝납니다. `tests/edge-calendar-round-trips.test.mjs`·`tests/edge-document-round-trips.test.mjs`·`tests/edge-write-round-trips.test.mjs`는 실제 PostgreSQL에서 기록 수를 3건에서 30건(구성원 41명, 이벤트 업무 43개)으로 늘려도 각 요청의 SQL 문장 수가 같은지, 응답이 같은지 확인합니다. 아직 팀 전체를 읽는 곳은 업무 목록의 셀(한 문장), 문서 추가·순서 변경, 사본 생성·삭제, 문서 탐색기의 출처 목록과 사용자 목록, 감사 기록 조회입니다. 같은 요청 안에서 구성원 목록을 두 번 읽는 것과 별도 트랜잭션인 용량 확인도 남아 있습니다.

2026-11-01 운영 외부의 SQL 해시 시간 제한: 운영 외부 사이트(Supabase 무료 등급)를 release 자동 배포에 연결한 뒤 Cron 수신이 `canceling statement due to statement timeout`으로 끝났습니다. 상태 브랜치도 갱신되지 않았습니다. `canonicalHashes`는 팀 정규 JSON(약 19MB, 31,374행)을 정렬·연결해 해시를 두 번 계산합니다. 작은 DB에서는 정렬이 디스크로 넘어가 풀의 15초 문장 제한을 넘겼습니다. 이제 이 트랜잭션에서만 `SET LOCAL statement_timeout = '120s'`과 `work_mem = '64MB'`를 둡니다. 같은 실행(`boundStore`) 안에서 C의 SQL 해시가 저장된 `canonical_hash`와 한 번 일치하면, 이후 커밋은 `{ current: false }`로 결과 해시만 계산합니다. 단계 기록의 `canonicalHash`에는 `reused`가 붙습니다.

같은 날 후속: 해시 문장의 제한을 올린 뒤에도 운영 외부의 Cron 수신이 같은 오류로 끝났습니다. 운영 팀 정규 JSON은 26.8MB(31,379행)로 개발 사본(19MB)보다 큽니다. `pg_stat_activity`에서는 용량 측정(`capacityTotals`)이 실행 중이었습니다. 동기화 엔진이 쓰는 DB(`worker/sync.mjs`의 `syncDatabase`)는 이제 트랜잭션을 열 때 `SET LOCAL statement_timeout = 120000`(`SYNC_STATEMENT_TIMEOUT_MS`)을 함께 보냅니다. 요청 경로의 트랜잭션은 풀의 15초 제한을 그대로 씁니다(`PostgresDatabase`의 `statementTimeout` 옵션).

2026-11-01 상태 합으로 커밋 비용을 변경 크기에 맞춤: 운영 외부는 밀린 48커밋을 받는 데 커밋당 약 2분이 걸렸습니다. 커밋마다 팀 전체(26.8MB)를 다시 다루는 일이 두 가지였기 때문입니다. 하나는 결과 해시(전체 정규 JSON의 SHA-256)이고, 다른 하나는 용량 합계입니다. ① `server/sync/protocol.mjs`에 순서와 무관한 상태 합(`stateSum`, 기록별 SHA-256을 64비트 네 칸에서 mod 2⁶⁴로 더함)과 변경분 갱신(`stateSumFrom`)을 두었습니다. 이벤트는 `resultSum`을 싣고, 상태 브랜치는 `capabilities: ["sum-1"]`을 알립니다. ② 외부는 상대가 `sum-1`을 알리면 SQL 전체 해시를 계산하지 않고 `resultSum`만 싣습니다. 내부(Node)는 두 값을 모두 계산해 싣고 받은 값을 모두 검증합니다. ③ 외부 C의 합계는 `site_entities`의 `syncTotals` 행에 head와 함께 두고 `commitCanonical`이 갱신하거나 지웁니다. 없으면 `computeTotals`가 정렬 없는 집계 한 번으로 만듭니다. 용량 측정(`capacityTotals`)도 이 행을 써서, 외부 저장마다 팀 전체를 재던 일이 없어졌습니다. 테이블 스키마는 바뀌지 않습니다. `tests/sync-slice-hash.test.mjs`는 SQL 합계가 JS `stateSum`·`assertStateCapacity`·`capacityTotals`와 같은지, 변경분 갱신이 전체 재계산과 같은지 확인합니다. `tests/worker-sync-integration.test.mjs`에서는 내부 SQLite가 외부의 `resultSum`을 검증하는 양방향 흐름에서 외부 게시 18회가 모두 상태 합만으로 처리되고 전체 상태 읽기가 없는지 확인합니다. `tests/worker-publisher.test.mjs`는 상대 알림이 없을 때 이전 형식 해시를 함께 싣는지 확인합니다.

같은 날 후속: 팀 전체 용량 상한을 기본에서 없앴습니다. 저장·게시·수신이 바뀐 기록만 다루게 되었으므로 팀 자료가 커져도 한 번의 처리 비용은 변경 크기에 비례합니다. 전체 용량으로 막으면 팀이 커졌을 때 저장·동기화가 멈추고 사용자가 할 수 있는 일이 없습니다. `capacityLimits`는 `SYNC_MAX_STATE_BYTES`·`SYNC_MAX_ENTITIES`가 없으면 `Infinity`를 돌려주고, 지정하면 그 값을 상한으로 씁니다(1024 미만·정수가 아니면 설정 오류). `shared/sync-limits.js`의 `SYNC_STATE_MAX_*` 상수는 지웠습니다. 남은 상한은 이벤트 파일 32MiB, snapshot 64MiB, receipt 16MiB입니다. checkpoint도 비용을 변경 크기에 맞췄습니다. checkpoint 이벤트는 `resultSum`을 함께 싣고, 외부(`boundStore`의 `unchangedSlice`)는 C를 바꾸지 않는 checkpoint를 `syncTotals`의 합과 비교해 검증한 뒤 C와 snapshot을 읽지 않고 head만 옮깁니다(단계 이름 `checkpointSum`). `resultSum`이 없는 이전 checkpoint는 기존처럼 전체 상태와 snapshot을 비교합니다. `tests/sync-state-capacity.test.mjs`는 기본 무제한과 지정 상한을, `tests/worker-sync-integration.test.mjs`는 내부가 만든 checkpoint를 외부가 전체 상태 읽기 없이 받고 양쪽 상태 해시가 같은지 확인합니다.

2026-11-01 사용 중 발견한 세 가지: ① 설정 창 왼쪽 아래에 빌드 버전과 GitHub 저장소 링크를 둡니다. `vite.config.ts`가 빌드할 때 `git log -1`의 커밋과 날짜를 `__APP_VERSION__`으로 넣고, Git이 없는 사본은 `package.json` 버전을 씁니다. ② 글자색·배경색은 브라우저 색상 선택기 대신 `ColorMenu`의 팔레트로 고릅니다. macOS의 색상 창은 열린 채 마지막 색을 유지하고, 같은 색을 다시 고르면 `input` 이벤트를 보내지 않아 새로 선택한 셀에 적용되지 않았습니다. 팔레트 버튼은 누를 때마다 적용하고, 팔레트에 없는 색만 **다른 색** 입력을 씁니다. 팝업 위치·닫기 동작은 `usePopover`로 `BorderMenu`와 공유합니다. ③ 팀 주간 보기는 팀원마다 캘린더를 따로 요청해 외부 서버 함수가 동시에 여러 개 시작되었고, 그중 일부가 `503 BOOT_ERROR`로 실패했습니다. 같은 기간을 보는 팀원은 `GET /calendar/members`(`listMemberEntries`, 최대 `CALENDAR_MEMBER_BATCH`=50명) 한 번으로 읽고, 외부는 팀의 일정·문서·주간 항목을 한 번만 읽어 사람별로 나눕니다. **일정 다시 불러오기**는 `useCalendarData`의 `retry`로 실패한 팀원만 다시 읽고, 다시 읽는 동안 이전 오류 대신 불러오는 중을 표시합니다. 예전에는 다시 불러오는 동안 오류가 그대로 남고 모든 팀원을 다시 요청해서 버튼이 반응하지 않는 것처럼 보였습니다. `tests/calendar-storage-contract.test.mjs`는 SQLite·PostgreSQL에서 묶음 조회의 사람별 결과가 개인 조회와 같은지, `tests/edge-calendar-round-trips.test.mjs`는 묶음 조회의 문장 수가 일정 수와 무관한지, `tests/frontend-query.test.mjs`는 묶음 요청과 실패한 팀원만의 재시도를, `tests/browser/common-formatting.spec.ts`는 이미 적용된 색을 다시 골라도 적용되는지 확인합니다.

2026-11-02 외부 사본 만들기·수정의 실행 자원 한도(546): 개발 스냅샷(업무 439건, 셀 26,294개)에 문서 300개를 더한 로컬 측정에서 사본 만들기는 CPU 1.8~2.3초, 사본 셀 수정은 4.3초였고 연속 수정마다 약 1.4초씩 늘었습니다. 수정 한 번이 감사 107MB와 재시도 기록 53MB를 썼습니다. 원인은 풀린 사본이 업무마다 팀 공통 서식 규칙(87KB)을 반복해 약 38MB가 되는데, 이를 요청마다 여러 번 정규 JSON으로 만들던 것입니다. ① `sortKeys`가 공유된 서식 객체를 업무마다 복제하지 않아 `pack`이 참조로 처리하고, `DataSession.stored`가 한 요청에서 사본을 한 번만 압축합니다. ② `equal`은 문자열을 만들지 않는 구조 비교로 바꾸고 이미 비교한 객체 쌍은 다시 비교하지 않습니다. 결과는 `canonical(a) === canonical(b)`와 같습니다. 검증용 정규화는 `assertCanonical`로 문자열 없이 확인하고, 사본 revision은 `digestShared`로 반복 객체의 텍스트를 재사용합니다(같은 해시). ③ 캡처는 명령을 한 번 직렬화해 크기 검사·해시·outbox에 함께 쓰고, 미전송 명령 재생은 저장된 텍스트와 `payload_hash`를 씁니다. 용량 상한이 없으면 바뀐 기록의 크기를 재지 않습니다. ④ 사본 이름 확인은 `reportSummaries`, 문서 복사는 `listChildren`으로 복사할 문서만 읽습니다. 외부 데이터 요청은 `withDocumentImageReferences` 범위 안에서 문서 본문의 이미지를 한 번만 파싱합니다. ⑤ 저장 형식(승인): 사본 생성 감사는 `{name, count}`, 사본 수정 감사는 공유 사전 형태, `site_operations.response`는 `pack`한 JSON으로 기록하고 읽을 때 풉니다([데이터 형식](DATA_FORMAT.md#보기사본계정)). 같은 측정에서 사본 만들기는 0.65~0.83초, 사본 셀 수정은 0.96초(연속 수정마다 약 0.09초 증가), 수정 한 번의 기록은 4.4MB와 2.2MB가 되었습니다. `tests/sync-protocol.test.mjs`는 무작위 값 5,000쌍에서 `equal`·`assertCanonical`이 `canonical()`과 같은 결과인지, `digestShared`가 `digest`와 같은 해시인지 확인합니다. `tests/report-storage-contract.test.mjs`는 PostgreSQL에서 생성 감사 요약, 압축된 수정 감사와 재시도 기록, 같은 재시도 응답, 이력의 삭제한 업무 복구를 확인합니다. 남은 비용은 사본 연속 수정 때 쌓이는 미전송 명령이었습니다. 미전송 사본 수정 10건을 한 번에 게시하면 CPU 3.3초에 3건이 남았습니다. 그래서 동기화 lease가 없을 때 같은 사본의 연속 수정은 P의 마지막 행을 교체해 하나로 둡니다([동기화 프로토콜](SYNC_PROTOCOL.md#postgresql-업무-저장소와-외부-실행-자원-경계)). 같은 측정에서 사본 수정 12회가 모두 0.5~0.6초였고, 수정 10·30건 뒤의 게시가 각각 약 0.6초였습니다. `tests/report-storage-contract.test.mjs`는 연속 수정이 미전송 명령 하나로 합쳐지고 그 결과가 저장된 사본과 같은지, lease가 있으면 따로 쌓이는지, 되돌린 수정은 명령을 남기지 않는지 확인합니다.

2026-11-02 외부 충돌 보관함: 운영 외부에서 공통 서식 충돌(열 전체 서식, `formats`와 셀 439개)을 해결하면 `546 WORKER_RESOURCE_LIMIT`가 났습니다. Edge의 충돌 목록은 C 전체를 읽었고(`readState`), 해결은 C 전체에 명령을 적용(`reduce`)한 뒤 팀 전체를 다시 투영(`materialize`)했습니다. 이제 목록은 `sync_conflicts`만 읽고, 해결은 해결할 충돌·그 명령의 기록·미전송 명령이 건드린 기록만 `CanonicalSlice`로 읽어 `reduceSlice`로 검증한 뒤 `materializeSlice`로 그 기록만 다시 투영합니다. `tests/worker-sync-integration.test.mjs`는 양쪽이 같은 제목을 바꿔 생긴 충돌을 외부에서 목록·단건 조회하고 제출 내용으로 해결해, 외부 화면에 바로 보이고 내부도 같은 제목과 상태 해시가 되는지 확인합니다.

2026-11-02 오류 표시와 사본의 문서 이미지: 오류 안내(`.error-note`)와 업무표 상단 오류(`.board-error`)는 팀 테마 색 대신 공통 빨간 계열(`--error-ink`·`--error-soft`·`--error-border`)로 표시합니다. 외부 사본 만들기는 복사하는 문서가 가리키는 이미지가 R2에 없으면 거절하는데, 그동안 문서 편집기용 문구("이미지를 다시 붙여넣으세요")가 나와 원인을 알 수 없었습니다. `R2ImageStore.validate`는 없는 이미지를 모두 모아 `details.missingImages`로 알리고, 사본 만들기는 그 이미지를 가진 업무·문서 이름을 담아 거절합니다. 누락 이미지는 운영자 PC의 `npm run sync:external-import -- --settings … --images`로 GitHub에서 R2에 다시 설치합니다([설치 안내](CLOUD_SETUP.md)). `tests/report-storage-contract.test.mjs`가 업무·문서 이름이 담긴 거절을 확인합니다.

2026-11-02 행 붙여넣기의 문서: 외부에서 행 복사 후 **복사한 행 붙여넣기**가 `Unrecognized keys: "revision", "hasContent"`로 거절됐습니다. 붙여넣는 행의 문서는 `copiedRowSchema`가 `{id, title, markdown}`만 받는데(2026-10-29부터 strict), 외부의 내용 포함 문서 목록(`?content=1`, 사본 문서 묶음)은 목록용 `revision`·`hasContent`·`updatedAt`과 문서가 없을 때의 빈 `main` 자리 문서까지 돌려줬습니다. 내부는 내용 포함 목록에서 저장된 문서만 `{id, title, markdown}`으로 돌려주므로 외부도 같게 맞췄고(`listView`의 `content: "stored"`), 화면의 `documentsForCopy`도 세 필드만 보냅니다. `tests/document-storage-contract.test.mjs`가 SQLite·PostgreSQL 모두 업무·사본 행의 내용 포함 목록이 `copiedRowSchema`를 통과하는지 확인합니다.

2026-11-02 없는 이미지는 없는 대로: 외부 사본 만들기가 원본 문서 이미지가 R2에 없어 거절됐습니다. 이미지 파일이 없다는 이유로 저장·사본·동기화가 멈추는 것보다, 그 이미지만 **이미지 없음**으로 보이고 나중에 지우고 다시 붙여넣는 편이 낫다는 결정에 따라 파일 존재 검사를 모두 걷어냈습니다. 외부는 쓰기마다 하던 R2 존재 확인(`R2ImageStore.validate`)을 같은 팀 주소 검사(`imageReferences`)로 바꾸고, 게시는 R2에 없는 이미지를, 수신은 Git에 없거나 해시가 맞지 않는 이미지를 건너뜁니다(`worker/sync-images.mjs`). 내부도 문서 저장의 파일 존재 검사(`validateDocumentImages`)를 빼고, 게시·수신(`server/sync/background-worker.mjs`)에서 같은 기준으로 건너뜁니다. 건너뛴 이미지는 `GraeBoard image skipped` 경고로 남습니다. R2 장애처럼 확인 자체가 실패하면 지금처럼 멈추고 다시 시도합니다. 화면(`DocumentImageView`)은 이미지를 불러오지 못하면 **이미지 없음 · 지우고 다시 붙여넣으세요**를 표시합니다. 사본 이미지 누락을 업무·문서 이름으로 알리던 거절(같은 날 PR #27)은 더 이상 생기지 않으므로 지웠습니다. `tests/missing-images.test.mjs`(외부 게시·수신), `tests/sync-image-reference-review.test.mjs`(내부 Git 게시·수신), `tests/report-storage-contract.test.mjs`(외부 사본), `tests/browser/task-documents.spec.ts`(표시)가 확인합니다.

2026-11-02 문서 간 링크: **문서 전체 페이지로 보기**가 있는 모든 곳, 즉 업무 상세(원본·사본), 캘린더 일정 상세, 꼬리 메모 카드(원본·사본)의 그 버튼 왼쪽에 **링크 복사**(`CopyDocumentLinkButton`)를 두고, 리치 문서에 붙여넣은 링크를 문서 아이콘과 대상의 현재 제목으로 표시해 클릭하면 그 대상을 엽니다. 업무 상세는 여러 문서 탭이 있어도 업무 상세 전체가 대상입니다. ① 저장 형식은 바꾸지 않습니다. 링크는 본문 안의 일반 Markdown 링크이며 경로는 `/links/task/<UUID>`, `/links/calendar/<UUID>`, `/links/memo/<팀>/<연도>/<메모>`, `/links/report-task/<사본>/<업무>`, `/links/report-memo/<사본>/<메모>`입니다. 출처 없는 경로라 동기화한 내부·외부 사이트에서 같은 ID로 열리고, 사본의 업무·메모는 원본과 같은 ID라 사본 ID를 함께 둡니다(`shared/document-links.js`, [데이터 형식](DATA_FORMAT.md#문서-링크)). ② 복사는 `text/plain`에 절대 주소, `text/html`에 제목을 담은 `<a>`를 씁니다. 비동기 클립보드가 없는 HTTP 사이트에서는 같은 클릭의 `copy` 명령으로 채웁니다. 앱 전용 MIME은 Firefox·Safari의 `ClipboardItem`이 지원하지 않아 쓰지 않고, HTML의 `<a>`를 앱 안 붙여넣기에도 씁니다. ③ `DocumentLinkNode.ts`의 `document_link`는 글자가 일반 텍스트 하나인 이 경로의 링크를 인라인 원자 노드로 읽고 같은 Markdown 링크로 씁니다. 붙여넣기·실행취소·한글 입력은 이미지처럼 노드 단위로 동작하고, 서식 있는 링크 글자와 토글 제목 안의 링크는 기존 링크 마크로 남습니다. `safeDocumentLink`·`checkMarkdown`·`safeClipboardSlice`는 이 경로만 추가로 허용하고 다른 상대 주소는 이전처럼 원문에 둡니다. 같은 사이트의 주소만 붙여넣으면 조회한 제목을 링크 글자로 저장하며, 이 변경은 붙여넣기와 함께 한 번에 실행취소됩니다. ④ 제목은 열린 문서마다 `DocumentLinkTitles`가 노드 뷰의 요청을 모아 `GET /api/document-links?links=경로,…`(최대 50개)로 한 번에 조회하고, 창 포커스·링크로 연 상세를 닫을 때·같은 탭의 제목·메모 이름 저장과 업무 셀 이벤트로 갱신합니다. 조회 중·실패·대상 없음은 저장된 글자를 표시하고(없음은 흐린 취소선), 조회한 제목은 본문에 쓰지 않습니다. 새 API는 일정 경로 표에 두고 `server/storage/sqlite-document-links.mjs`·`worker/storage/postgres-document-links.mjs`가 각 대상을 여는 조회와 같은 기준(팀 접근, 삭제·보관 연도, 개인 일정 소유자, 사본에 있는 행)으로 답하며 열 수 없는 대상은 응답에서 뺍니다. 외부는 읽을 수 있는 팀마다 한 번 읽고 메모 제목과 사본 행의 작업 이름을 SQL로 꺼내, 문서 본문이나 사본 전체를 Edge에서 풀지 않습니다. ⑤ 링크는 어느 종류든 현재 화면을 바꾸지 않고 `Workspace`의 `DocumentLinkContext`가 그 위에 창을 쌓아 엽니다(`DocumentLinkPanel`). 닫기(X·Esc)는 한 단계씩 돌아오고 아래 문서·일정 상세와 스크롤은 그대로입니다. 업무는 `GET /api/calendar/tasks/:id`와 대상 팀의 `/calendar/teams/:teamId`로 캘린더의 주간 업무 상세와 같은 `StandaloneRowPanel`(캘린더도 이것으로 바꿈)을, 일정은 `CalendarEntryPanel`을 엽니다. 링크로 연 일정 상세가 캘린더 밖에서 테마·제목 입력 모양이 달랐던 문제는 캘린더 화면과 같은 범위(`.workspace[data-screen=calendar]`·`.calendar-workspace`, 테마·팔레트 속성)를 상자 없는 감싸개로 주어 고쳤습니다. 메모와 사본 메모는 꼬리 메모 카드의 `DocumentPage`를 전체 페이지 전용(`onClose`)으로 쓰고 같은 `DocumentEditor`·메모 문서 경로·초안 키로 엽니다(`MemoLinkPanel`, `.annual-memos` 범위 감싸개). 같은 메모가 아래 카드에도 열려 있으면 두 편집기가 본문 SSE로 서로의 저장을 병합합니다. 사본 업무는 `GET /api/reports/:id`의 행을 `RowPanel`의 `propertiesReadOnly`로 엽니다. 사본 셀 편집은 열린 사본의 초안·revision에 묶여 있어 위에 쌓은 창에서는 속성을 볼 수만 있고, 문서는 사본 문서 경로로 따로 저장되므로 편집할 수 있습니다. **사본에서 열기**는 열린 창을 위에서부터 각자의 저장 경로(`RowPanel`의 `leave`, `CalendarEntryPanel`의 `close`, 메모 창의 `flush`, `useOpenDocumentLink`로 등록)로 닫고 연간 업무 화면→팀→사본(`openCopy`) 순서로 한 단계씩 옮긴 뒤 사본의 업무 상세(`reportMode`·`documentReport`)를 엽니다. 저장에 실패한 창이 있으면 옮기지 않습니다. 이미 열린 대상의 링크는 다시 열지 않습니다. 닫으면 제목을 다시 조회하고 연간 업무 표와 캘린더(`reloadKey`)를 다시 읽습니다. ⌘/Ctrl+클릭은 절대 주소를 새 탭으로 열고, 열 수 없는 대상은 문서 위에 오류를 표시합니다. 꼬리 메모 아코디언을 펼치거나 스크롤하지 않으므로 메모 영역의 배치가 바뀌어도 링크 동작은 같습니다. ⑥ `/links/…` 주소로 열면 `Workspace`가 화면 경로를 읽기 전에 주소를 `/`로 바꾸고, 대상을 찾으면 그 팀으로(일정은 `useWorkspaceRoute.commit("calendar", true)`로 캘린더 화면으로) 옮긴 뒤 ⑤와 같은 창을 엽니다. 돌아갈 화면이 없는 경우라 팀·화면만 옮깁니다. 찾지 못하면 연간 업무 상단에 오류를 표시합니다. 내부 서버의 화면 대체 경로와 외부 gateway의 `single-page-application` 설정이 이 주소에도 `index.html`을 제공합니다. 검증: Node.js 22.23.1·임시 PostgreSQL 17.11의 전체 테스트 620건이 실패·skip 없이 통과했습니다. `tests/calendar.test.mjs`는 SQLite HTTP에서 팀원·열람자·다른 팀 사용자·시스템 관리자별 결과, 이름 변경 반영, 삭제한 업무 제외, 잘못된 경로·연도·절대 주소·50개 초과 거절(400)을, `tests/calendar-storage-contract.test.mjs`는 SQLite·PostgreSQL 서비스에서 업무·일정의 같은 결과와 다른 팀 사용자의 빈 결과, 삭제한 일정 제외, 외부 HTTP 경로를, `tests/document-storage-contract.test.mjs`는 두 엔진에서 원본·사본 메모와 사본 업무의 제목(원본 이름과 독립), 없는 연도·메모·행·사본 제외, 다른 팀 사용자의 빈 결과, 메모 이름 변경과 삭제를 확인합니다. `tests/browser/document-links.spec.ts` 13건(업무·일정·꼬리 메모·사본 업무·사본 메모의 복사 버튼 위치와 클립보드 내용, HTTP 사이트의 복사 명령, 붙여넣기·주소만 붙여넣기·실행취소·원문, 현재 제목과 본문 무변경, 업무·일정 열기와 발표 중 열기, 업무 상세에서 연 메모가 화면을 바꾸지 않고 위에 열려 저장되고 이어진 링크가 쌓였다 한 단계씩 닫히는지, 다른 해 메모, 일정에서 연 메모를 닫으면 캘린더·일정 상세·스크롤이 그대로인지, 사본 업무(속성 읽기 전용·문서 편집·**사본에서 열기**)와 사본 메모, 캘린더에서 연 일정과 링크로 연 일정의 머리글 계산 스타일·초점이 같은지, 업무·일정·메모 주소로 열기, 열 수 없는 대상, 기존 HTTP 링크)이 Chromium·Firefox·WebKit 모두 통과했습니다. 함께 실행한 `task-documents`·`document-sync`·`calendar-improvements`·`monthly-calendar`·`workspace-navigation`·`annual-memos`·`sheet-format-memo`·`report-editing`을 포함해 Chromium 178건 중 172건, Firefox·WebKit 356건 중 336건이 통과하고 8건은 Chromium 전용 검사로 skip되었습니다. 실패는 브라우저마다 `monthly-calendar` 3건, `annual-memos`의 800px 메모 1건, `sheet-format-memo`의 발표 2건이며 기준 커밋 `24deed5`에서도 같은 날짜(2026-11-02)에 똑같이 실패합니다(Chromium에서 확인). 프런트엔드·Edge 빌드도 통과했습니다.

2026-11-02 꼬리 메모 하단 고정과 리치 문서 블록 손잡이: ① 꼬리 메모 아코디언은 행 수와 관계없이 표 영역 맨 아래에 고정합니다. 처음에는 접힌 제목 행만 `.sheet-scroll` 안에서 sticky로 고정하고 펼치면 표 끝에 두었는데, 펼친 뒤 표를 올리면 메모가 함께 사라진다는 후속 의견에 따라 구조를 바꿨습니다. `Grid`는 `footer`를 `.sheet-scroll` 다음의 형제로 그리고 `.grid-area.has-sheet-footer`를 세로 flex로 둡니다. 접으면 제목 행만, 펼치면 높이가 있는 패널이 아래에 고정되고 표는 남은 높이에서 따로 스크롤하므로, 행이 패널 뒤로 숨지 않고 키보드 이동·가상 행 위치 계산도 표 영역 기준 그대로입니다. 열고 닫을 때 표를 스크롤하지 않으므로 `AnnualMemoPanel`의 표 끝 이동과 `DocumentPanel`의 `scrollOnOpen`을 지웠습니다. 패널 높이는 사용자가 정하지 않았으면 CSS `min(460px, 60%)`, 최소 200px, 최대 `100% - 120px`(표 머리글과 몇 행)이며, 확대·창 크기 변경에도 같은 프레임에 맞춰집니다. 위쪽 가장자리 구분선은 메모 폭 조절(`DocumentPage`)과 같이 포인터 캡처·방향키 20px(Shift 100px)·Home/End·Esc 취소를 지원하고 놓을 때 사용자·팀·원본 연도/사본별 `weekly-plan:memo-height:…`에 저장합니다. 메모 카드는 열린 `<dialog>`라 기본 `height: fit-content`를 `auto`로 바꿔 패널 높이를 채우고 본문만 스크롤합니다. 메모 문서가 없으면 `:has()`로 패널을 제목·탭 높이로 줄입니다. 업무 표의 가로 스크롤 레일은 표 영역 아래쪽(패널 바로 위)에 둡니다. 실제 데이터(1366×900, 표 폭 1733px)에서 행과 꼬리 메모 사이에 흰 14px 띠가 보인다는 의견에 따라, 레일은 자리를 차지하는 일반 스크롤 막대가 실제로 필요할 때만 그 두께만큼 높이를 갖습니다. 레일 안의 숨긴 측정 요소(`.sheet-scrollbar-probe`)로 막대 두께를 재고, 표가 넘칠 때만 `--sheet-rail-size`를 그 값으로 둡니다. 실제 스크롤 요소(`.sheet-horizontal-scroll-track`)는 레일 아래쪽 끝에 붙어, 겹침 막대(macOS 트랙패드)에서는 투명한 14px 영역으로 행 아래쪽에 겹치고 `pointer-events: none`으로 셀 클릭을 통과시키며, 스크롤할 때 막대만 보입니다. 이 경우 막대를 끌 수는 없고 트랙패드 좌우 쓸기·Shift+휠로 이동합니다. 키보드 이동은 `scroll-padding-bottom: var(--sheet-rail-size)`와 가상 행의 `scrollPaddingEnd` 18px(일반 막대 최대 두께)로 선택한 행을 막대 위에 둡니다. ② 문서의 특정 줄을 옮기려면 원문을 고쳐야 했으므로 `src/DocumentBlockHandle.tsx`가 리치 편집기에 블록 손잡이를 더합니다. 블록은 최상위 블록·목록 항목·토글 내용의 블록이고 표·인용·코드 블록은 통째로 다룹니다. 끌기는 설치된 `@milkdown/kit/plugin/block`의 HTML 드래그 대신 공통 `trackPointerDrag`를 쓰므로 `dataTransfer`·이미지 업로드·다른 편집기로의 드롭 경로를 타지 않습니다. 놓을 위치는 ProseMirror `dropPoint`로 그 블록이 들어갈 수 있는 가장 가까운 경계를 고르고, 목록 밖에 놓은 항목은 원래 종류의 목록으로 감싸며 옆의 같은 종류 목록과 합칩니다. 끝의 빈 입력 줄(저장하지 않는 trailing 문단) 아래로는 옮기지 않습니다. 이동·복제·삭제는 `closeHistory`를 둔 한 트랜잭션이라 실행취소 한 번으로 되돌리고, 끄는 블록은 decoration으로 흐리게 표시해 원격 병합 중에도 위치를 따라갑니다. 메뉴는 `DocumentSlashMenu`(목록 이름·비활성 항목·묶음 제목 추가)를 재사용합니다. 전환은 툴바·`/` 메뉴와 같은 `blockCommand`로 실행하고, 같은 명령을 dispatch 없이 실행해 적용할 수 없는 형식을 비활성화합니다. Alt+Shift+위/아래는 현재 블록을 이웃 블록 너머로 옮기며 목록·토글의 처음과 끝에서는 바깥으로 나갑니다. 손잡이 자리를 위해 `.document-prose` 왼쪽 여백을 21→30px(600px 이하 13→24px)로 넓혔습니다. DB·저장 형식은 바꾸지 않았습니다. 검증: Node.js 22.23.1·임시 PostgreSQL 17.11에서 `npm test` 619건 통과(실패·skip 0), `npm run build`·`npm run build:edge` 통과. `annual-memos`·`document-editor-blocks`·`task-documents`·`document-sync`·신규 `document-block-handle` 브라우저 검사는 Chromium 86건 통과, Firefox·WebKit 각 83건 통과·3건 skip(기존 브라우저 전용 검사)입니다. 빈 띠 제거 후속 검증은 같은 다섯 검사에서 Chromium 86건 통과·1건 skip, Firefox 83건 통과·4건 skip, WebKit 84건 통과·3건 skip(신규 일반 막대 검사는 WebKit 전용)이고, 가로 스크롤 레일을 쓰는 `workspace`·`row-menu` 검사 2건도 세 브라우저에서 통과했습니다. `npm run build`·`npm run build:edge`도 다시 통과했습니다. 아래쪽 패널 전환 후에는 `annual-memos`·`document-editor-blocks`·`task-documents`·`document-sync`·`document-block-handle`·`sheet-format-memo`·`workspace-improvements`·`git-draft-sync` 검사가 Chromium 105건 통과·1건 skip, Firefox 102건 통과·4건 skip, WebKit 102건 통과·3건 skip이고, 꼬리 메모·가로 스크롤을 쓰는 `workspace`·`row-menu` 검사 3건도 세 브라우저에서 통과했습니다. 실패는 원본 `main`(24deed5)에서도 같은 줄에서 실패하는 `sheet-format-memo`의 발표 커서 검사 2건(열린 메모 카드가 `dialog[open]`이라 표 위 레이저·지우개 커서 규칙이 꺼짐)과, WebKit에서 따로 3회 반복하면 모두 통과하는 `task-documents`의 표 셀 Shift+Enter 검사 1건입니다. 패널 전환에 맞춰 열 때 표가 내려가던 기대(`sheet-format-memo`)와 발표 중 표 영역 안에 메모가 있던 기대(`workspace`)를 고쳤습니다. `annual-memos.spec.ts`는 행이 적을 때와 많을 때의 고정·가로 스크롤 위치·끝까지 내렸을 때의 마지막 행과 제목 행 사이 간격(일반 막대 두께 또는 0)·겹친 막대 아래 셀 클릭·키보드 이동·열고 닫을 때의 표 위치, 펼친 패널의 고정·기본 높이·모든 행 도달·포인터 끌기와 Esc 취소·방향키/Shift/Home/End·닫았다 열기와 새로고침 뒤 높이 유지를, WebKit에서는 `::-webkit-scrollbar`로 만든 12px 일반 막대의 자리·동기화·키보드 이동을, `document-block-handle.spec.ts`는 손잡이 위치·끌기와 Markdown 순서·Esc 취소·실행취소/재실행·목록 항목·메뉴 전환·키보드 탐색·바깥 클릭·복제·삭제·Alt+Shift 이동·토글 경계·이미지 문단(재업로드 없음)·읽기 전용과 원문 모드를 확인합니다. 원본 `main`에서도 실패하던 `annual-memos.spec.ts`의 800px 메모 검사는 토글 버튼 폭(560px)을 영역 폭과 비교하던 기대값이라 전체 폭 제목 행을 재도록 고쳤습니다.

2026-11-02 캘린더 주간 할 일 개선: 사용자 요청 네 가지를 반영했습니다. ① **이번주 할일 확인**은 진행 표시 없이 버튼만 잠겨 가져오는 중인지 알 수 없었습니다. 그 주의 주간 할 일 영역에 연간 업무와 같은 캐릭터 로딩(`LoadingState`, 문구 **업무를 불러오는 중**)을 표시하고, 캘린더 전체·팀 주간의 팀원별·업무 선택 목록의 문구만 있던 로딩도 같은 캐릭터로 바꿨습니다. 좁은 열에는 `.loading-state.compact`(48px)를 씁니다. `role=status`와 움직임 줄이기 설정은 기존 `GraeLoading`을 그대로 따릅니다. ② **주간 업무 추가** 창은 제목만 보여 비슷한 업무를 고르기 어려웠습니다. 창을 `wide`로 넓히고 팀원(`MemberValue`)·상태(`PropertyBadge`)를 함께 보여 주며, 문서 표시는 제목 바로 오른쪽에 둡니다(줄바꿈되면 마지막 줄 끝). **속성 필터**는 작업을 뺀 활성 속성을 `PropertyFilter`로 거르며, 페이지가 맞도록 서버에서 페이지 전에 적용합니다(`GET /calendar/tasks`의 `filters`, 8,000자·50개 조건 이내). ③ 주간 할 일에 넣은 업무를 지울 방법이 없었습니다. 항목에 마우스를 올리거나 포커스하면 모서리에 **주간 업무에서 삭제**(X)가 나타나고, 일정 삭제처럼 확인 없이 지운 뒤 8초 동안 **실행취소**로 같은 자리에 되살립니다(`DELETE /calendar/weekly`, `POST /calendar/weekly/restore`). 원본 업무와 다른 주·다른 사람의 목록은 바뀌지 않습니다. 터치 화면은 X를 항상 표시합니다. ④ 문서가 작성된 업무는 주간 항목 오른쪽 아래에 문서 아이콘을 표시합니다. 연간 업무 표시와 같이 `hasDocument`일 때 표시하고 `documentCount`가 2 이상일 때만 숫자를 함께 보입니다(사용자 피드백: 문서 1개는 아이콘만). 업무 선택 창도 같은 규칙입니다. 주간 항목 조회는 SQLite에서 `hydrateTasks`와 같은 `task_documents` 집계를, 외부에서 표시할 업무만 묶은 `documentSummaries` 한 번의 SQL을 더합니다. 캘린더에서 연 업무 상세의 문서 저장은 화면의 주간 항목에도 바로 반영합니다. 외부 `addWeekly`·가져오기가 tombstone을 기존 항목으로 보던 부분도 함께 고쳤습니다. DB 스키마·저장 형식 변경은 없습니다. `tests/calendar-storage-contract.test.mjs`가 SQLite·PostgreSQL 모두 업무 선택의 팀원·상태·문서와 속성 필터, 주간 항목의 문서 수, 삭제·실행취소·재시도·권한 거절·삭제 후 재추가를, `tests/calendar.test.mjs`가 필터와 페이지·잘못된 조건, 삭제 순서 복원·삭제된 원본의 되돌리기·다른 팀 업무 거절을, `tests/edge-calendar-round-trips.test.mjs`가 필터·문서 수를 더해도 외부 조회 문장 수가 일정하게 유지되는지, `tests/worker-sync-integration.test.mjs`가 내부·외부 어느 쪽에서 지워도 상대편에서 지워지는지 확인합니다. `tests/browser/calendar-weekly-tasks.spec.ts`가 세 브라우저에서 로딩·넓은 창과 필터·삭제와 실행취소·문서 수를 확인합니다. 검증: Node 전체 테스트 622건 모두 통과(건너뜀 0건, PostgreSQL 17), `npm run build`·`npm run build:edge` 통과, 캘린더 브라우저 검사(새 검사와 `monthly-calendar`·`calendar-improvements`·`calendar-controls`·`calendar-tags`·`calendar-theme`)는 브라우저마다 90건 중 Chromium 87건, Firefox·WebKit 86건 통과·1건 건너뜀입니다. 실패한 3건(`monthly-calendar.spec.ts`의 늦은 팀원 응답·카드 이동·드래그 취소)은 변경 전 커밋에서도 같은 단계에서 실패합니다.

2026-11-02 떨어진 영역 복사와 실행취소 위치: 사용자 요청 두 가지입니다. ① ⌘/Ctrl로 떨어진 셀을 고르면 **복사할 때는 하나의 연속된 영역을 선택하세요.**로 막혀 복사할 수 없었습니다. `src/selection-areas.js`의 `copyLayout`은 모든 영역의 경계로 행·열을 구간으로 자르고, 선택한 행 구간과 열 구간이 만나는 칸이 모두 어느 한 영역 안에 있을 때만 그 행·열을 시트 순서로 이어 기존 `createClipboard`에 넘깁니다. 사이의 선택하지 않은 행·열은 뺍니다. 같은 행의 다른 열, 같은 열의 다른 행, 행·열 전체 선택, 겹친 영역이 여기에 해당하며, 엇갈리면 **여러 영역을 복사할 때는 같은 행 또는 같은 열의 영역을 선택하세요.**를 표시합니다. 2,000셀 한도, 숨긴 행·필터에서 제외한 행의 제외, 붙여넣기·서식 복사의 한 영역 제한은 그대로입니다. ② 실행취소·재실행 뒤 무엇이 되돌아갔는지 알기 어려웠습니다. 이제 되돌린 셀을 선택하고 화면 밖이면 그 위치로 옮깁니다. 원본의 셀 작업은 응답의 `cells`로, 공통 서식은 실행 전후 규칙을 ID별로 비교한 `changedRules`(서버 서식 복원과 같은 기준)로 대상을 정합니다. 보이는 행을 모두 담은 규칙은 열 선택, `keys: null` 규칙은 행 선택으로 되돌립니다. 행 삭제를 되돌리면 목록을 다시 읽은 뒤 되살린 행을 고르고, 업무 추가 취소·삭제 재실행은 `nearbyRows`로 그 자리를 이어받은 아래 행(없으면 위 행)을 고릅니다. 사본은 `sheetChanges`가 실행취소 전후 시트를 비교해 바뀐 셀·서식 규칙·추가된 행·순서만 바뀐 행(가장 길게 유지된 순서 밖의 행)·지운 행의 자리를 찾습니다. `changeSelection`은 그중 보이는 대상만 사각형 영역으로 묶어 선택하고(100개를 넘으면 감싸는 범위 하나) 시트 순서의 첫 영역으로 기존 `jump`를 보냅니다. 새 `jump.nearest`는 이미 보이는 셀이면 화면을 움직이지 않습니다. 현재 선택이 대상을 모두 담고 있으면(`coversAll`) 선택은 그대로 둡니다. 값이 같아 서버가 저장을 건너뛴 셀 때문에 방금 쓴 선택이 줄어들지 않게 하기 위해서입니다. 실행취소를 기다리는 사이 표나 찾기로 선택을 바꾸면(`selectionEpoch`) 선택을 옮기지 않습니다. 툴바·단축키·삭제 알림·저장 실패 재시도가 모두 같은 경로를 씁니다. 포커스도 고쳤습니다. 선택한 텍스트 셀의 입력 준비 textarea는 나타날 때마다 포커스를 가져가 검색창에 입력하는 중에도 표로 옮겼습니다. 기준 커밋에서도 `tests/browser/find.spec.ts`의 첫 검사가 이 때문에 실패했습니다. 이제 표 밖의 input·textarea·select·contenteditable에 포커스가 있으면 가져가지 않습니다. 단축키로 되돌렸거나 저장 중 잠긴 버튼에서 포커스가 사라졌으면 표에 포커스를 두어 새 선택에서 바로 방향키를 씁니다. DB·저장 형식·서버는 바꾸지 않았습니다. 기존 `tests/browser/report-editing.spec.ts`의 사본 다중 삭제 검사는 이제 되살린 두 행이 선택되므로, 다음 삭제 전에 첫 행만 다시 고르도록 고쳤습니다. 검증: Node.js 22.23.1과 임시 PostgreSQL 17.11의 `npm test` 624건이 실패·skip 없이 통과했습니다(새 `tests/selection-areas.test.mjs` 5건 포함). `npm run build`·`npm run build:edge`가 성공했습니다. 새 `tests/browser/selection-copy-undo.spec.ts`(떨어진 영역의 TSV·HTML·앱 클립보드, 엇갈린 영역 안내, 원본·사본의 화면 밖 셀·열 서식·행 삭제 실행취소, 단축키 뒤 키보드 이동, 검색창 포커스 유지)는 Chromium·Firefox·WebKit 각 3건이 통과했고 Chromium 5회 반복 15건도 통과했습니다. Chromium의 관련 검사(새 spec, `workspace`·`report-editing`·`find`·`row-menu`·`common-formatting`·`sheet-format-memo`·`workspace-improvements`) 204건 중 198건이 통과했습니다. 실패 6건은 기준 커밋에서도 실패합니다. 발표 중 포인터 커서 2건, 내 계정 메뉴의 **접속 토큰** 항목 1건, 세션 만료 재인증 2건이고, 열 머리글 드래그 1건은 실행취소 응답 전에 드래그해 기준 커밋과 이 브랜치 모두 8회 중 3회 실패하는 경쟁 조건입니다. Firefox·WebKit에서는 새 spec·`report-editing`·`find` 38건이 모두 통과했고, `workspace`의 복사·붙여넣기·실행취소·선택·한글 입력 관련 67개×2 중 127건 통과, 6건은 Chromium 전용 skip, 1건은 같은 WebKit 열 머리글 드래그 경쟁 조건이었습니다.

같은 날 후속(PR #34 사용자 확인): ① ⌘/Ctrl로 여러 셀을 고른 뒤 하나를 빼려고 다시 ⌘/Ctrl로 눌러도 겹친 영역만 더해져 빠지지 않았습니다. Microsoft 365 Excel처럼 이미 선택한 셀을 ⌘/Ctrl로 누르면 그 셀을, 선택한 셀에서 시작해 ⌘/Ctrl로 끌면 끈 범위를 선택에서 뺍니다. 선택한 행 번호·열 머리글(행·열 전체 선택)도 같고 머리글 드래그로 여러 행·열을 뺄 수 있습니다. `selection-areas.js`의 `subtractRange`가 영역에서 범위를 빼고 남은 위·왼쪽·오른쪽·아래 사각형을 돌려주며, 남은 조각이 여전히 표의 모든 열(행)에 걸치면 행(열) 선택으로 남겨 공통 서식 경로를 유지합니다. `Grid`의 `without`은 겹치지 않은 영역을 원래 기준·활성 셀 그대로 두고 마지막 영역을 활성 영역으로 삼습니다. 모두 빼면 Esc와 같은 빈 선택입니다. 서식 복사 중과 Shift를 함께 누른 경우, 선택하지 않은 곳의 ⌘/Ctrl 클릭은 기존처럼 영역을 더합니다. 기존 `workspace.spec.ts`의 떨어진 영역 테두리 검사는 겹친 영역을 만들려고 선택한 셀을 ⌘/Ctrl로 누르던 것을, 선택하지 않은 셀에서 시작한 ⌘/Ctrl 드래그로 바꿨습니다. ② 복사 거절 안내가 남아 있으면 다음 복사가 성공해도 잘못하고 있는 것으로 보였습니다. `Grid`의 새 `onCopied`는 복사 결과(성공은 빈 문자열, 거절은 안내 문구)를 알리고, `App`은 마지막 복사 거절 문구를 기억했다가 성공하면 화면의 안내가 그 문구일 때만 지웁니다. 저장 실패·붙여넣기 거절 같은 다른 안내는 그대로입니다. 검증: 새 `tests/selection-areas.test.mjs` 6건, `npm test`(Node.js 22.23.1·임시 PostgreSQL 17.11) 625건 실패·skip 없이 통과, `npm run build`·`npm run build:edge` 성공. `tests/browser/selection-copy-undo.spec.ts`(셀 클릭·드래그·행/열 머리글로 빼기, 복사 성공 후 안내 해제와 다른 안내 유지 추가)는 Chromium·Firefox·WebKit 각 4건을 두 번씩 24건 통과했습니다. WebKit은 전체 선택 뒤 마지막 열로 가로 스크롤하므로 검사 도우미가 맨 위로 갈 때 왼쪽 끝으로도 옮깁니다. Chromium 관련 검사 205건 중 199건 통과, 실패 6건은 위에 적은 기준 커밋 실패와 같습니다. Firefox·WebKit의 새 spec·`report-editing`·`find` 40건, `workspace`의 복사·붙여넣기·실행취소·선택·한글 입력 관련 134건 중 128건 통과·6건 Chromium 전용 skip으로 실패는 없었습니다.

2026-11-02 일정 문서 동기화 충돌: 운영 공유본의 미해결 충돌 37건은 모두 외부에서 만든 일정 2건의 본문을 내부에서 편집한 데서 생겼습니다(근본 6건 `Entity generation changed`, 나머지 31건은 그 뒤 자동 저장의 `Failed dependency`). 내부는 일정 문서를 `calendar_entries LEFT JOIN document_versions`로 읽어 본문이 없는 일정도 빈 문서로 보고, 캡처(`server/sync/capture.mjs`)는 `sync_entities` 행이 없으면 genesis 토큰(`initialToken`)으로 편집 명령을 만들었습니다. 외부는 본문을 처음 저장할 때만 문서를 만들므로 외부에서 만든 일정의 첫 내부 본문 저장이 공유본에 없는 문서의 `edit`가 되었습니다. 내부가 일정을 만들 때 빈 문서를 함께 만들던 것(운영 23건)과 최초 게시가 모든 일정에 빈 문서를 넣던 것(2,307건)도 같은 가정입니다. 결정에 따라 **일정 본문 문서는 본문을 처음 저장할 때 생기며** 두 사이트가 같은 규칙을 따릅니다(외부는 기존 동작 그대로, [동기화 규약](SYNC_PROTOCOL.md#결정적-병합과-충돌)). ① 내부 캡처는 일정 문서가 P나 C에 있을 때만 있다고 보고 그 세대·버전으로 `edit`하며, 없으면 그 저장이 본문을 저장했을 때(`version_id`가 바뀜)만 `create`를 보냅니다. 일정 생성·복사·이름 변경·이동·삭제·복원은 문서 명령을 만들지 않습니다. 첫 공유 head 전에는 genesis와 같은 기준(`version_id` 유무)으로 판단합니다. ② 일정 문서의 제목·순서는 바꾸지 않습니다. 내부는 일정 제목을 문서 제목으로 읽어 이름을 바꿀 때마다 문서 제목 변경을 보냈는데, 외부는 문서 제목을 바꾸지 않으므로(외부가 만든 문서는 기본 제목) 외부에서 이름을 바꾼 뒤 내부에서 다시 바꾸면 `Concurrent field change` 충돌이 되었습니다. 내부의 공유본·로컬 비교(`localPayloadEqual`, 투영과 반영)도 일정 문서는 본문만 비교하여, 공유본의 문서 제목이 달라도 본문을 다시 쓰거나 revision을 올리지 않습니다. ③ 최초 게시·재연결·복구(`scripts/sync-recover.mjs`)·논리 이동(`sqlitePresentation`)의 `allEntities`는 본문을 저장한 일정의 문서와 공유본(최초 게시는 그 전에 캡처한 명령)에 있는 문서만 담습니다. 이전 genesis의 문서(빈 본문 56건 포함)와 내부가 만든 빈 문서는 C에 있으므로 계속 `edit`이고, 외부에서 만든 일정 7건은 첫 내부 본문 저장이 `create`가 됩니다. reducer와 기록된 명령의 해석은 바꾸지 않아 Git 이력 재생 결과는 같고, 기존 충돌 37건도 그대로 남아 충돌 보관함에서 해결합니다. 문서 표시(`hasDocument`)는 두 사이트 모두 본문 내용 기준입니다. 남은 경계: 연결 직후 최초 게시를 마치기 전(첫 공유 head 전)에 배포하면, 이전 코드로 고정해 둔 genesis 묶음의 빈 문서는 첫 본문 저장이 `create`로 나가 충돌할 수 있습니다. `tests/sync-calendar-documents.test.mjs`는 SQLite 앱과 PostgreSQL 외부 API를 같은 bare Git으로 연결해 양방향 생성·첫 저장·상대 사이트 편집, genesis 문서(본문 있음·빈 본문·없음), 연속 자동 저장의 `dependsOn`, 이전 코드에서 충돌한 내부 본문, 내부가 일정과 함께 만든 빈 문서, 삭제·복원·복사, 양쪽 이름 변경, 내용 기준 문서 표시를 확인하고 모든 receipt가 적용·양쪽 상태 해시가 같은지 검사합니다. 재연결과 복구 점검이 빈 문서를 만들거나 genesis 문서를 지우지 않는 것도 같은 파일에서 확인합니다. 검증: Node.js 22.23.1·임시 PostgreSQL 17.11의 전체 테스트 621건 통과(실패·skip 0), `npm run build`·`npm run build:edge` 통과. 새 테스트는 이 변경 전 코드에서 일정 생성 때의 빈 문서 `create`와 genesis의 빈 문서로 실패합니다. 화면 코드는 바꾸지 않아 브라우저 검사는 실행하지 않았습니다.

2026-11-03 Supabase CLI 3.0 배포 확인: release 자동 배포(`팀 사이트 release 배포`)가 `supabase functions deploy`에서 "Confirmation required … Re-run with --yes"로 멈췄습니다. 워크플로가 `supabase/setup-cli@v1`의 `version: latest`로 설치하는 CLI가 3.0.0이 되면서 원격 변경(함수 배포·시크릿 설정)은 `--yes` 또는 셸의 `SUPABASE_YES`로만 확인하도록 바뀌었기 때문입니다. CLI가 아무것도 바꾸지 않고 종료해 gateway도 배포되지 않았으므로 외부 사이트는 이전 release 그대로였습니다. `scripts/team-site-deploy.mjs`의 `supabase functions deploy`와 `supabase secrets set`에 `--yes`를 붙였습니다(`secrets list`는 원격 변경이 아님). CLI 3.0.0의 도움말에서 두 명령의 `--yes`를 확인했고 `tests/team-site-deploy.test.mjs` 7건이 통과합니다.

2026-11-03 이미지가 있는 문서의 연속 저장으로 멈춘 외부 동기화: 운영 외부 사이트가 08:29부터 Git 게시·수신을 하지 못해 공유 대기가 49건까지 쌓였고, **지금 동기화**는 "다른 동기화 실행이 아직 끝나지 않아…"만 표시했습니다. Supabase 함수 로그에서 Cron 실행이 약 7분 30초마다(리스 7분 + 다음 Cron) `CPU Time exceeded`로 끝났고, 같은 연간 메모의 저장 요청(`PUT …/years/2026/memos/…`)도 함께 546으로 실패했습니다. 대기 49건 중 33건은 한 사람이 이미지가 든 연간 메모(본문 약 9,400자)를 자동 저장한 명령, 16건은 일정 문서 명령이었습니다. `SYNC_PHASE_LOG=1`로 본 실행은 수신한 커밋 하나를 적용한 뒤 다음 커밋의 `stateSum` 다음 단계에서 CPU 한도를 넘었습니다. 수신은 커밋마다 미전송 명령 전체를 slice 적용·이미지 목록·materialize·commit에서 다시 재생하고, 재생마다 문서 본문의 이미지 참조를 검증하려고 Markdown을 파싱합니다(`server/sync/protocol.mjs`의 `validateEntityPayload`). 요청 처리는 요청 단위 파싱 범위(`worker/control.mjs`)가 있지만 동기화 실행(Cron, 저장 뒤 `waitUntil` 게시, 새로 고침)은 범위 밖이라 요청 사이에 남기는 최근 추출 8개만 썼고, 본문이 수십 개면 매번 모두 다시 파싱했습니다. `SyncService.run`이 실행 전체를 무제한 `withDocumentImageReferences` 범위로 감싸 한 실행에서 같은 본문을 한 번만 파싱하고 실행이 끝나면 버립니다. 운영 명령 하나(38KB)로 만든 대기 49건의 로컬 재생 4회는 715ms에서 첫 실행 199ms, 이후 47ms가 되었습니다. `tests/document-image-cache.test.mjs`의 새 검사는 12번 자동 저장(본문 13개)을 4번 재생할 때 범위 밖에서는 52번, 실행 안에서는 13번 파싱하고 실행 뒤에는 남기지 않는지 확인합니다. 저장 형식·DB 변경은 없습니다.

2026-11-03 외부 실행당 커밋 상한: 외부 동기화 검토에서 한 실행이 커밋 4개(`maxCommits`)를 넘겨 받는 경로를 확인했습니다. 원격이 4커밋 넘게 앞선 채 미전송 명령이 있으면 첫 수신 4개 뒤 아직 뒤처진 부모로 게시를 시도해 실패하고(`publish`가 `false`), 그때마다 4개를 더 받아 한 실행이 최대 20개를 적용했습니다. 장애 직후처럼 원격 backlog와 P가 함께 있을 때 회복해야 할 실행이 가장 무거워지는 구조이고, [설치 안내의 처리 상한](CLOUD_SETUP.md#14-실행-한도와-검증-범위) "최대 4개 커밋"과도 달랐습니다. `SyncService`에 실행 전체의 커밋 예산 `maxRunCommits`(기본 무제한)를 두고, 외부 `serviceFor`가 `maxCommits`와 같은 값으로 설정합니다. 예산을 다 쓰고도 관찰한 head에 못 미치면 오래된 부모로 후보를 만들지 않고 끝내며, 다음 실행(저장 뒤 게시·최신화·Cron)이 이어 받은 뒤 head에서 게시합니다. 내부(Node)는 기본값 그대로라 동작이 바뀌지 않습니다. 저장 형식·프로토콜·C/P/receipt·hash는 바뀌지 않고 실행당 처리량만 바뀝니다. `tests/sync-checkpoint.test.mjs`의 새 검사는 원격 20커밋 + 미전송 1건에서 기본값은 한 실행에 20개 적용·실패 게시 4회(이전 동작), 예산 4는 실행마다 4개만 적용하고 실패 게시 없이 다섯 번째 실행에서 한 번 게시해 같은 상태 해시가 되는지 확인합니다. 수정 전 코드에서는 이 검사가 "4개 기대, 실제 20개"로 실패합니다.

2026-11-03 외부 문서 자동 저장을 미전송 명령 하나로 합침: 앞의 이미지 문서 수정(PR #40)은 한 실행 안의 중복 파싱만 없앴고, 서로 다른 본문 수만큼의 비용은 남았습니다. 외부 저장(`DataSession.capture`)은 매번 P 전체를 다시 적용하고 요청마다 새 파싱 범위를 쓰므로, 자동 저장이 쌓이면 팀의 모든 저장과 동기화 실행이 쌓인 본문을 모두 다시 파싱합니다. 검토 측정(로컬 Node, 합성 데이터)에서 이미지가 든 28KiB 본문 50건은 첫 재생 363ms, 64KiB 50건은 1.0초였습니다. 같은 문서를 상대 사이트에서 1,000자 고친 뒤면 연쇄된 자동 저장 33건의 재생이 Markdown 병합만으로 1.3초가 걸렸습니다. 사본 수정에 쓰던 마지막 미전송 행 교체(`DataSession.replaceableOperation`)를 문서 하나만 수정하는 저장에도 적용해, 같은 문서의 연속 자동 저장이 그 문서 첫 수정 전 본문에서 최신 본문까지의 명령 하나로 남습니다. 조건(lease 없음·같은 writer epoch·`pending` v1·마지막 행이 같은 문서만 수정)과 되돌린 저장이 명령을 남기지 않는 규칙은 사본과 같습니다. CPU 한도로 멈춘 실행이 남긴 만료된 lease도 lease로 보는 기존 조건을 유지했습니다. 그 실행이 이미 Git에 올렸을 수 있는 행을 바꾸지 않기 위해서입니다. 게시 전 P만 바뀌므로 상대 사이트·receipt·hash·저장 형식에는 영향이 없고, 그 문서의 중간 본문은 Git 이벤트에 따로 남지 않습니다(`site_audit`은 요청마다 남음). 실제 PostgreSQL 17에서 이미지가 든 29KiB 연간 메모를 30번 자동 저장하면 수정 전에는 P 31건·1.7MB에 저장 1회 CPU가 53ms에서 160~232ms로 늘었고, 수정 후에는 P 2건·30KiB에 9~23ms였습니다(로컬 Node 측정, Supabase/Deno 측정 아님). `tests/report-storage-contract.test.mjs`의 새 검사는 업무 문서 연속 저장이 명령 하나로 합쳐져 저장된 본문과 같은지, 다른 문서(연간 메모) 저장이 사이에 끼면 따로 남는지, 유효한 lease와 만료된 lease 모두 따로 쌓이는지, 되돌린 저장은 명령을 남기지 않는지 확인합니다. 수정 전 코드에서는 이 검사가 실패합니다.

2026-11-03 외부의 GitHub 요청 줄이기: 같은 날 release 확인 중 데이터 저장소 토큰 주인(hwantage) 계정의 GitHub REST 한도 5,000건이 다 써져, 한도가 풀린 05:04Z까지 운영 외부 게시·수신이 멈췄습니다(미전송은 보존). 그 한 시간의 외부 게시 커밋은 95건이었습니다. 한도가 풀린 뒤 41분 동안의 사용량은 1,161건(분당 약 28건), 커밋은 12건이었습니다. 실행마다 전송기를 새로 만들어, 매분 Cron이 바뀐 것이 없어도 브랜치 ref·작은 커밋·메타데이터 파일을 다시 읽었습니다(상태 브랜치 쓰기 8건, 상대 상태 5건, 연결 키 확인 약 12건, 구성원·head 2건). 화면 `/bootstrap`마다 하는 연결 키 확인도 약 12건이었습니다. ① `GitHubApiTransport`는 fetch 함수(실행 인스턴스)마다 브랜치 ref의 마지막 응답과 ETag를 기억하고, 다음 전송기가 `If-None-Match`로 다시 확인합니다. GitHub는 304를 한도에 세지 않으며, 304이면 기억한 응답을 돌려주고 그 밖의 응답은 기존 처리를 탑니다. 파일 16개 이하의 커밋과 루트의 `.json` 메타데이터 blob(64KiB 이하)은 SHA로 재사용합니다. 이벤트·스냅샷·이미지 blob과 업무 커밋 트리는 공유하지 않고, 재사용한 blob은 호출자마다 복사본으로 돌려주며 전송기의 바이트 상한도 그대로 검사합니다. ② 연결 키 영수증(`publishSetupReceipt`)은 이미 게시한 영수증이 현재 스냅샷(`source_head`)의 것이고 그 키들의 사용 시각과 수신 시각이 같으면, 업무 head·manifest(저장소 전체 트리)·`keys.json`을 읽지 않고 끝냅니다. 같지 않거나 읽기가 실패하면 기존 경로로 다시 만들어 게시합니다. 기존 경로도 같은 값이면 쓰지 않았으므로 게시 결과는 같습니다. 상태 브랜치 쓰기 주기는 바꾸지 않았습니다. 상대 사이트와 화면이 180초 기준으로 상태를 판단해서, Cron 한 번만 건너뛰어도 "현재 확인 불가"가 날 수 있기 때문입니다. 실제 PostgreSQL·Git 흐름(`tests/team-site.test.mjs`)에서 바뀐 것 없는 연결 키 확인 1회의 요청은 12건에서 5건이 되었고, ETag와 SHA 재사용이 듣는 같은 인스턴스에서는 한도에 세는 요청이 0건이 됩니다. 304가 한도에 세지 않는 것은 실제 GitHub에서 확인했습니다(200 한 번 +1, 같은 ETag의 304 두 번 +0). DB·저장 형식·Git 쪽 파일 형식 변경은 없습니다. `tests/github-request-reuse.test.mjs`가 ETag 재검증(이동·삭제·다른 토큰·다른 fetch)과 SHA 재사용 제외 조건을 검사하고, `tests/team-site.test.mjs`는 바뀐 것 없는 확인이 업무 head를 읽지도 쓰지도 않는지 확인합니다. 수정 전 코드에서는 이 검사가 실패합니다.

2026-11-04 상대가 만들고 지운 업무의 사내 수신: 운영 사내 서버가 2026-11-03 04:36Z 이후 `FOREIGN KEY constraint failed`로 수신을 멈췄고, 외부 화면에는 "내부망 반영 대기"가 남았습니다. 사내 적용 head는 `9373fa8a`, 그 뒤의 외부 커밋은 85건이었습니다. 첫 미적용 커밋(`4e8abb7b`)에서 외부 사용자가 업무를 만들고(셀 56개) 사내가 받기 전에 지웠습니다. SQLite 투영(`background-worker.mjs`의 `projectionPatch`)은 삭제된 레코드의 로컬 행이 없으면 건너뛰므로 업무 행이 생기지 않았습니다. 그런데 살아 있는 셀은 그대로 `cells`에 넣어 `cells.task_id → tasks(id)` 외래 키에 걸렸습니다. 업무 문서(`task_documents`)도 같은 제약을 받습니다. 업무는 삭제해도 휴지통 행을 남기므로, 로컬 행이 없는 삭제 업무도 삭제 표시한 행으로 반영해 셀·문서의 부모가 되게 했습니다. 이미 로컬에서 삭제된 업무와 그 밖의 삭제 레코드는 이전처럼 건너뜁니다. 운영 `sync-v1`을 복제해 새 SQLite가 `9373fa8a`까지 가져오게 한 뒤 나머지 85건을 받게 했습니다. 수정 전 코드는 운영과 같은 오류로 `9373fa8a`에 멈췄고, 수정 후에는 최신 `8b683af1`까지 받았습니다. 그 업무는 휴지통 행과 셀 56개로 들어왔고 `PRAGMA foreign_key_check` 위반은 0건이었습니다. 수정 전 코드는 같은 저장소를 처음부터 가져오는 새 사이트에서도 같은 오류로 멈췄습니다. 받은 업무의 `deleted_at`은 상대의 삭제 시각이 아니라 받은 시각입니다. 이는 로컬에 있던 업무를 상대가 지운 경우와 같은 기존 동작입니다. DB·저장 형식·Git 쪽 파일 형식 변경은 없습니다. `tests/sync-integration.test.mjs`의 새 검사는 상대가 문서를 쓴 업무를 지운 뒤 게시하면 받는 쪽에 휴지통 행·셀·문서가 남고 양쪽 상태 hash가 같은지 확인합니다. 수정 전 코드에서는 이 검사가 같은 오류로 실패합니다. `TEST_PG_BIN=/opt/homebrew/Cellar/postgresql@17/17.11_1/bin`으로 임시 PostgreSQL을 사용한 Node 전체 테스트 637건 통과·실패 0·skip 0, 프런트엔드·Edge 빌드, 변경 파일 Prettier, `git diff --check` 통과입니다. 프런트엔드 변경은 없어 브라우저 검사는 생략했습니다. 사내 서버(Node)만 바뀌므로 외부 서버는 다시 배포하지 않아도 됩니다.

2026-11-04 충돌 보관함의 변경 비교(#57): 위 장애가 복구된 뒤 생긴 충돌을 화면만 보고는 어느 버튼을 누를지 판단할 수 없었습니다. 세 칸이 원본 JSON이었고 모양도 서로 달랐습니다. 기준·제출은 변경마다의 payload 배열이고, 현재 공유는 `["entity",[key]]` 키에 `generation`·`version`이 붙은 레코드 묶음이라 같은 항목을 짝지을 수 없었습니다. 문서 본문은 한 줄 문자열이었습니다. 실제 운영 충돌(`92e3395b`)은 공통 서식 규칙 하나와 셀 390개를 묶은 명령이었고, 그중 상대도 바꾼 것은 셀 2칸(배경색)뿐이었습니다. `shared/conflict-diff.js`는 응답의 `target` 이름과 현재 레코드의 entity·key로 변경마다 세 값을 짝짓습니다. 레코드 묶음의 키 순서와 key 값 형식(연도 숫자/문자열)에는 기대지 않습니다. payload는 키를 정렬한 들여쓰기 줄로 펼치고, 여러 줄 문자열은 줄마다 나눕니다. `diff`의 `diffArrays`로 줄을 비교하고, 바로 이어지는 삭제·추가 줄은 `diffChars`로 바뀐 글자를 표시합니다. 같은 줄이 길게 이어지면 앞뒤 3줄만 남기고 접습니다. 화면 용어는 사용자 검토를 두 번 거쳐 원래 내용(base)·먼저 수정(current를 만든 수정)·나중에 수정(desired)으로 정했습니다. 비교 대상은 덮어쓰면 바뀌는 부분(current→desired, 기본)·먼저 수정(base→current)·나중에 수정(base→desired)입니다. 해결 버튼은 먼저 수정으로 유지·나중에 수정으로 덮어쓰기·직접 고치기/고친 내용 적용입니다. API `choice` 값은 그대로입니다. 사용자 검토에서 두 수정이 사내·외부 중 어디서 왔는지 알고 싶다는 요청이 있었습니다. 그래서 두 서버의 충돌 목록에 `origin`(`shared/conflict-origin.js`)을 더했습니다. 각 사이트는 자기가 게시한 명령을 `sync_outbox`에 남깁니다. 보관된 명령(나중에 수정) ID와, 지금 값의 `version`(`<opId>:<순번>`)에서 뽑은 명령 ID가 거기 있으면 자기 사이트로 봅니다. 보관된 명령은 writer epoch도 함께 봅니다. Node는 사내, Edge는 외부로 고정입니다. 작성자 이름은 `person` 엔티티에서 읽습니다. 외부 서버는 PostgreSQL이 `payload`에서 두 필드만 뽑아 Edge가 명령을 파싱하지 않습니다. 화면은 두 수정의 사이트(아는 경우 작성자·시각)를 팀원 아바타와 함께 맨 위에 적고, 비교 버튼 이름에도 사이트를 붙입니다. 작성자 아바타는 `origin`의 `actorId`로 설정 화면의 팀원 목록에서 찾고, 없으면 이름(또는 사이트) 첫 글자로 표시합니다. 충돌 보관함은 `src/SyncConflictBox.tsx` 팝업 하나로 통일했습니다. 위쪽 경고 오른쪽 버튼(`TeamSyncIndicator`, 팀장·관리자)과 설정 동기화 상태의 "충돌 보관 N건" 옆 버튼에서 열고, 설정 아래쪽 목록은 없앴습니다. 설정은 상태 폴링 때 충돌 목록을 더 읽지 않습니다. 팝업은 `document.body`에 포털로 그립니다. 위쪽 바 안에서 열면 `.topbar .button`의 작은 버튼 스타일이 적용됐기 때문입니다. 사용자 검토에서 해결 뒤에도 버튼을 계속 누를 수 있다는 지적이 있었습니다. 실제로는 해결 명령이 게시되기 전까지 충돌이 미해결로 남아, 다시 누르면 해결 명령이 겹쳐 쌓였습니다. 이제 두 서버 목록이 게시 전 해결(`pendingResolution`, 선택 포함)을 알려 주고, 화면은 "해결 저장됨"과 고른 방법만 보여 줍니다. 두 서버는 그사이의 두 번째 해결을 409로 거절합니다. 직접 고치기 중에는 편집 취소·고친 내용 적용만 보입니다. 체크박스 일괄 해결은 고른 충돌마다 같은 해결 API를 순서대로 부릅니다. 서버 변경은 없고 위의 두 번째 해결 거절도 그대로 적용됩니다. 실패한 충돌은 카드에 이유를 남기고 선택된 채 둡니다. 체크박스는 `summary` 안의 `input`이라, 누르면 체크만 바뀌고 펼침은 바뀌지 않습니다. 펼친 화면의 작성자 표시는 아바타·이름·(사이트)·시각 순서입니다(`personLabel`). 설정의 충돌 보관함 버튼은 위쪽 경고 옆 버튼과 같은 `tag team-sync-conflict-open`을 씁니다. 일괄 버튼 이름은 사용자 요청으로 카드 버튼과 같게(먼저 수정으로 유지·나중에 수정으로 덮어쓰기) 했습니다. 막대는 `role="group"`·`aria-label="선택한 충돌 일괄 해결"`로 구분합니다(PR #60). 제목은 `(외부) 김정환 → (사내) 김바다`처럼 먼저·나중 수정자를 적습니다. 사내 서버는 외부 명령의 작성자를 로컬 Git 복제본에서 `git grep`으로 찾습니다(`readOperationAuthors`, 캐시). 충돌 목록은 아코디언으로 바꿨습니다. 각 줄의 제목은 GUID 대신 바뀐 항목 종류와 개수(`conflictKinds`), 나중에 수정한 사람(사이트), 시각입니다. 마우스를 올리면 배경이 바뀌고, 항목 사이와 해결 버튼 위에 간격을 두었습니다. 이 응답 필드는 외부 서버에도 추가되므로 release 때 외부 배포가 함께 필요합니다. 응답에 `origin`이 없는 이전 서버에서는 사이트 표시만 빠집니다. `src/SyncConflictDiff.tsx`는 먼저 반영된 수정과 겹친 항목(base와 current가 다른 항목)을 먼저 보여 줍니다. 나머지는 "겹치지 않은 항목 N개"로 접고 펼칠 때만 그립니다. 이 항목들은 해결 방식에 따라 명령 전체와 함께 반영되거나 버려집니다(`background-worker.mjs`의 resolve). 충돌 사유와 주요 필드 이름(`서식(style)` 등)은 한국어로 표시하고, 목록 제목은 변경 이름 둘과 "외 N개"로 줄였습니다. 원본 JSON은 **원본 JSON 보기** 아래로 접어 남겼습니다. 사내·외부 충돌 응답 형태가 같아 서버·API·저장 형식은 바꾸지 않았습니다. `tests/conflict-diff.test.mjs`는 키 순서와 무관한 짝짓기, 문서 줄 비교와 접기, 생성·삭제·없음 상태, 운영과 같은 모양의 큰 명령에서 겹친 2칸만 앞에 오는지 확인합니다. `tests/sync-integration.test.mjs`는 실제 Node 충돌 응답을 같은 함수로 비교하고 출처를 확인합니다. `tests/conflict-origin.test.mjs`는 자기/상대/처음 게시본 판별과 writer epoch 보조 판단을 확인합니다. `tests/worker-sync-integration.test.mjs`는 실제 PostgreSQL 외부 서버와 사내 서버가 같은 충돌을 각자 입장에서 같은 사이트로 설명하는지, 작성자는 쓴 쪽만 아는지 확인합니다. 두 통합 검사는 게시 전 해결이 목록에 `pendingResolution`으로 나오는지, 두 번째 해결이 409로 거절되는지도 확인합니다. `TEST_PG_BIN=/opt/homebrew/Cellar/postgresql@17/17.11_1/bin`으로 임시 PostgreSQL을 사용한 Node 전체 테스트 648건 통과·실패 0·skip 0, `tests/browser/data-sync.spec.ts`·`team-sync-indicator.spec.ts` 세 브라우저 72건 통과, 프런트엔드·Edge 빌드, 변경 파일 Prettier, `git diff --check` 통과입니다. `tests/browser/data-sync.spec.ts`는 세 브라우저에서 위쪽 경고와 설정 상태의 팝업 열기, 먼저·나중 수정자 제목·마우스 올림 색, 편집 취소, 해결 저장 상태와 버튼 숨김, 체크박스 일괄 해결(확인 창 취소·부분 실패 안내·저장된 충돌 선택 불가), 두 수정의 출처와 아바타, 줄·글자 표시, 접힌 줄 펼치기, 비교 대상 전환, 큰 명령의 나머지 항목 접기, 원본 JSON, 기존 해결 요청 형식을 확인합니다.

2026-11-04 외부 일정 팀원 목록을 사내 팀 구성원 기준으로: 운영 외부 캘린더의 팀원 목록에 사용자 계정의 활성 팀원 5명 외에 서연·민준(첫 팀 생성 때 넣은 예시 사용자), 팀에서 빠진 엄선호·유보애, 사용자 계정에 없는 장그래가 함께 나타났습니다. 사내 `GET /api/calendar/teams/:teamId`는 활성 팀원과 외부에서 넘어온 사람(`sync_person_refs`)만 반환하지만, 외부는 활성 팀원에 동기화로 받은 사람 기록(`person`)을 모두 더했습니다. 사내는 팀 소속 전원과 업무가 참조하는 사람을 사람 기록으로 보내고 사람 기록의 삭제는 공유하지 않으므로, 한 번 보낸 사람은 팀을 떠나거나 비활성이 되어도 외부 목록에 남았습니다. 팀 사이트(`PG_SITE`+`SITE_TEAM_ID`)는 `sync-directory`로 사내 팀 구성원과 활성 여부를 받으므로 이 경우 사람 기록을 더하지 않고 활성 구성원만 반환합니다(`worker/storage/postgres-calendar.mjs`). 팀 사이트가 아닌 외부에서는 사람 기록이 상대 사이트 구성원의 유일한 정보라 기존대로 둡니다. 사람 기록·동기화 형식·기존 데이터는 바꾸지 않으므로 지난 업무·일정의 이름 표시와 일정 조회 권한 검사는 그대로이며, 운영 DB의 행을 지우지 않습니다. 검증: `tests/team-site.test.mjs`에서 사내에서 빠진 팀원의 사람 기록이 외부에 남아 있어도 일정 팀원 목록에는 팀장만 나오는 것(수정 전 코드에서는 빠진 팀원이 함께 나와 실패), 팀 사이트가 아닌 외부의 기존 목록은 `tests/calendar-storage-contract.test.mjs`로 확인합니다. `TEST_PG_BIN=/opt/homebrew/Cellar/postgresql@17/17.11_1/bin npm test` 648건 통과·실패 0·skip 0, `npm run build`, `npm run build:edge`, 변경 파일 Prettier, `git diff --check` 통과입니다. 브라우저 검사는 사내 Node 서버로만 실행되어 이번 외부 API 변경을 거치지 않으므로 생략했습니다.

2026-11-04 리치 문서 편집 개선: 사용자 요청 여섯 가지 중 문서 편집 다섯 가지입니다. 캘린더 주간 할 일 순서 이동은 아래 별도 항목에 있습니다. ① **여러 블록 이동**: `DocumentBlockHandle.tsx`의 끌기·복제·삭제·한 칸 이동을 한 블록에서 같은 부모의 연속 형제 블록 범위(`Range`)로 일반화했습니다. 범위는 여백 끌기·Shift+클릭으로 고른 블록, 여러 블록에 걸친 텍스트 선택(양 끝 블록에서 바깥 블록으로 올라가 같은 부모가 되는 수준, `rangeBetween`), 커서의 블록 순으로 정합니다(`selectedRange`). Shift+아래 방향키처럼 다음 줄 맨 앞에서 끝나는 선택은 그 줄을 넣지 않고, 블록 사이의 gap cursor는 어느 블록도 아닙니다. 여러 블록이 선택되어 있고 손잡이의 블록이 그 안에 있으면 끌기·메뉴·Alt+Shift 이동이 범위 전체에 적용됩니다(`rangeFor`). 커서만 있는 블록은 범위로 보지 않으므로, 커서가 토글 제목에 있어도 안쪽 블록의 손잡이는 그 블록만 다룹니다. 목록의 모든 항목이면 목록째 옮깁니다. 놓을 위치는 기존처럼 범위 전체를 넣은 `dropPoint`로 고르고, 목록 밖에 놓은 항목들은 원래 종류의 목록 하나로 감쌉니다. 고른 블록은 `blockSelect` 플러그인 상태(범위와 그때의 선택)로 두고 편집기에는 범위를 덮는 `TextSelection`을 함께 두어 복사·입력·붙여넣기가 기존 경로를 탑니다. 범위의 블록은 decoration(`document-block-selected`)으로 표시하고 그동안 글자 선택색은 숨깁니다. 다른 선택 변경으로 끝나되, 빈 마지막 칸으로 끝나는 표처럼 다른 플러그인이 덧붙인 트랜잭션이 선택만 고친 경우는 유지합니다. 이동·복제 뒤에는 옮긴 블록을 따라가고(옆 목록과 합쳐지면 그 항목들), 선택하지 않은 블록을 옮길 때는 일반 변경처럼 위치만 바뀝니다. 복제한 목록도 옆의 같은 종류 목록과 합칩니다. 체크리스트 항목 node view는 `className` 대신 `classList`를 바꿔 선택 표시를 지우지 않습니다. Backspace·Delete는 양 끝 구분선까지 범위째 지우고, Esc는 커서만 남깁니다. 여백 끌기는 편집기에서 가장 가까운 스크롤 영역의 `pointerdown`에서 시작하며, 셸(`.rich-document`) 높이 안의 본문 밖 지점(버튼·입력·링크·툴바·메뉴·다른 dialog·스크롤 막대 제외)에서 4px 넘게 움직일 때만 동작합니다. 공통 `trackPointerDrag`와 자동 스크롤을 쓰고, 끄는 동안 `selectstart`를 막아 화면 글자가 선택되지 않게 합니다. 클릭만 하면 블록 선택을 풉니다. ② **Markdown 복사**: `clipboardTextSerializer`가 복사 범위를 문서로 만들어 Milkdown serializer로 씁니다(`clipboardMarkdown`). 한 텍스트 블록 안의 선택은 문단으로 쓰고, 서식 없는 글자뿐이면 `\[`·`\*` 같은 Markdown 이스케이프 없이 글자 그대로, 코드 블록 안은 코드 글자만 씁니다. `text/html`은 그대로라 그래보드끼리는 기존 HTML 붙여넣기를 쓰고, HTML이 없거나 거절되면 기존 `checkMarkdown` 붙여넣기로 서식이 살아납니다. ③ **전체 페이지 스크롤**: 꼬리 메모 전체 페이지는 가운데 1120px 본문(`.memo-document-body`)이 스크롤 영역이라 막대가 본문 오른쪽에 붙고 옆 빈 공간에서 휠이 동작하지 않았습니다. 스크롤 영역을 창 전체 폭으로 넓히고 자식만 가운데 열로 제한했습니다. 위쪽 16px은 스크롤 영역 패딩이 고정 툴바를 내리지 않도록 모드 전환 줄의 여백으로 옮겼습니다. 업무·일정 상세는 이미 `.modal-body`가 전체 폭이라 그대로입니다. ④ **전체 너비 보기**: `DocumentFullWidthButton.tsx`의 토글을 업무 상세(`RowPanel`)·일정 상세(`CalendarEntryPanel`)·메모(`DocumentPage`)의 전체 페이지 머리글 닫기 버튼 왼쪽에 둡니다. 값은 `localStorage`의 `weekly-plan:document-full-width`(`1`/`0`)에 두고, `useSyncExternalStore`가 그 값을 직접 읽어 열린 창과(`storage` 이벤트로) 다른 탭에 함께 적용합니다. 저장소가 막힌 브라우저에서는 그 페이지에서만 바뀝니다. 켜면 `.document-full-width`가 본문 폭 제한을 창 폭으로 바꿉니다. 처음에는 꼬리 메모만 좌우 24px 여백을 남겨 툴바가 창 끝까지 닿지 않았으므로(사용자 확인), 메모도 업무·일정 상세와 같이 툴바를 창 끝까지 펴고 원문/리치 전환 버튼만 탭 줄과 같은 12px 안쪽에 둡니다. 360px 이하에서 머리글이 두 줄이 되어도 닫기 버튼 옆에 남습니다. ⑤ **링크**: 링크 입력 줄의 레이블이 팝업 공통 폼 규칙(`.modal-body form > label`의 세로 배치)에 덮여 두 줄로 보였습니다. 더 구체적인 선택자로 가로 배치를 되돌리고 **링크 주소**와 **표시 이름** 두 칸으로 나눴습니다. 커서가 링크 안·가장자리에 있거나 선택이 한 링크 안에 있으면(`linkAround`) 그 링크를 고치고, 아니면 선택을 링크로 만듭니다. 표시 이름은 대상이 한 줄 안의 일반 글자일 때만 바꿀 수 있고, 바뀌면 앞 글자의 서식에 링크를 더한 글자로 바꿉니다. 적용할 때 대상을 다시 구해, 폼을 연 뒤 다른 글자를 선택했으면 그 글자는 바꾸지 않고 링크만 겁니다. 두 링크 사이의 커서는 앞 링크에 속합니다. 커서가 링크에 있으면 셸 안 링크 아래에 주소와 열기·주소 복사·수정·제거 버튼(`.document-link-tip`)을 띄우고, 폼을 열고 닫을 때와 창 크기가 바뀔 때 위치를 다시 잽니다. 버튼만 클릭을 받아 팝오버가 덮은 아래 줄·표 칸도 그대로 클릭할 수 있습니다. 주소 복사는 `copyDocumentLink`의 HTTP 대체 경로를 `copyToClipboard`로 나눠 함께 쓰며, 대체 경로의 `copy` 이벤트가 편집기 선택으로 덮이지 않도록 전파를 막습니다. 웹 링크는 편집 중에도 일반 클릭(끌어 선택한 경우 제외)으로 새 탭에서 엽니다. 이전에는 편집 중 ⌘/Ctrl+클릭만 열렸습니다. 폼의 Esc는 상세 창 대신 폼만 닫습니다. DB 스키마·저장 형식·API는 바꾸지 않았습니다. 검증: Node.js 22.23.1·임시 PostgreSQL 17.11(`TEST_PG_BIN`)의 `npm test` 648건이 실패·skip 없이 통과했고(서버 코드 변경 없음), `npm run build`·`npm run build:edge`·Prettier·`git diff --check`가 통과했습니다. 브라우저 검사는 새로 더한 `document-block-handle.spec.ts`의 여러 블록 이동·메뉴·방향키·여백 선택·Shift+클릭·삭제·Esc와 토글 제목 커서의 안쪽 블록, `task-documents.spec.ts`의 Markdown 복사(전체·한 줄 일부·서식 없는 글자·코드 블록, HTML 없이 붙여 넣기)와 전체 너비 보기·메모 전체 페이지 스크롤, `document-links.spec.ts`의 링크 입력 줄·팝오버·클릭 열기를 포함합니다. `task-documents`·`document-links`·`document-editor-blocks`·`document-block-handle`·`document-sync`·`annual-memos`·`calendar-improvements`·`sheet-format-memo`·`report-editing`·`workspace-improvements`·`calendar-tags`·`document-browser`를 세 브라우저로 함께 실행해 495건 통과·8건 skip·13건 실패였습니다. 실패 중 `sheet-format-memo`의 원본·사본 발표 검사 6건은 기준 커밋 `c1ad415`에서도 같은 단계(`toHaveCSS`)에서 실패하고, 나머지 7건(`calendar-tags` 1, `sheet-format-memo` 사본 서식 2, WebKit `report-editing` 3·`task-documents` 사본 문서 수 1)은 따로 다시 실행하면 모두 통과합니다. `workspace.spec.ts`의 업무 상세 머리글 검사는 기준 커밋에서도 확대 버튼 간격 비교(38 < 16)에서 먼저 실패하므로, 그 뒤의 작은 화면 전체 페이지 머리글은 320·390·800px에서 직접 재어 첫 줄 [제목 … 전체 너비·닫기], 둘째 줄 업무 버튼으로 기존 배치 규칙을 지키는 것을 확인했습니다.

2026-11-04 캘린더 주간 할 일 순서 이동: 주간 할 일은 추가한 시각 순으로만 보였고, 외부 사이트는 그마저 아니라 `site_entities` 키(업무 UUID) 순이어서 같은 주가 두 사이트에서 다르게 보였습니다. 사내 테이블에는 순서 칸이 없고 외부는 동기화 payload `{title}`만 저장하므로, 사용자 승인에 따라 스키마는 그대로 두고 사내의 `imported_at`을 순서 값으로 쓰며 동기화 `weekly` payload에 선택 필드 `importedAt`(UTC ISO 밀리초)을 더했습니다(`server/sync/protocol.mjs`). 사내는 `readEntity`가 `imported_at`을 내보내고 받을 때 그 값을 저장하며 값이 없으면 기존 시각을 유지합니다(`server/sync/entities.mjs`). 외부는 payload의 `importedAt`(없으면 저장 revision 시각) 다음 업무 ID 순으로 정렬하고, 추가·가져오기·되살리기에서 같은 값을 씁니다(`worker/storage/postgres-calendar.mjs`). `POST /calendar/weekly/reorder`는 두 저장소가 같은 규칙(`shared/calendar.js`의 `weeklyOrderStamps`: 그 주의 기존 시각들을 새 순서대로 다시 나눠 주고 같은 시각은 1ms씩 벌림)으로 바뀐 항목만 저장하며, 요청 목록이 그 주의 현재 항목과 다르면 409로 거절합니다. 화면은 주간 할 일 카드 자체를 손잡이로 쓰는 `WeeklyTaskList`가 공통 `useListReorder`로 끌기·Alt+위/아래를 처리하고, 바로 그 순서로 보여 준 뒤 저장 실패 시 이전 순서로 되돌립니다. 끌기를 마친 손 놓기는 그 항목의 클릭이 아니므로 `useListReorder`의 클릭 억제를 가로 탭뿐 아니라 세로 목록에도 적용하되, 끌었던 항목에만 250ms 적용하도록 좁혔습니다. 이전에 공유된 항목은 공유 payload에 `importedAt`이 없어 사내에서 바꾸면 기준값이 달라 충돌하므로, 코드 예외 대신 일회성 `scripts/sync-weekly-order.mjs`(`npm run sync:weekly-order`)가 사내 서버를 시작하기 전에 그 항목들에 사내 시각을 담은 정상 동기화 명령 하나를 넣습니다(`sync-recover`와 같이 공유 투영과 비교해 `makeOperation`·`enqueue`). 외부 DB를 직접 고치지 않으므로 사내·외부·Git 공유본이 같은 경로로 맞춰지며, 다시 실행하면 대상이 없습니다. 운영·개발 사내 서버에서 각각 한 번 실행합니다([운영 안내](OPERATIONS.md#내부외부-git-동기화-운영)). 이전 서버는 새 필드를 거절하므로 외부를 먼저 배포합니다. DB 스키마·버전은 바꾸지 않았습니다. 검증: Node.js 22.23.1·임시 PostgreSQL 17.11의 `npm test` 649건이 실패·skip 없이 통과했습니다. `tests/worker-sync-integration.test.mjs`는 예전 코드가 쓴 `{title}`만의 주간 항목 두 개를 만든 뒤 일괄 설정 스크립트의 미리보기·적용·재실행(0건), 실제 PostgreSQL 외부 사이트로의 전파, 사내→외부·외부→사내 순서 변경, 양쪽의 409 거절, 양쪽 삭제와 열린 충돌 0건을 확인합니다. `tests/calendar-storage-contract.test.mjs`는 SQLite·PostgreSQL 저장소의 권한(403)·목록 불일치(409)·세 번의 순서 변경 결과가 같은지, `tests/sync-protocol.test.mjs`는 `importedAt`의 허용 형식과 거절을 확인합니다. `npm run build`·`npm run build:edge`·Prettier·`git diff --check`가 통과했습니다. 브라우저 검사 `calendar-weekly-tasks.spec.ts`의 새 검사(끌어서 옮기기와 놓을 자리 표시, 손 놓기 뒤 상세가 열리지 않음, Alt+위 방향키, 일반 클릭으로 상세 열기, 새로고침 뒤 유지, 409 안내와 원래 순서 복원)를 포함해 `calendar-weekly-tasks`·`annual-memos`·`calendar-improvements`·`task-documents`를 세 브라우저로 실행해 250건 통과·8건 skip이었고, 같은 순서 변경 훅을 쓰는 `workspace.spec.ts`의 속성·열 순서 검사 9건도 통과했습니다.

2026-11-04 충돌 보관함을 팀원도 사용: 충돌 보관함은 팀장·시스템 관리자만 열고 해결할 수 있었습니다(사내 `managedTeam`, 외부 해결 `manage`). 외부는 목록 조회를 팀 접근만으로 허용해 열람자도 볼 수 있어 두 사이트가 달랐습니다. 사용자 결정("충돌 보관함은 누구든지 할 수 있다")에 따라, 업무를 편집할 수 있는 사람(`canContribute`: 팀장·팀원·시스템 관리자)이 목록을 보고 해결하도록 두 사이트를 맞췄습니다. 사내는 `server/sync/node-routes.mjs`의 목록·해결과 해결 직전 권한 재확인을, 외부는 `worker/admin.mjs`의 `conflicts` 경로를 `write` 권한으로 바꿨습니다. 화면은 위쪽 경고 옆 버튼(`App`의 `canResolve`)과 설정의 **충돌 보관 N건** 옆 버튼을 같은 조건으로 보입니다. 열람자는 다른 자료도 수정할 수 없으므로 계속 제외합니다. DB·저장 형식 변경은 없습니다. 검증: `tests/sync-integration.test.mjs`가 사내에서 열람자의 목록 403과 팀원의 목록·해결·후속 저장을, `tests/worker-api.test.mjs`가 실제 PostgreSQL 외부에서 열람자의 목록·해결 403과 팀원의 목록 200·해결 요청의 권한 통과를 확인합니다. Node.js 22.23.1·임시 PostgreSQL 17.11의 `npm test` 649건이 실패·skip 없이 통과했고, `npm run build`·`npm run build:edge`와 충돌 보관함을 다루는 `data-sync.spec.ts` 45건(세 브라우저)이 통과했습니다.

2026-11-04 모드 전환 줄과 툴바 아래 선: 원문·리치 전환 토글은 업무 상세에서만 스크롤해도 보였습니다. 업무 상세는 토글이 고정된 문서 탭 줄(`.document-tabs`)에 있지만, 일정 상세는 태그 줄 오른쪽(`.calendar-document-controls`)에, 꼬리 메모 전체 페이지는 위아래 여백(16px·8px)을 둔 일반 줄에 있어 본문과 함께 스크롤되었습니다. 일정 상세는 태그 줄과 툴바 사이도 머리 영역 아래 여백(16px)만큼 벌어져 있었습니다. 사용자 요청에 따라 두 화면에 탭 줄과 같은 모드 전환 줄(`.document-mode-bar`: 높이 41px(40px+아래 선), 좌우 12px, 오른쪽 정렬, 위쪽 고정, 테마 배경 `--surface`)을 두었습니다. 일정은 `CalendarEntryPanel`의 문서 영역(`task-document-surface`) 맨 앞, 메모는 기존 전체 페이지 컨트롤 줄(`memo-full-page-controls`)입니다. 리치 툴바는 그 줄 바로 아래에 고정됩니다(`--document-tabs-height: 41px`). 툴바(`.document-rich-tools`) 아래에는 `1px solid var(--line)` 선을 더해 테마 선 색으로 본문과 나눴습니다. 꼬리 메모 카드는 토글이 카드 머리에 있고 본문만 스크롤하므로 그대로 둡니다. 모드 전환 줄의 `z-index`는 문서 손잡이·메뉴(최대 3)보다 위, 일정 머리의 태그 목록(`.calendar-tag-options` 5)보다 아래인 4입니다. 탭 줄처럼 5로 두면 나중에 그려지는 모드 전환 줄이 태그 목록을 가려 `calendar-tags.spec.ts` 두 건이 시간 초과로 실패했습니다. DB·저장 형식 변경은 없습니다. 검증: 새 브라우저 검사 두 건(`calendar-improvements.spec.ts`의 일정 문서, `task-documents.spec.ts`의 업무 상세·메모 전체 페이지)이 600px 스크롤 뒤 토글 줄(41px)이 스크롤 영역 맨 위에 있고 툴바가 바로 아래에 1px 아래 선과 함께 붙는지 확인합니다. Node.js 22.23.1·임시 PostgreSQL 17.11의 `npm test` 649건이 실패·skip 없이 통과했고, `npm run build`·`npm run build:edge`가 통과했습니다. 문서·캘린더·메모를 다루는 브라우저 검사 16개 파일의 Chromium 실행은 365건 통과·1건 skip이고, 실패 10건은 모두 `main`에서도 실패하는 기존 검사입니다(monthly-calendar 날짜 의존 3건, sheet-format-memo 발표 2건, workspace 4건, report-feedback:504 문서 삭제 1건 — 마지막은 `c1ad415`에서도 실패). Firefox·WebKit에서 캘린더·메모·업무 문서·링크 검사 221건이 통과했습니다.

## 색 선택

2026-11-05 색 선택은 `ColorMenu` → `ColorPicker`를 셀 글자·배경, `BorderControls`, 속성 값·점, 주차 머리글, 아바타에서 공유합니다. 새 패키지 없이 채도·명도/색상 드래그·방향키와 HEX 입력을 제공하며 다른 색을 열면 HEX에 초점을 둡니다. 드래그는 견본 초안만 갱신하고 확인·Enter에서 호출자의 기존 적용 경로를 한 번 실행합니다. 취소·Esc·바깥 클릭·포인터 취소는 버립니다. 설정·프로필의 명시적 저장과 기본 서식/사본/원본의 실행취소 경로는 유지합니다. 팝업은 기존 `usePopover` 위치 계산·포털을 사용하며 내용 높이 변화에도 화면 안으로 다시 배치합니다. 중첩 테두리 색 팝업은 부모 팝업 안에 포털을 두어 바깥 클릭·초점 이동 검사를 공유하고, WebKit 모달의 버튼 mousedown 초점 이동을 막습니다.

2026-11-06 색 선택 후속: 사용자 요청은 기존 "다른 색" UI를 유지하고 HEX가 처음부터 보이게 하는 것이었습니다. #73의 자체 채도·명도 선택기는 기존 브라우저 선택기와 스포이드를 없앴으므로 되돌렸습니다. 크롬 기본 선택기는 처음 형식이 브라우저 내부 코드(`color_picker.js`의 `currentColorFormat_ = ColorFormat.RGB`)에 고정되어 웹 페이지에서 HEX로 시작하게 할 수 없습니다. 그래서 `ColorPicker`의 팔레트 아래 줄에 스포이드 버튼, HEX 입력칸(`<label> HEX`), 기존 `<input type="color">`(`<label> 직접 선택`)를 두고 "다른 색" 글자는 두지 않습니다. 스포이드는 `window.EyeDropper`(Chromium 전용)로 고른 색을 바로 한 번 적용하며, API가 없는 사파리·파이어폭스에서는 버튼을 렌더하지 않습니다. 기본 선택기의 `input` 이벤트(React `onChange`)는 HEX 칸만 갱신하고, 네이티브 `change` 이벤트에서 한 번 적용해 끄는 동안 저장·이력이 쌓이지 않습니다. 최근 색 6개는 유지합니다. WebKit에서 팝업의 입력란이 아닌 곳을 누르면 감싼 설정 대화상자가 초점을 받아 팝업이 닫히던 문제는 `ColorMenu` 팝업의 mousedown 기본 초점 이동을 입력란 외에는 막아 고쳤습니다. 모바일(700px 이하)은 시트 서식 도구를 숨기므로 툴바 팝업 위치 검사는 1366·720px, 390px에서는 숨김과 설정 대화상자의 색 팝업을 확인합니다. 검사는 기본 선택기의 이벤트(드래그 중 `input` 여러 번, 확정 시 `change` 한 번)를 재현합니다. `color-picker.spec.ts`·`common-formatting.spec.ts` 세 브라우저 51건, 관련 `workspace.spec.ts` 27건(기존 계정 메뉴 실패 3건 제외), WebKit 반복 33건이 통과했습니다.

최근 색은 용도 사이의 재사용을 위해 공통 목록 하나로 제공합니다. `RecentColorsProvider`는 로그인 사용자 ID별 `weekly-plan:recent-colors:<userId>`에 정규화한 HEX를 중복 없이 최대 6개 저장하고 `storage` 이벤트로 다른 탭을 갱신합니다. 기본 팔레트 선택도 포함하며 저장소가 차단되면 현재 세션의 목록을 유지합니다. 서버·DB·동기화 payload는 바꾸지 않습니다. 캘린더 태그는 임의 HEX가 아닌 기존 고정 색 ID를 저장하므로 기존 라디오 팔레트를 유지합니다.

기존 코드의 native color 입력 12회를 Chromium에서 재현한 결과 셀 서식 저장은 12회였고, 테두리·속성·주차 머리글·아바타는 기존 명시적 적용/저장 전 0회였습니다. 수정 후 사각형·막대 각각 12단계 드래그 중 저장은 0회, 확인 후 셀 서식은 1회이며 실행취소 한 번으로 원래 서식이 복원됩니다. 테두리는 위치 적용, 속성·머리글·경계선은 속성 저장, 아바타는 프로필 저장에서 각각 기존 요청 한 번을 보냅니다. `tests/browser/color-picker.spec.ts`는 HEX 검증·키보드·취소·최근 색 6개/중복/새로고침/실제 다른 탭/계정 분리/저장소 차단 및 390px·데스크톱 배치를 검사합니다. 최종 `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test`는 649건 통과(실패·skip 0), `npm run build`·`npm run build:edge`도 통과했습니다. 세 브라우저의 새 색 선택 33건과 관련 기존 검사 165건이 통과했습니다. 기존 발표 커서 6건·프로필 메뉴 3건은 이 워크트리의 Git 제외 디렉터리에 `0213ea9`를 내보내 같은 E2E 포트 4344에서 동일한 실패를 재현했습니다. 새로 발견한 WebKit 기본 서식 모달의 중첩 색 버튼 초점 문제는 수정 후 새 검증과 기존 기본 서식 3브라우저 재검사 모두 통과했습니다. 명령·집계·직접 확인 절차·전후 저장 횟수·화면 캡처는 로컬 `docs/validation/color-picker-20261105.md`에 정리했습니다.

## 시크릿 캘린더

2026-11-05 시크릿 캘린더는 `src/secret-calendar.ts`의 사용자별 localStorage(`weekly-plan:secret-calendar:<userId>`, version 1)에 제목·기간·팀 ID·선호 행과 보이기 선택을 저장합니다. `useSecretCalendar`가 같은 탭의 변경과 다른 탭의 `storage` 이벤트를 반영하고, 현재 팀의 본인 개인 캘린더에만 표시합니다. 서버 조회 캐시·배치·API·동기화·문서·내보내기에는 합치지 않습니다. 배치는 아래 사용자 확인 후속 기록의 표시 전용 병합으로 확장했으며, 서버에 저장되는 lane과 일반 카드의 순서 저장은 시크릿을 제외한 서버 기준을 유지합니다. 생성은 기존 팝업·sessionStorage 초안·바깥 클릭 저장을 사용하고, 상세는 공통 Modal·기간 편집기에 로컬 저장 함수를 주입합니다. 제목 자동 저장·날짜 드래그·키보드 이동·삭제와 UndoToast를 지원합니다. 태그·문서·복제는 아래 추가 기능 기록에 따라 확장했습니다. 손상된 값과 저장소 접근·용량 오류에서는 기존 값을 보존하고 ErrorNote로 알립니다. 다른 탭에서 바뀐 제목·기간은 이전값을 확인하며, 기간 초안의 기준값은 제목 저장과 독립적으로 유지합니다. 브라우저 저장소를 지우면 데이터도 삭제되고, 사내·외부 사이트는 origin이 달라 공유되지 않습니다. DB·서버 저장 형식·API 계약은 변경하지 않았습니다.

2026-11-05 시크릿 캘린더 1차 리뷰 반영: 태그 배경 변수와 분리한 `--calendar-secret-tone/bg/hover/border/toggle-bg`를 두고 카툰·민트·하늘·라벤더·로즈·샌드의 슬레이트 계열 톤을 밝기에 맞게 적용합니다. 카드에는 1px 점선 테두리를 더해 일반·태그 카드와 색 외의 모양으로도 구별합니다. 검색 왼쪽 토글은 자물쇠·채운 배경(보임), 눈 가림·기본 면색·흐린 아이콘(숨김)으로 구별하며 기존 툴팁·aria-pressed·클릭 동작은 유지합니다. 숨김에도 기본 면색을 남겨 카툰 다크의 밝은 도구 모음 위에서 아이콘 대비를 유지합니다. 레이아웃·저장·API 동작은 변경하지 않았습니다. 기존 팔레트 검사는 일반·보라 태그·시크릿 카드를 함께 표시하고 12개 조합의 일반/hover 글자 대비(4.5:1 이상), 토글 아이콘 대비(3:1 이상)와 점선/실선 구분을 실제 계산된 색으로 확인하도록 보강했습니다. 390px에서는 토글 두 상태와 생성 스위치가 뷰포트 안에 완전히 들어오는지 검사하고 캡처합니다.

1차 리뷰 후 `npm run build`가 성공했고, `E2E_PORT=4342 npx playwright test tests/browser/secret-calendar.spec.ts tests/browser/monthly-calendar.spec.ts tests/browser/calendar-tags.spec.ts`는 **231건 중 223 통과·6 실패·2 건너뜀**이었습니다. 시크릿 27건·태그 39건·월간 1419행의 탭 순서 3건은 모두 통과했습니다. 실패는 이전 검증과 동일한 날짜 의존 검사 두 개(현재 3596·3700행) × 3브라우저이며 신규 실패는 없습니다. 390px 캡처에서 툴팁을 걷어낸 뒤 `E2E_PORT=4342 npx playwright test tests/browser/secret-calendar.spec.ts --grep '390px'` **3건도 통과**했습니다. 세 브라우저 × 12개 조합에서 실제 계산 색으로 측정한 카드 글자 대비는 normal/hover 모두 최소 **7.30:1**, 토글 아이콘은 보임/숨김 모두 최소 **4.09:1**입니다. 390px 토글과 생성 스위치 모두 잘림 없이 보이는 것을 캡처로 확인했고 모바일 레이아웃은 개편하지 않았습니다. 최신 테마 캡처 `secret-light-<palette>.png`·`secret-dark-<palette>.png`, 모바일 캡처, 대비 JSON·로그·후속 보고서는 `docs/validation/secret-calendar-20261105/`에 있습니다.

2026-11-05 시크릿 캘린더 2차 리뷰 반영: 생성 팝업의 공통 폼 라벨 규칙이 `switch-field`의 가로 배치를 덮어써 라벨·스위치가 가운데 세로로 쌓이는 문제를 고쳤습니다. `src/secret-calendar.css`에서 `.modal-body .calendar-create-form > .switch-field`에만 `inline-flex`·`flex-direction: row`를 적용해 다른 입력란과 왼쪽을 맞추고 한 줄로 표시합니다. 설정 화면의 공통 스위치 크기·간격·색·전환은 그대로 사용합니다. 브라우저 검사는 1366px·390px에서 제목 입력란과 라벨의 왼쪽 좌표, 라벨과 트랙의 세로 중심, 트랙의 오른쪽 배치를 확인하며, 손잡이가 켜짐·꺼짐의 최종 위치에 도달한 뒤 캡처합니다. 새 1366px 검사로 수정 전 정렬 실패 1건을 재현했고, 수정 후 `npm run build` 및 `E2E_PORT=4342 npx playwright test tests/browser/secret-calendar.spec.ts`의 Chromium·Firefox·WebKit **30건 모두 통과(실패·건너뜀 0건)**를 확인했습니다. 코드·검사·개발 문서의 Prettier 및 `git diff --check`도 통과했습니다. 갱신한 데스크톱 켜짐/꺼짐·모바일 캡처와 로그는 `docs/validation/secret-calendar-20261105/review-2/`, 상세 보고서는 같은 상위 폴더의 `review-2-report.md`에 있습니다.

2026-11-05 시크릿 캘린더 추가 기능: 일정 복제는 공통 `nextCalendarCopyTitle`로 사용자별 로컬 제목의 번호를 정하고 기간·태그 순서·체크를 복사하며 본문은 복사하지 않습니다. 생성·상세·카드 메뉴의 기존 `CalendarTagPicker`와 체크 표시를 재사용하고 연결·체크 상태는 localStorage version 2에만 기록합니다. version 1은 빈 태그 배열을 보충해 읽고 다음 저장 때 version 2로 기록하므로 기존 제목·기간·행·보이기 선택을 보존합니다. 서버 개인 태그 정의와 사용 수는 변경하지 않으며, 태그가 있는 시크릿 카드는 일반 카드와 같은 태그 배경에 자물쇠·점선 경계를 사용합니다.

`DocumentEditor`의 선택적 `DocumentStorage`는 조회·저장·이미지 업로드·표시 주소·변경 구독을 제공하며, 미지정이면 기존 API·SSE·충돌 병합·문서 링크 경로를 사용합니다. `src/secret-document-storage.ts`의 초기 IndexedDB version 1은 사용자별 저장소의 같은 레코드에 팀·일정 ID로 구분한 문서와 이미지 원본 바이트(ArrayBuffer)를 저장했습니다. 아래 3차 리뷰에서 version 2의 문서·이미지 저장소로 분리했습니다. WebKit의 Blob 직렬화 오류를 피하기 위해 저장은 바이트로 하고 표시 때만 Blob으로 만듭니다. 읽기/쓰기 트랜잭션 안에서 리비전을 확인하고 충돌 시 최신 본문을 기존 병합·비교 UI에 전달하며, BroadcastChannel과 같은 탭 이벤트는 일정 ID만 전달합니다. 같은 사이트 문서 링크의 상대·절대 주소 조회·열기·복사와 외부/서버 이미지 표시는 시크릿 어댑터에서 차단합니다. 리치·원문·전체 페이지와 이미지 붙여넣기·드롭·너비 조절·미리보기는 기존 편집기를 사용합니다. 본문에는 `secret-image:<uuid>` 참조만 넣고 표시 때 IndexedDB의 이미지 바이트를 `data:` 주소로 바꾸므로 CSP 변경이나 이미지 API 요청이 없습니다. 문서 256KiB·이미지 10MiB·PNG/JPEG/WebP 정지 이미지·4천만 화소 제한을 검사합니다.

삭제는 IndexedDB에 보관 표시를 남기고 기존 실행취소 알림이 끝날 때 본문·이미지를 함께 정리하며, 복원은 같은 레코드를 되살립니다. 최근에 본문에서 제거한 이미지와 취소한 업로드는 편집기 실행취소·다른 탭 초안을 위해 24시간 보관한 뒤 다음 저장 때 정리합니다. 비정상 종료로 남은 삭제 레코드는 다음 조회에서 24시간 경과 후 정리합니다. 용량 오류는 저장 트랜잭션을 취소하고 공통 오류 표시·초안·재시도 흐름으로 입력을 유지합니다. 일정 목록과 문서 영구 저장소는 각각 localStorage·IndexedDB이고, 편집 중 초안은 기존 편집기처럼 사용자·팀·일정별 sessionStorage를 사용합니다. DB·서버 저장 형식·API·동기화 payload·CSP는 변경하지 않았습니다.

추가 기능 검증: 마지막 일정 삭제 직후 비정상 종료된 경우를 재현하는 검사에서 수정 전 실패 1건을 확인하고, 일정이 없는 달력에서도 만료된 IndexedDB 삭제 레코드를 정리하도록 보완했습니다. 이후 `E2E_PORT=4342 npx playwright test tests/browser/secret-calendar.spec.ts tests/browser/calendar-improvements.spec.ts`는 **72건 모두 통과**(시크릿 16개 흐름 × 3브라우저 48건, 기존 생성·복제·태그 24건)했습니다. `task-documents`·`report-editing`·`document-sync`·`document-links`·`calendar-tags`·`calendar-improvements` 전체와 월간 문서·태그 관련 36건의 세 브라우저 회귀는 **390건 중 384 통과·실패 0·건너뜀 6건**입니다. 건너뜀은 Firefox·WebKit의 Chromium 전용 IME/실제 클립보드/CDP SharedWorker 종료 검사이며 기존 플랫폼 조건입니다. 마지막 상대·절대 문서 링크 차단 보강 뒤 `secret-calendar --grep '문서 크기'` **3건**, `document-links` **42건**을 다시 실행해 모두 통과했습니다. 요청 URL·본문의 시크릿 제목/본문/이미지 바이트 비전송과 문서·이미지 API/캘린더 쓰기 0건, 버전 1 보존, 새로고침·계정 격리·태그 사용 수 불변·삭제 태그 비표시·BroadcastChannel 차단 상태의 리비전 충돌 보호·용량 오류 입력 보존·삭제/복원을 확인했습니다. `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test`는 **649건 통과·실패/skip 0**, `npm run build`·`npm run build:edge`, 변경 파일 Prettier와 `git diff --check`도 통과했습니다. 기존 큰 청크 경고는 유지됩니다. 명령·검사별 건수·수동 확인 절차는 `docs/validation/secret-calendar-20261105/feature-2-report.md`, 세 브라우저 캡처와 로그는 같은 폴더의 `feature-2/`에 있습니다.

2026-11-05 시크릿 캘린더 3차 리뷰 반영: 사용자별 IndexedDB를 version 2로 올리고 `documents`에는 본문·리비전·삭제 표시·이미지 메타데이터(url/mimeType/createdAt/unusedSince/size)만, `images`에는 url별 원본 ArrayBuffer와 documentId/mimeType을 저장합니다. documentId 인덱스의 키 커서로 삭제 대상 이미지의 바이트를 읽지 않고 정리합니다. 자동 저장과 캘린더 요약 조회는 `documents`만 사용하며, 이미지 표시는 해당 url의 `images` 레코드 하나만 읽습니다. 업로드·미사용 이미지 정리·삭제 확정·만료 삭제 레코드 정리는 두 저장소의 단일 트랜잭션으로 처리합니다. 미사용 정리는 본문 저장과 별도 트랜잭션에서 최신 참조를 다시 확인하므로 일반 자동 저장은 이미지 저장소를 건드리지 않습니다. 이전 version 1의 바이트 포함 레코드는 업그레이드 트랜잭션에서 이미지 바이트를 옮기고 문서·리비전·삭제 표시·보관 시점을 유지합니다. 표시 주소 Promise는 편집기 인스턴스의 url별 캐시로 공유하고 구독 해제 시 비웁니다. 서버 DB·API·동기화·CSP·상세 패널의 전체 페이지 상태는 변경하지 않았습니다.

3차 리뷰 검증: `E2E_PORT=4342 npx playwright test tests/browser/secret-calendar.spec.ts`는 19개 흐름 × Chromium·Firefox·WebKit **57건 모두 통과(실패·건너뜀 0)**했습니다. 새 저장소 이전/캐시·미사용 정리·원자적 업로드와 만료 삭제 검사를 먼저 실행한 12건도 모두 통과했습니다. v1 이미지 바이트·본문·리비전·삭제/보관 시점 보존, 동일 URL 조회/변환 재사용과 닫은 뒤 재조회, 자동 저장 시 documents만 접근, 삭제 확정/비정상 종료 정리 후 images 제거, 메타데이터 저장 실패 시 업로드 바이트 롤백을 확인했습니다. `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` **649건 통과(실패·건너뜀 0)**, `npm run build`·`npm run build:edge`, 변경 파일 Prettier와 `git diff --check`도 통과했습니다. 이미지 10장(장당 약 4.1MiB)을 가진 실제 문서에서 한 글자 수정 후 자동 저장 10회·요약 조회 20회의 트랜잭션 시간을 전후 비교했습니다(첫 2회 제외, ms 중앙값): chromium 저장 82.45→1.60ms·요약 48.00→2.35ms; firefox 저장 215.00→3.50ms·요약 333.00→3.00ms; webkit 저장 74.50→2.00ms·요약 41.00→1.50ms. 요약은 캘린더의 getAll 읽기 트랜잭션 구간이며 debounce/화면 paint 완료 시간은 따로 측정하지 않았습니다. 전후 측정 spec은 각 세 브라우저 3건 통과했고 임시 spec을 정규 테스트 폴더에서 제거했습니다. 상세 조건·원자료·검증 로그·수동 확인 절차는 `docs/validation/secret-calendar-20261105/review-3-report.md`와 같은 폴더의 `review-3/`에 있습니다.

2026-11-05 시크릿 캘린더 사용자 확인 후속: 복제본을 원본과 같은 lane에 놓고 UUID로 정렬하던 경로를 고쳤습니다. 새 생성·복제는 현재 병합 표시의 해당 기간 최하단에 추가하고, localStorage version 2의 선택적 생성 순번 `order`를 저장합니다. 이전 값은 저장 배열 순서로 보충하고 기존 항목 수정 시 배열 위치·순번을 유지하므로 제목 수정·다른 탭·새로고침으로 같은 위치의 순서가 뒤집히지 않습니다. 기존 선호 행에 빈칸이 있으면 생성 시 현재 표시 행으로 정리한 뒤 맨 아래에 넣습니다. `src/secret-calendar-layout.ts`가 공통 `placeCalendarEntry`를 재사용해 서버 배치 복사본에 시크릿을 끼워 넣고, 순서 이동 시 관련 시크릿 선호 행을 함께 로컬 저장합니다. 미리보기와 저장 후 배치가 같은 계산을 사용합니다. 서버 카드의 원래 lane은 유지하고 `displayLane`을 표시용으로만 사용하며, 일반 카드 드래그는 `data-secret`으로 제외한 서버 행으로 환산해 기존 expectedLane과 함께 전송합니다. 시크릿을 숨기면 서버 layout을 그대로 표시합니다. 시크릿의 Alt+위/아래(기존 Alt+Shift+위/아래도 지원)는 표시 순서를 바꾸며 좌우 키 날짜 이동은 유지합니다. 제목 span에만 ink 80%와 캘린더 바탕색을 혼합해 옅게 하고 자물쇠·문서 아이콘·태그·체크는 유지합니다. 상세 제목 입력은 편집 시 가독성을 위해 기존 일반 색을 유지했습니다. 서버 DB·API·동기화 payload는 변경하지 않았습니다.

사용자 확인 후속 검증: `E2E_PORT=4342 npx playwright test`로 시크릿 전체·`calendar-improvements` 전체·월간 순서/드래그 관련 선택 범위를 Chromium·Firefox·WebKit에서 실행해 **171건 중 169 통과·실패 0·건너뜀 2**를 확인했습니다. 시크릿 63건·생성/복제/태그 24건·월간 82건이 통과했고, 건너뜀은 Chromium CDP 실제 터치 검사의 Firefox·WebKit 기존 조건입니다. 연속 3회 복제·빈 선호 행이 있는 이전 값·여러 날 혼합 카드 5장의 끼워 넣기·키보드·새로고침/탭 반영·미리보기/실제 위치 일치·시크릿 이동 중 쓰기 0건·일반 카드의 서버 lane/expectedLane 전송을 검사했습니다. 마지막 스크린리더 키보드 안내 보강 후 복제/혼합 순서 6건도 세 브라우저에서 통과했습니다. 12개 테마의 제목 대비는 normal 최소 4.93:1·hover 최소 4.55:1·태그 시크릿 최소 5.52:1이며, 초안의 4.32:1 실패를 색 혼합 조정으로 해결했습니다. 최종 `npm run build`·`npm run build:edge`와 Prettier·`git diff --check`가 통과했습니다. `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test`도 **649건 통과·실패/건너뜀 0**입니다. 명령·범위·캡처·대비 원자료·수동 확인 절차는 `docs/validation/secret-calendar-20261105/feature-3-report.md`와 `feature-3/`에 있습니다.

2026-11-05 시크릿 캘린더 보기별 토글: 팀 월간(`view === "shared"`)에서는 검색 왼쪽 시크릿 토글을 렌더하지 않고 개인 월간·팀 주간에서는 기존대로 표시합니다. 보기 전환은 사용자별 보이기 선택을 변경하지 않으며, 팀 공용 생성 팝업은 기존 `creating.userId === user.id` 조건으로 시크릿 스위치를 표시하지 않습니다. 브라우저 검사에 팀 월간의 토글/생성 스위치 부재, 새로고침·개인 월간/팀 주간 전환 뒤 숨김 선택 보존, 팀 월간의 다음 달→검색 탭 순서와 다른 보기의 토글→검색 순서를 추가했습니다. 수정 전 새 검사로 팀 월간에 토글이 남는 실패 1건을 재현했습니다. 새로고침 후에도 팀 월간을 유지한다고 잘못 가정한 신규 검사를 기존 개인 월간 기본 동작에 맞춰 보완한 뒤, `E2E_PORT=4342 npx playwright test tests/browser/secret-calendar.spec.ts tests/browser/monthly-calendar.spec.ts:1419`는 Chromium·Firefox·WebKit **69건 모두 통과(실패·건너뜀 0)**했습니다. 시크릿 전체 66건과 기존 월간 탭 순서 3건을 포함합니다. `npm run build`, 변경 파일 Prettier와 `git diff --check`도 통과했습니다. 보고서와 로그는 `docs/validation/secret-calendar-20261105/feature-4-report.md`와 `feature-4/`에 있습니다.

같은 날 `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` **649건 통과**, `npm run build`·`npm run build:edge`가 성공했습니다. `E2E_PORT=4342 npx playwright test tests/browser/secret-calendar.spec.ts tests/browser/monthly-calendar.spec.ts tests/browser/calendar-tags.spec.ts`의 첫 세 브라우저 실행은 **225건 중 214 통과·9 실패·2 건너뜀**이었습니다. 실패는 감독이 제공한 `origin/main` 기준선의 월간 검사 1419·3591·3695행(각 세 브라우저)과 일치합니다. 1419행의 실제 실패는 탭 순서 기대값에서 검색창을 빠뜨린 것이어서 새 시크릿 토글과 검색창을 포함하도록 갱신했습니다. 나머지 두 검사는 10월 고정 일정을 현재 주/새로고침한 현재 월에서 찾는 기존 날짜 의존 문제이며 수정하지 않았습니다(기준선 별도 재실행 없음). 드래그 미리보기·저장 후 행 일치, 다크 색 구분과 탭 간 기간 충돌을 보완한 뒤 `E2E_PORT=4342 npx playwright test tests/browser/secret-calendar.spec.ts tests/browser/monthly-calendar.spec.ts:1419 tests/browser/monthly-calendar.spec.ts:3812` **30건 모두 통과**했습니다. 새 시크릿 8개 흐름 × 3종과 기존 탭 순서·기간 충돌 2개 흐름 × 3종을 포함합니다. 요청 URL·본문에 시크릿 제목·ID가 없고 캘린더 쓰기 요청이 생기지 않는 것, 새로고침·계정/팀 분리·검색·여러 탭·초안·손상값/용량 초과·서버 lane 보존·포인터/키보드 이동·12개 밝기/팔레트 조합을 확인했습니다. 라이트·다크 캡처도 확인했으며 빌드의 기존 큰 청크 경고는 유지됩니다. 상세 보고서와 로그는 로컬 `docs/validation/secret-calendar-20261105/`에 있습니다.

2026-11-06 시크릿 토글 위치: 시크릿 일정은 본인 개인 캘린더에만 합쳐 표시하므로 토글도 그 자리에만 둡니다. `Calendar`의 `secretToggle()`을 개인 월간(`view === "month"`)에서 선택한 사람이 본인일 때만 검색 왼쪽에 렌더하고, 팀 주간에서는 도구 모음 대신 본인 구역(`.calendar-team-section[data-member-id=<본인>]`)의 `.calendar-member-navigation` 맨 앞, 날짜 이동 묶음 왼쪽에 렌더합니다. 다른 사람의 개인 월간·주간 구역과 팀 월간에는 없습니다. 보이기 선택의 저장(localStorage)·검색 포함 규칙은 그대로이며, 팀 주간 머리줄에서도 같은 색을 쓰도록 `secret-calendar.css`의 토글 색 선택자를 `:is(.calendar-toolbar, .calendar-team-heading)`로 넓혔습니다. 검증: `tests/browser/secret-calendar.spec.ts`에 다른 사람의 개인 월간에서 토글이 없고, 팀 주간에서 본인 구역에만 하나 있으며 날짜 묶음 왼쪽·같은 높이이고, 390px에서 잘리지 않는지 확인하는 검사를 추가했습니다. 보기 전환 검사는 팀 주간에서 토글 다음 Tab이 본인 구역의 이전 주 버튼으로 가는지 확인하도록 바꿨습니다.

## 모바일

2026-11-05 모바일 추가 요구 반영: 700px 이하에서 연간 시트 검색과 저장된 필터를 한 줄로 배치하고, 필터의 접근성 이름·툴팁을 유지한 채 텍스트만 숨깁니다. 기간 선택 줄의 간격을 줄이며 검색 결과 이동·닫기가 펼쳐져도 검색 입력이 남은 폭을 사용합니다. `useDocumentFullPage`는 모바일 여부와 기존 전체 페이지·전체 너비 선택을 합쳐 표시 상태만 파생합니다. 업무·일정 상세, 꼬리 메모와 링크 문서는 처음부터 전체 화면·전체 너비로 열고 펼치기·접기·너비 버튼을 숨기되 X와 저장 실패 처리를 유지합니다. `weekly-plan:document-full-width`는 쓰지 않으며 넓은 화면으로 돌아오면 원래 선택을 복원합니다. 꼬리 메모는 같은 패널·편집기를 유지한 채 모바일에서 모달로 표시하고 선택한 문서만 상단 탭으로 전환합니다. 데스크톱에서는 `open` 속성 없는 기존 region 배치로 표시하므로 시트의 Esc·발표 처리를 가로막지 않습니다. 다른 상세가 열린 상태로 화면을 좁혀도 그 상세를 가리지 않고, 닫은 뒤 메모를 모달로 표시합니다. 향후 일정 상세도 같은 공통 훅을 사용할 수 있도록 사이트별 분기는 추가하지 않았습니다.

모바일 캘린더는 보기 전환 탭 오른쪽 설정 아이콘에서 기존 `GridHeaderMenu`와 주간 기준·태그 관리·표시 요일 대화상자를 재사용합니다. 메뉴는 기존 권한·보기 조건을 따르고 Esc·바깥 탭으로 닫힙니다. 데스크톱은 설정 아이콘을 숨기고 기존 세 버튼을 유지합니다. 요일 선택 줄은 작은 화면에서 줄바꿈하며, 선택한 요일 수대로 캘린더 폭을 나눕니다. 기존 기간·검색 도구 줄은 가변 폭을 유지해 후속 토글을 넣을 여유를 보존합니다. DB·API·저장 형식은 변경하지 않았습니다.

추가 요구 검증: `npm run build`·`npm run build:edge`·Prettier·`git diff --check` 통과입니다. `E2E_PORT=4341`에서 세 브라우저로 모바일, 업무 문서, 캘린더 controls/improvements/monthly/tags, 연간 메모, 문서 링크, workspace-improvements, sheet-format-memo 전체와 업무 상세 배치 검사를 실행했습니다. 최초 630건은 591건 통과·16건 생략·23건 실패였습니다. 모바일 펼치기 버튼·메모 손잡이를 찾거나 메모 전체 화면 뒤의 시트를 클릭하던 기존 세 시나리오를 새 동작으로 보완하되 데스크톱 검사는 유지했고, 관련 재검사 18건 모두 통과했습니다. 표 배율 75%의 모바일 메모 전체 크기·데스크톱 펼침 복원·편집기 유지 검사도 3건 통과했습니다. Firefox의 사본 서식 복사/제목 실행취소 대기 타임아웃 2건은 즉시 재검사와 각각 3회 반복(6건)에서 모두 통과했습니다. 변경 전 `6073a7a`에서도 동일 반복 검사를 실행해 6/6 통과였으며 일시적 실패의 원인은 확정하지 못했습니다.

중복을 제외한 최종 630건은 602건 통과·16건 생략·12건 기존 실패입니다. 새 모바일 17개 시나리오는 45건 통과·6건 CDP 제약 생략으로, 검색/필터 한 줄, 모든 문서의 전체 화면·전체 너비·저장 설정 보존, 세 설정 메뉴와 표시 요일 폭을 포함합니다. 남은 월간 날짜 의존 6건은 앞선 기준선 비교와 같고, 발표 커서 검사 6건도 이번 기준선에서 `none` 기대에 `cell`로 동일하게 실패했습니다. 기존 업무 상세 배치 검사는 기준선에서 링크 복사 버튼 폭을 빠뜨려 3건 실패하는 것을 확인해 실제 버튼 순서로 기대값을 보완했고 수정본은 통과했습니다. 접힌 메모가 열린 대화상자로 오인되어 시트 Esc를 가로막던 중간 회귀도 수정 후 전체 검사에서 통과했습니다. API·저장소 변경은 없어 앞선 `npm test` 649건 통과 결과를 유지합니다. 캡처는 `draft/mobile-screens/`에 총 123장(추가 요구 69장)이며, 전체 명령·실패 비교·직접 확인 절차는 `draft/mobile-support-report.txt`, 로그는 `draft/mobile-validation/feature2-*.log`입니다.

2026-11-05 모바일 리뷰 반영: 700px 이하의 개인 월간·팀 월간·팀 주간에서 주간 할 일 열을 숨기고 표시 요일 전체를 `minmax(0, 1fr)`로 나눕니다. 날짜 칸의 열 위치는 CSS 변수로 계산해 데스크톱의 할 일 열 포함 배치는 유지합니다. 날짜·추가 버튼을 줄이고 일정 카드의 태그/문서 아이콘을 숨겨 11px 한 줄 말줄임으로 표시하며, 카드가 많으면 기존 lane 배치대로 주 행 높이가 늘어납니다. 구성원 머리줄은 24px 아바타·이름·주 탐색을 한 줄에 두고 기간의 연도만 작은 화면에서 숨깁니다. 상단 보기 버튼을 작은 분할 버튼으로 묶고 기간·검색·아바타 줄과 상단 바를 줄여 개인 월간 본문을 180px 안에서 시작합니다. 검색 줄은 가변 폭을 사용해 추후 버튼이 추가되어도 검색칸이 줄거나 줄바꿈됩니다.

`useTouchPress`는 시트와 일정 메뉴의 공통 포인터 타이머입니다. 이동 8px 이하·스크롤 불변 상태로 500ms 누르면 기존 행/열 또는 일정 메뉴를 누른 위치에 띄웁니다. 이동·조상 스크롤·두 번째 손가락(영역 밖 포함)·pointercancel·창 이탈은 취소하고, 길게 누른 뒤의 클릭도 소비해 편집·상세 열기로 이어지지 않습니다. 셀 길게 누르기는 별도 메뉴를 만들지 않고 복사·붙여넣기·업무 상세가 있는 기존 행 메뉴를 사용합니다. 마우스 셀 우클릭의 업무 상세 열기는 그대로입니다. 짧은 재탭은 native pointerup 리스너 안의 `flushSync` → `App.beginEdit`의 동기 상태 변경 → `InlineCellEditor.useLayoutEffect`의 `focus({preventScroll:true})` 경로로 실행합니다. rAF·타이머를 사이에 두지 않으며, 세 엔진에서 pointerup 버블 리스너가 실행되기 전에 textarea 포커스가 잡히는지도 검사합니다. OS 화면 키보드 자체는 실기기 확인 대상으로 남습니다. DB·API·저장 형식 변경은 없습니다.

리뷰 후 검증: `npm run build`·`npm run build:edge`·Prettier·`git diff --check` 통과입니다. `E2E_PORT=4341`에서 세 브라우저로 `monthly-calendar`·`calendar-controls`·`calendar-improvements`·`calendar-weekly-tasks` 전체와 `selection-copy-undo`, 시트 편집/IME 관련 `workspace` 9개 시나리오를 실행했습니다. 최초 264건은 241건 통과·4건 생략·19건 실패였으며, 13건은 주간 열 숨김/터치 이동 금지와 충돌하는 기존 기대값(5개 시나리오)이어서 데스크톱 검증을 유지하며 갱신했습니다. `monthly-calendar`의 기존 포커스 검사는 누락된 검색 입력을 탐색 순서에 넣고 숨긴 도구의 키보드 탐색은 데스크톱에서 확인합니다. 갱신된 시나리오와 모바일 검사 등 66건 재실행은 60건 통과·6건 생략, 별도 네이티브 카드 스크롤은 1건 통과·2건 생략입니다. 모바일 13개 시나리오의 최종 결과는 33건 통과·6건 생략이며, 실제 탭/재탭의 이벤트 내 포커스, 셀/행/열/일정 길게 누르기와 이동·스크롤·두 번째 손가락 취소, 15명 아바타 스크롤, 세 보기의 360/390/430px 요일 전체 표시·본문 시작 180px 이하·구성원 머리줄 56px 이하를 검증했습니다. 생략은 Chromium CDP의 연속 touchMove/누른 상태 유지 기능을 다른 엔진에서 호출할 수 없는 제약입니다. 회귀 264건의 갱신 검사 포함 결과는 254건 통과·4건 생략·6건 기존 날짜 실패입니다. 남는 두 검사(기존 `monthly-calendar:3591`, `:3695`)는 `draft/mobile-baseline`의 변경 전 `6073a7a`에서 세 엔진 모두 같은 카드 개수 기대값(1/2건 기대, 0건 조회) 실패를 확인했습니다. 새로운 실패는 없습니다. API/저장소 코드를 바꾸지 않아 앞선 `npm test` 649건 결과를 사용합니다. 캡처는 기존 27장 갱신과 밀집 일정 27장 추가로 총 54장이고, 상세 명령·기준선 비교·실기기 절차는 `draft/mobile-support-report.txt`, 로그는 `draft/mobile-validation/review-*.log`입니다.

2026-11-05 모바일 환경 지원: 기존 캘린더의 `max-width: 700px`를 새 모바일 레이아웃 기준으로 재사용합니다. `Grid`는 화면 폭과 별도로 `pointerType === "touch"`를 확인하며, 이동 8px 이하·350ms 미만이고 스크롤 위치가 그대로인 탭에서만 셀을 선택합니다. 같은 단일 선택 셀의 재탭은 기존 편집기를 열고, 스와이프·취소는 선택 범위나 편집을 시작하지 않으며, 길게 누르기는 아래 후속 개선의 기존 메뉴를 사용합니다. 터치에서는 IME 입력 준비용 textarea를 렌더하지 않고 포커스 복구에서도 건너뛰며, 다른 화면에서 돌아온 경우에도 마지막 입력 종류를 유지합니다. 호환 마우스 이벤트와 터치 텍스트 선택의 contextmenu가 선택·상세 열기로 전파되지 않게 합니다. 작은 화면에서는 고정 열을 표시 중에만 풀어 가로 스크롤하고 저장된 설정은 보존합니다. 캘린더는 구성원 이름을 아바타 한 줄로 압축하며, 아래 후속 개선에서 주간 할 일 열을 숨기고 모든 요일을 화면에 맞춥니다. 일정 카드·주간 업무의 터치 이동은 스크롤만 하며 마우스 끌기는 유지합니다. 문서는 서식 도구·모드 전환·41px 모드 줄·블록 이동 도구를 숨기고 리치 보기로 표시합니다. 원문 모드는 영속 설정이 아닌 로컬 상태여서 화면 폭에 따른 표시 모드만 파생하며, 넓은 화면 복귀 시 원문 선택을 복원합니다. 지원하지 않는 내용의 원문 대체·자동 저장·오류 처리는 기존 흐름을 사용합니다. 로그인 가로 넘침과 설정 메뉴 배치를 함께 수정했으며 DB·API·저장 형식은 바꾸지 않았습니다. viewport meta는 확대를 제한하지 않는 기존 값을 유지합니다.

검증: `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 649건 통과, `npm run build`·`npm run build:edge` 성공입니다. `E2E_PORT=4341`에서 Chromium·Firefox·WebKit으로 실행한 신규 `mobile.spec.ts`는 20건 통과·4건 생략입니다(연속 native touchMove는 Chromium CDP만 지원). 기존 선택·날짜·캘린더·문서·메모 294건은 최초 270건 통과·8건 생략·16건 실패였으며, 그중 새 요구사항과 맞지 않던 문서 모바일 기대값 네 시나리오를 갱신해 12건 모두 재통과했습니다. 추가 시트 IME/선택/편집·주간 업무·문서 원격 반영 검사는 43건 통과·2건 생략입니다(실제 클립보드 API의 브라우저 제한). 남는 `monthly-calendar.spec.ts:1419` 실패 3건은 변경 전 `6073a7a` 사본에서도 재현했습니다(후속 리뷰에서 로그를 재확인한 실제 기준선 실패는 날짜가 아니라 검색 입력을 빠뜨린 키보드 포커스 기대값이었습니다). WebKit 문서 원격 반영은 최초 5초 대기 실패 1건 뒤 추가 회귀와 수정본 3회 반복에서 통과했으며, 기준선에서도 3회 통과해 원인이 확정되지 않은 간헐 결과로 기록합니다. 스크린샷 27장은 Git 제외 경로 `draft/mobile-screens/`, 상세 명령·결과·직접 확인 절차는 `draft/mobile-support-report.txt`에 남깁니다.

## TLS와 묶음 제목

2026-11-06 서버가 역방향 프록시 없이도 TLS를 직접 종료할 수 있도록 `server/index.mjs`에 `TLS_CERT_FILE`·`TLS_KEY_FILE` 환경 변수를 추가했습니다. 둘 다 지정하면 `node:https`의 `createServer`로 해당 PEM 인증서·개인키를 읽어 기존 Express 앱을 그대로 제공하고, 둘 다 비우면 기존 평문 HTTP(`app.listen`)를 그대로 사용합니다. 하나만 지정하면 시작 로그에 안내를 남기고 `exit(1)`로 거절합니다. 종료 처리·SSE·DB 핸들은 기존 `server`를 그대로 참조해 변경하지 않았습니다. `docs/OPERATIONS.md`의 사내 서버 배치 절과 환경 변수 표, `.env.example`에 선택 항목으로 반영했습니다.

검증: 새 `tests/server-tls.test.mjs`는 자체 서명 인증서(`openssl req -x509 -newkey rsa:2048 -nodes`)로 실제 `server/index.mjs` 자식 프로세스를 띄워 `https://` 응답과 `TLS_CERT_FILE`만 지정했을 때의 거절을 확인하며, 이 저장소의 Windows 개발 장비에서 반복 실행 모두 통과했습니다. 같은 장비에서 `npm run build`·`npm run build:edge`와 변경 파일의 Prettier·`git diff --check`도 통과했습니다. 전체 `npm test`는 이 Windows 장비에서 끝까지 실행하지 못했습니다. 실패한 103건을 모두 확인한 결과 이번 변경과 무관한 이 저장소의 기존 Windows 비호환 원인 세 가지(일부 테스트 픽스처의 `/tmp/...` 경로 하드코딩, `sync-git-askpass` 검사의 `/usr/bin/which` 의존, SIGTERM 처리 검사가 기대하는 POSIX 신호 의미)로만 실패했고 새 TLS 코드와 관련된 실패는 없었습니다. `TEST_PG_BIN`과 Unix 셸이 있는 개발 환경에서 `npm test` 전체 재확인을 권장합니다.

2026-11-06 묶음 보기의 묶음 제목 고정: 연간 업무를 묶음 보기로 볼 때 스크롤해 지나간 묶음의 제목을 열 머리글 바로 아래에 고정하고, 다음 묶음의 제목이 닿으면 위로 밀어낸 뒤 그 제목으로 바꿉니다. 행은 가상 스크롤의 `transform` 위치에 그리므로 행 안의 제목에는 sticky를 쓸 수 없습니다. 그래서 `Grid`의 `PinnedGroupHeading`이 열 머리글 다음에 높이 0의 sticky 줄(`.group-heading-pin`, `top: 32px`, 편집 중인 행보다 위·열 머리글보다 아래인 z-index 11)을 두고, `scrollTop`과 가상 스크롤의 행 위치(`measurementsCache`)로 묶음 첫 행 목록을 이진 탐색해 고정할 묶음과 밀어 올릴 거리만 구합니다. 스크롤 때는 값이 바뀔 때만 이 제목을 `flushSync`로 다시 그리고 표의 행은 다시 그리지 않습니다. 모양은 행의 제목과 같은 `GroupHeading`을 쓰며, 묶음 제목이 제자리에 보이면 겹쳐 그리지 않습니다. 고정한 제목은 클릭을 막지만, 행 끌어 옮기기와 행 번호 끌어 선택은 `elementsFromPoint`로 그 아래의 행을 찾습니다. 방향키·편집 이동(`scrollToRow`)과 실행취소의 위치 이동은 열 머리글과 고정한 제목에 가린 행을 그 아래로 내려 보이고, 묶음의 첫 행은 자기 제목을 머리글 바로 아래에 둡니다. 묶음 보기가 아닐 때도 같은 규칙으로 열 머리글에 가린 행을 내려 보입니다(기존에는 위쪽 행으로 옮기면 행이 머리글 아래에 가려졌습니다). 여러 줄 편집창은 위로 펼칠 때 고정한 제목 아래까지만 펼칩니다. DB·API·동기화는 바꾸지 않았습니다.

검증: `workspace.spec.ts`의 새 검사는 세 묶음(46개 업무)에서 고정·밀어내기·교체, 가로 스크롤, 방향키 이동, 150% 확대와 고정 제목 아래 행에 끌어 놓기, 행 번호 끌어 선택, 묶음 해제를 확인하며 세 브라우저에서 3회씩 통과했습니다. 끌기 대상 찾기나 행 내려 보이기를 되돌리면 실패합니다. `npm test`, `npm run build`·`npm run build:edge`가 통과했습니다. 관련 브라우저 검사 10개 파일(693건)의 실패는 `main`(e5fc2c3)에서도 실패하는 검사(`sheet-format-memo` 530, `workspace` 2592·5095와 항상 있는 꼬리 메모 `<dialog>`를 세는 4469·4493·4519·4950·5823·발표 모드 검사)이거나, 다른 작업의 검사와 동시에 돌린 긴 실행에서만 실패하고 단독으로는 통과한 검사입니다.

## 문서 편집과 리뷰 설정

2026-11-06 외부 사본 꼬리 메모 열람 중 실행 자원 한도(546): 운영 외부에서 사본 꼬리 메모를 큰 창으로 보던 중 `PUT …/memos/…`가 `546 WORKER_RESOURCE_LIMIT`로 실패했습니다. Supabase 함수 로그에서 해당 워커는 시작 2.6초 만에 `CPU Time exceeded`로 종료됐고, 같은 워커가 실시간 연결 재접속·동기화 상태 조회 2건·메모 목록·사본 전체 조회와 이 저장을 동시에 처리하고 있었습니다. 같은 날 오전 CPU 초과 4건이 모두 사본 화면을 연 동안 일어났습니다. 원인은 세 가지였습니다. ① 외부 실시간 채널이 팀 전체 이벤트 커서만 비교해 팀 어디서든 저장이 일어나면 사본·메모 목록·팀 채널이 모두 신호를 보냈고, 화면은 그때마다 사본 전체와 메모 목록을 다시 받았으며 열린 문서 채널은 본문을 다시 읽었습니다. ② 사본 꼬리 메모의 조회·저장·실시간 확인이 팀을 찾거나 상위 기록이 살아 있는지 보려고 2MB 사본 행을 요청마다 2~4번 읽어 풀었습니다. ③ 편집 가능한 상태에서 토글을 펼치면 `<details open>`이 문서 변경으로 저장되어, 보기만 해도 저장 요청이 나갔습니다. 수정: ① `worker/event-scope.mjs`가 저장 이벤트의 `entities`로 채널별 해당 여부를 판단하고, `worker/events.mjs`는 팀별 이벤트를 폴링당 한 번 읽어 해당 없는 채널에 프레임을 보내지 않으며 문서 채널은 해당 이벤트가 있을 때만 본문을 읽습니다. 이름이 없는 이벤트·삭제된 커서·읽기 한도 초과는 이전처럼 모든 채널에 전달합니다. 셀 채널(`readEvents`)도 문서·일정·태그·사본만 바뀐 이벤트에서는 스냅샷 복구를 하지 않습니다(사내의 `Document-only commits must not force … full task snapshots`와 같은 기준). ② `DataSession.alive`·`RequestContext.locateTeam`이 payload 없이 존재만 확인하고, 사본 꼬리 메모의 팀 확인·상위 확인, 저장 전 팀 확인(`mutationTeam`), 사본 조회·이름 변경·편집과 문서 일괄 조회의 팀 확인이 이를 씁니다(사본에는 `deletedAt`이 없어 결과가 같음). 사본 행 문서는 행 존재 확인을 위해 그대로 사본을 읽습니다. ③ 토글 화살표는 읽기 전용과 같이 화면에서만 접고 펼칩니다. 표시 상태는 ProseMirror decoration(`data-view`)으로 두어 편집 중에도 유지되고 문서·저장 형식은 바뀌지 않습니다. 제목 줄 Enter도 문서의 `open`을 바꾸지 않고 화면에서 펼칩니다. 로컬 측정(개발 스냅샷 업무 439건, 사본 2.1MB, 운영 메모 본문 56KB): 메모 조회 CPU 40ms→4ms, 메모 목록 38ms→4ms, 메모 문서 실시간 확인 57ms→6ms, 메모 저장 약 90ms→약 40ms, 사본 조회 90ms→80ms. 검증: `tests/edge-stream-scope.test.mjs`(채널 판정, 실제 PostgreSQL 외부 라우트에서 업무 문서·메모·사본 이름 변경·동기화 이벤트별 프레임, 메모 저장 중 사본 행 미조회, 셀 채널 유지·복구)는 수정 전 코드에서 실패하고 수정 후 통과합니다. 브라우저 `document-editor-blocks.spec.ts`의 토글 검사는 접어도 저장 요청이 없고 다른 편집 중에도 접힘이 유지되는지 확인합니다. DB 스키마·저장 형식 변경은 없습니다.

2026-11-05 닫는 태그가 없는 토글과 열 개수가 다른 표의 리치 편집: `<details>`·`<summary>`는 있지만 `</details>`가 없는 문서는 HTML 보호 검사에서 원문 모드로 전환되었습니다. 한 열짜리 표에 일부 두 열짜리 행이 섞이면 태그를 보완해도 왕복 검사에서 다시 원문 모드가 되었습니다. `DocumentToggle`은 지원하는 시작·요약 태그를 같은 컨테이너 끝까지 묶고 중첩 토글을 안쪽부터 닫습니다. `RichMarkdownEditor`의 `remarkTableShape`는 가장 긴 행에 맞춰 빈 셀·정렬 슬롯을 채우며 기존 셀·링크·정렬은 보존합니다. 기존 remark 파이프라인을 확장하므로 초기 열기·원격 반영·Markdown 붙여넣기에 같이 적용되고, 안전성·왕복 검사는 유지됩니다. 열기·모드 전환에는 저장 요청이 없고 실제 편집 때만 기존 Markdown 직렬화기로 닫는 태그와 직사각형 표를 저장합니다. 지원하지 않는 속성·HTML·불완전한 요약 태그는 원문으로 보존합니다. DB·저장 형식 변경은 없습니다. 회귀 검사는 합성 문서로 두 원인의 수정 전 실패를 확인했으며, 표·링크·본문 보존, 열람·모드 전환 시 원문·revision·저장 요청 불변, 저장 후 재열기, 중첩 토글·코드 속 태그, 열 개수가 다른 표 붙여넣기의 정렬과 추가 셀 보존을 확인합니다. 검증: `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 649건이 실패·skip 없이 통과했고 `npm run build`·`npm run build:edge`·Prettier·`git diff --check`가 통과했습니다. `document-editor-blocks`·`task-documents`·`document-sync`의 Chromium·Firefox·WebKit 검사 237건이 통과했고, Chromium 전용 IME·실제 클립보드·SharedWorker 종료 검사 6건은 Firefox·WebKit에서 기존 설정에 따라 skip되었습니다.

2026-11-05 Mermaid 다이어그램: 공통 `RichMarkdownEditor`의 기존 `code_block`에 `DocumentCodeBlockView`를 연결했습니다. 언어가 `mermaid`이면 다이어그램을 표시하고 선택·포커스 중에는 기존 ProseMirror 코드 편집과 미리보기를 함께 제공합니다. 원문·저장·복사 형식은 일반 Mermaid 펜스이며 기존 자동 저장·실행취소·원격 변경 병합을 사용합니다. WebKit이 여러 줄 네이티브 입력을 여러 `pre`로 나누는 경우에는 `beforeinput`의 실제 입력 범위를 한 번의 텍스트 트랜잭션으로 적용해 줄 누락을 방지합니다. `/mermaid` 메뉴는 기존 코드 블록 명령으로 예시를 넣습니다. Mermaid 12.3.0은 첫 블록에서만 동적 import하고 입력은 250ms 디바운스하며, 전역 테마 설정과 렌더링을 직렬화합니다. `securityLevel: strict`·SVG 텍스트 레이블을 고정하고 Mermaid가 정화한 SVG만 DOMParser로 읽어 넣으며 콜백을 연결하지 않습니다. 문법 오류는 블록 안의 오류와 원문으로 표시하고 임시 렌더 컨테이너는 성공·실패 모두 정리하며, 폐기된 블록의 늦은 결과는 무시합니다. 큰 다이어그램은 블록 안에서 가로 스크롤하고 캘린더 밝기 변경에 따라 다시 그립니다. 업무 상세·문서 브라우저의 원본/사본, 일정 상세, 원본/사본 꼬리 메모와 링크로 연 메모, 발표·읽기 전용 보기가 같은 `DocumentEditor → RichMarkdownEditor` 경로를 사용합니다. 서버·DB·API·동기화 payload·CSP는 변경하지 않았습니다. 잠금 파일의 기존 패키지 항목은 모두 동일하며 Mermaid를 포함한 새 패키지 111개만 추가했고 `npm run licenses`로 고지 파일을 갱신했습니다.

검증: `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 최종 649건이 실패·skip 없이 통과했고 `npm run build`·`npm run build:edge`·Prettier·`git diff --check`가 통과했습니다. 전체 API 첫 실행의 계정 연결 거절 검사(`team-site.test.mjs:474`, 403 대신 409)는 현재·기준 코드의 해당 파일 재실행 각각 6건과 전체 재실행에서 통과했습니다. `document-mermaid`·`task-documents`·`report-editing`·`report-feedback`·`sheet-format-memo`·`document-sync`를 E2E 포트 4343에서 세 브라우저로 실행해 306건 통과·9건 기존 실패·6건 조건부 제외였습니다. 새 Mermaid 검사 21건은 모두 통과하며 SVG 표시, 소스 수정·실행취소·복사·펜스 저장·원문 모드, 동시 변경 병합, 발표/메모 읽기 전용, 일정 다크 테마, 오류 복구·임시 DOM 정리·지연 로딩·가로 스크롤·strict 클릭 차단을 확인했습니다. 실제 CSP 서버에서 콘솔과 securitypolicyviolation 이벤트 모두 위반 0건입니다. 기존 실패 9건은 기준 `6073a7a` 복사본에서도 동일하게 재현했습니다(`report-feedback:504` 마지막 문서 삭제 후 입력창 3건, `sheet-format-memo:530` 원본/사본 발표 복귀 커서 6건). 제외 6건은 Firefox·WebKit의 Chromium 전용 IME·실제 클립보드·SharedWorker 강제 종료 검사입니다. Vite 진입 JS는 936.61→936.06kB(gzip 288.48→288.26kB), 정적 런타임을 포함한 초기 JS는 936,612→937,169바이트(+557바이트, 약 0.06%)입니다. 리치 편집기 지연 청크는 515.90→520.77kB이고 Mermaid 본체 84.54kB·ELK 1,499.04kB 등은 별도 지연 청크입니다. Edge 산출물은 의존성 경로 표기를 정규화하면 기준 코드와 동일하며 Mermaid가 포함되지 않습니다. 상세 로그·화면·사용처 목록은 로컬 `docs/validation/mermaid-20261105.md`에 있습니다.

2026-11-05 Mermaid 리뷰 반영: 동적 import 실패는 소스 문법 오류와 구분하여 “다이어그램 도구를 불러오지 못했습니다. 새로고침해 주세요.”를 표시합니다. 앱은 실패한 import Promise를 캐시하지 않고 직렬 렌더 큐의 거절도 해제합니다. 문법 오류에는 Mermaid 메시지의 첫 줄만 최대 200자로 잘라 한국어 안내 아래에 `textContent`로 표시하며 HTML로 해석하지 않습니다. 슬래시 메뉴의 다이어그램 아이콘은 코드 블록과 구분되는 `Workflow`로 바꿨습니다. `document-mermaid`에 청크 HTTP 404와 소스 저장 보존, 오류 위치·길이 제한·HTML 비실행 검사를 추가했습니다. 테스트의 직접 DOM 선택은 `selectionchange`를 전달하고 선택 문자열을 확인한 뒤 입력하여 ProseMirror의 지연 포커스 처리와 경합하지 않게 했습니다.

리뷰 검증: 수정 전 구현에서 강화한 Chromium 검사 3건이 모두 실패하는 것을 확인했고, 수정 후 `E2E_PORT=4343 npx playwright test document-mermaid.spec.ts`는 Chromium·Firefox·WebKit 각각 9건, 총 27건이 실패·제외 없이 통과했습니다(CSP 위반 0건). `npm run build`·변경 TypeScript 파일 Prettier·`git diff --check`도 통과했습니다. 진입 JS는 936.06kB(gzip 288.26kB)로 유지되고 리치 편집기는 521.37kB, Mermaid 본체는 84.63kB의 지연 청크입니다. 추가 확인에서 WebKit은 실패한 동일 URL의 `modulepreload`를 새로고침 뒤에도 재사용하는 경우가 있었으며 앱을 제외한 최소 재현에서도 같았습니다. 앱의 실패 Promise 캐시와 구분하며, 실제 새 해시가 배포된 뒤의 복구는 운영 배포에서 별도 확인할 사항입니다. 이번 검사는 불러오기 오류 구분과 원문 보존을 보장하며 동일 URL 실패의 새로고침 복구를 보장하지 않습니다.

2026-11-05 리치 문서의 Tab·외부 링크 제목·자동 서식 입력(11-06 최종 검증): `DocumentInputRules`는 기존 Milkdown commonmark/gfm 입력 규칙을 재사용하면서 빈 문단의 `[ ]`·`[]`·`[x]`, 코드 울타리 끝의 Enter를 지원하고 코드·인라인 코드·표 셀에서 블록 변환을 막습니다. 기존 trailing 플러그인의 끝 빈 문단 추가로 실행취소 정보가 지워지던 흐름과 제목 Backspace 우선순위를 보완해 변환 직후 Backspace·⌘/Ctrl+Z로 기호를 복원합니다. 편집 중 Tab·Shift+Tab은 목록과 표의 기존 명령을 쓰고 나머지 블록에서는 포커스를 유지하며, 코드 블록(Mermaid 포함)의 Tab은 두 칸 공백, Shift+Tab은 그대로 둡니다. 메뉴 처리를 우선한 뒤 Esc로 편집기 포커스를 해제하고 읽기 전용에서는 브라우저의 Tab 이동을 유지합니다. `DocumentLinkTitle`은 주소만 붙일 때 즉시 링크를 넣고 위치를 추적해 수정·삭제되지 않은 주소만 제목으로 바꾸며 제목 변경의 실행취소를 분리합니다. 선택 글자는 링크만 적용하고 내부 문서 링크·코드·원문 흐름을 유지합니다. Node·Edge의 `GET /api/link-title`은 로그인·기존 요청 헤더와 사용자별 인스턴스당 분당 20회 제한을 적용합니다. 공통 `shared/link-title.mjs`에서 기본 포트·계정 정보·DNS의 모든 IP·매 리다이렉트를 검사하며 5초·3회 이동·HTML 앞 256KiB·제목 200자로 제한합니다. 기본 사설망 차단과 `GRAEBOARD_LINK_TITLE_PRIVATE_HOSTS`의 명시적 호스트 허용은 양쪽에 동일하게 적용하고 루프백·링크로컬·메타데이터·IPv6 매핑은 허용하지 않습니다. Deno의 node:https 호환 계층 대신 `edge/link-title.mjs`가 검사한 IP에 연결한 뒤 원래 호스트로 TLS를 검증하며, 실제 Deno 2.5.6의 공개 HTTPS와 로컬 chunked 응답으로 확인했습니다. DB·저장 형식·동기화 payload 변경은 없습니다. 검증: `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 656건 실패·skip 없이 통과, 최종 보안 보강 뒤 관련 서버 검사 9건 통과, `npm run build`·`npm run build:edge`·Prettier·`git diff --check` 통과입니다. `E2E_PORT=4345`로 새 입력 검사 60건과 기존 task-documents·document-editor-blocks·report-editing·document-links·document-sync 검사 312건을 Chromium·Firefox·WebKit에서 확인했습니다. 재실행을 포함한 고유 검사 366건이 통과했고 Chromium 전용 IME·클립보드·SharedWorker 검사 6건은 기존 설정대로 skip되었습니다. 최초 새 검사에서 드러난 브라우저별 Home 동작·읽기 전용 대화상자의 네이티브 Tab 대상 차이는 명시적 커서·다음 포커스 대상으로 보정했습니다. 기존 WebKit의 저장 재시도 버튼·표 셀 초기 커서 두 실패는 기존 테스트를 고치지 않고 관련 5건을 재실행해 모두 통과했습니다. 최종 검토에서 코드 울타리 중간 커서의 Enter가 변환되지 않도록 경계를 보강했고, 코드 Tab·읽기 전용 Tab·체크리스트·울타리 Enter의 추가·복원·중간 커서 제외를 세 브라우저의 관련 6건으로 다시 확인했습니다. 배포된 Supabase 환경은 별도 배포 검증이 필요하며, 요청 수 제한은 분산 인스턴스 간 합산이 아닌 런타임 인스턴스 단위입니다.

2026-11-06 리치 문서 입력 감독 리뷰 반영: `RichMarkdownEditor`에 기본값 true인 `linkTitles?: boolean`을 추가했습니다. `false`이면 붙인 주소 링크는 유지하고 제목 조회 요청과 대기 범위 등록은 생략합니다. 기존 호출부의 기본 동작을 유지하며, 브라우저에만 저장하는 문서의 호출부에서는 이 속성을 false로 넘길 수 있습니다. 실제 편집기를 해당 속성으로 렌더링하는 테스트 전용 fixture를 추가해 비공개 URL의 요청 0건과 속성 생략 시 제목 조회를 같은 검사에서 확인합니다. Node·Edge의 제목 응답 디코딩은 공통 `decodeLinkTitleHtml`을 사용하며 BOM(UTF-8/UTF-16LE/UTF-16BE) → 지원되는 헤더 charset → 앞 1024바이트 안의 완전한 meta charset/http-equiv 순으로 선택하고 기존 UTF-8 기본값을 유지합니다. 헤더와 BOM의 우선순위, EUC-KR meta/legacy 선언, 잘못된 헤더·주석·범위 밖 meta를 실제 HTTP 및 Edge 전송 경로에서 검증합니다. 두 지적은 각각 수정 전 제목 깨짐과 false 속성을 무시한 제목 조회 실패를 먼저 재현했습니다. Esc는 `origin/main` 0213ea9의 실제 편집기와 공통 Modal을 조립해 세 브라우저로 비교했습니다. 기존에는 ProseMirror가 편집기 안의 Esc 기본 동작을 막아 창이 닫히지 않았고, 현재는 첫 Esc로 포커스를 풀고 두 번째 Esc로 창을 닫습니다. USER_GUIDE에 현재 흐름을 명시했고 Esc 처리 코드는 추가 변경하지 않았습니다. 검증: `node --test tests/link-title.test.mjs` 8건, `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin node --test tests/team-site.test.mjs` 6건, `E2E_PORT=4345 npx playwright test tests/browser/document-input.spec.ts` 세 브라우저 63건이 실패·skip 없이 통과했습니다. `npm run build`·`npm run build:edge`·Prettier·`git diff --check`가 통과했고 실제 Deno 2.5.6 로컬 HTTP에서도 두 EUC-KR meta 형식의 한글 제목을 확인했습니다. DB·저장 형식·동기화 payload 변경은 없고 커밋·push·PR은 하지 않았습니다. 시크릿 캘린더 브랜치의 호출부에 `linkTitles={false}`를 연결하는 것은 감독이 병합 시 반영합니다.

2026-11-06 리치 문서 툴바 정리: 툴바에 **인용**·**코드 블록** 아이콘과 분할 버튼 두 개를 추가했습니다. 새 `DocumentToolMenu`는 기본 동작 버튼 옆에 작은 화살표를 두고 기존 `usePopover`로 메뉴를 띄웁니다. **토글** 버튼은 토글로 바꾸고 화살표 메뉴(**토글 제목 선택**)에서 토글 제목 1~3을 고릅니다. **표 삽입** 버튼은 3×3 표를 넣고 화살표 메뉴(**표 행·열 편집**)에서 아래에 행 추가·오른쪽에 열 추가·행 삭제·열 삭제·표 삭제를 고르며, 기존 텍스트 버튼 다섯 개를 대신합니다. 메뉴 동작은 기존 `setBlock`·`removeFromTable`·Milkdown 명령을 그대로 호출하고 활성 조건(`inTable`·`canDeleteRow`)도 같습니다. 마우스로 연 메뉴는 편집기 포커스와 커서를 유지하고(`usePopover`에 `focusOnOpen` 인자 추가, 기본값은 기존 동작), 키보드(Enter·Space·아래 방향키)로 열면 첫 활성 항목으로 들어가 방향키·Home·End로 이동합니다. Esc는 메뉴만 닫습니다. 원문/리치 전환 토글은 편집 중이면 툴바 맨 오른쪽(실행취소·재실행 다음)에 둡니다. Markdown 원문에서도 같은 자리에 저장 상태와 토글만 있는 툴바(`문서 도구`)를 보여 토글 위치가 바뀌지 않습니다. 읽기 전용·편집기 오류·불러오기 실패·모바일 폭에서는 툴바가 없으므로 기존처럼 호스트의 `controlsTarget`에 둡니다. 비어 있는 `.document-mode-bar`(일정 상세·꼬리 메모 전체 페이지·시크릿 일정)는 숨기고 툴바를 맨 위에 고정합니다. 토글이 다른 모드의 툴바로 옮겨 가므로 토글에 포커스가 있었으면 전환 직후 새 토글의 눌린 버튼에 포커스를 돌려주며, 리치 편집기를 불러오는 동안(inert)에는 다음 프레임에 다른 곳으로 포커스가 가지 않았을 때만 다시 시도합니다. 리베이스로 시크릿 캘린더가 함께 들어와 `DocumentEditor`가 브라우저 저장 문서(`storage`)에는 `linkTitles={false}`를 넘깁니다(`documentLinks`와 같은 조건). DB·저장 형식·API 변경은 없습니다. 토글의 현재 모드가 흰 바탕·회색 눌림 표시라 반대로 읽힌다는 의견이 있어, 현재 모드는 날짜 선택처럼 `--accent` 바탕·흰 아이콘(마우스·포커스 시 `--accent-strong`), 다른 모드는 바탕 없이 흐린 아이콘으로 바꿨습니다. 캘린더 다크 테마는 같은 바탕에 `--calendar-on-orange` 아이콘을 씁니다. Mermaid가 추가된 뒤 갱신되지 않았던 `/` 메뉴 항목 수 검사(16→17)도 고쳤습니다. 검증: `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 659건 통과, `npm run build`·`npm run build:edge`·Prettier·`git diff --check` 통과. `E2E_PORT=4345`로 task-documents·document-input·document-editor-blocks·document-block-handle·document-mermaid·document-links·document-sync·report-editing·report-feedback·sheet-format-memo·secret-calendar·calendar-improvements·annual-memos·mobile·color-picker를 세 브라우저로 실행해 655건 통과·14건 조건부 제외·21건 실패였습니다. 실패 중 9건은 main에서도 실패하는 `report-feedback:504`(3)·`sheet-format-memo:530`(6)이고, 나머지 12건(document-input 코드 블록 Tab, WebKit report-editing 사본 6건, 사본 문서 개수, 사본 서식 패턴)은 43분 연속 실행 중의 시간 초과·지연으로 단독 재실행에서 모두 통과했습니다(document-input 42건, report-editing 9건, 나머지 6건). 새 검사는 툴바 인용·코드 블록·토글·토글 제목 메뉴(마우스는 커서 유지, 키보드 방향키·Esc)와 표 메뉴의 행·열 추가·삭제, 리치·원문 모드에서 같은 위치의 토글과 키보드 포커스 유지를 확인합니다.

2026-11-06 CodeRabbit PR 리뷰: GitHub 앱 CodeRabbit을 이 저장소에 연결했습니다(공개 저장소 무료). 저장소 루트의 `.coderabbit.yaml`이 리뷰를 한국어(`ko-KR`)·`chill` 강도로 설정하고, 자동 생성 파일(`package-lock.json`, `docs/THIRD_PARTY_NOTICES.*`)과 `assets/`는 리뷰에서 뺍니다. `server/`에는 DB·저장 형식 변경을, `edge/`·`worker/`에는 사내 서버와의 동작 차이를 지적하도록 경로별 지침을 줍니다. 자동 리뷰 대상은 기본 브랜치(`main`) 대상 PR뿐이라 `main` → `release` PR은 다시 리뷰하지 않습니다. 다만 무료 오픈소스 이용은 저장소 별이 10개 미만이면 자동 리뷰를 건너뛰므로, PR 댓글에 `@coderabbitai review`를 남기거나 CodeRabbit 안내 댓글의 **Trigger review**를 눌러 리뷰를 요청합니다. 설정은 공식 schema(`schema.v2.json`)로 검증했고, 이 설정을 추가한 PR에서 수동 요청으로 한국어 리뷰가 실행되는 것을 확인했습니다. 코드·DB 변경은 없습니다.

2026-11-06 문서 전체 페이지 새 탭: 업무 상세(원본·사본), 캘린더 일정 상세, 꼬리 메모 카드(원본·사본)와 링크로 연 메모의 **문서 전체 페이지로 보기** 버튼을 `DocumentFullPageButton` 하나로 묶었습니다. 그냥 클릭은 이전처럼 지금 창을 전체 페이지로 바꿉니다. ⌘/Ctrl+클릭과 가운데 클릭(`auxclick`의 1번 버튼)은 지금 창을 그대로 두고 같은 문서의 `/links/…?view=full`을 기존 링크와 같은 `window.open(…, "_blank", "noopener,noreferrer")`로 엽니다. 팝업 차단을 피하려고 클릭 처리 안에서 빈 탭을 먼저 열고(`opener`는 바로 끊음), 각 창의 기존 저장 경로가 끝난 뒤 그 탭을 문서 주소로 옮깁니다(CodeRabbit 리뷰 반영). 업무 상세는 `TaskDetailHandle.flush`, 일정 상세는 닫기·삭제와 같은 제목·기간·문서 저장(`flush`로 묶음), 메모는 그 메모의 `DocumentHandle.flush`입니다. 창은 닫지 않습니다. 저장이 끝난 뒤 새 탭이 문서를 읽으므로 저장이 느려도 방금 입력한 내용이 보이고, 저장이 거절되면(한글 조합·이미지 업로드 중, 저장 실패) 닫기 버튼이 기다리는 것과 같이 빈 탭을 닫고 지금 창에 입력과 오류를 남깁니다. 가운데 누름은 자동 스크롤을 막습니다. `Workspace`는 `/links/…` 주소를 `/`로 바꾸기 전에 `view=full`을 한 번 읽어 `DocumentLinkPanel`의 `fullPage`로, 다시 `RowPanel`·`CalendarEntryPanel`의 `initialFullPage`로 넘깁니다. 메모는 원래 전체 페이지로 열립니다. 저장·복사하는 링크에는 이 표시를 붙이지 않고, 붙여넣은 주소에 query가 있으면 문서 링크로 보지 않는 `documentLinkTarget()` 규칙도 그대로입니다. 내부 서버의 `/{*path}` 화면 대체 경로와 외부 gateway의 `single-page-application` 설정은 query와 관계없이 `index.html`을 줍니다. 버튼 이름(aria-label)은 그대로 두어 기존 검사·화면 낭독기와 맞추고, 툴팁만 서식 복사 버튼과 같은 괄호 형식의 **문서 전체 페이지로 보기 (⌘/Ctrl+클릭: 새 탭)**으로 바꿨습니다. 전체 페이지 상태의 **전체 페이지 닫기**는 짧게 둡니다. 링크 경로가 없는 시크릿 일정의 버튼은 바꾸지 않았고, 700px 이하 화면은 이 버튼을 숨기고 늘 전체 페이지라 동작이 같습니다. DB·API·저장 형식·동기화 payload는 바꾸지 않았습니다. 검증: `tests/browser/document-links.spec.ts`에 두 흐름을 추가했습니다. 업무 상세·일정 상세에서 ⌘/Ctrl+클릭, 꼬리 메모 카드에서 가운데 클릭과 전체 페이지 상태의 ⌘/Ctrl+클릭, 사본 업무 상세를 확인합니다. 새 탭은 처음부터 전체 페이지이고 주소가 `/`(일정은 `/calendar`)로 정리되며, 방금 입력한 문서·일정 제목이 보입니다. 지금 창은 전체 페이지로 바뀌지 않고, 툴팁 문구와 그냥 클릭의 전환도 확인합니다. 저장을 빼면 일정 제목 검사가 실패하는 것을 확인했습니다. 리뷰 반영 후 문서 저장을 800ms 늦춰도 새 탭의 조회가 저장 완료 뒤에 일어나는지, 저장이 500으로 실패하면 새 탭이 닫히고 지금 창에 오류와 입력이 남는지 확인하는 검사를 더해 `document-links.spec.ts` 세 브라우저 51건이 통과했습니다. `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 661건, `npm run build`·`npm run build:edge`·Prettier가 통과했습니다. `document-links`·`task-documents`·`sheet-format-memo`·`workspace-improvements`·`mobile`·`calendar-tags`·`secret-calendar`·`annual-memos`를 세 브라우저에서 실행한 결과 501건 중 478건 통과, 14건 건너뜀, 9건 실패였습니다. 실패 중 6건은 main에서도 실패하는 `sheet-format-memo.spec.ts:530`입니다. 나머지 3건(`task-documents.spec.ts:2190` 사본 Firefox·WebKit, `sheet-format-memo.spec.ts:244` WebKit)은 따로 다시 실행하자 모두 통과했습니다. `workspace.spec.ts`의 업무 상세 검사(6408행)도 세 브라우저에서 통과했습니다.

2026-11-06 리치 문서 이미지 편집: 사용자 의견 네 가지를 Chromium·Firefox·WebKit에서 먼저 재현했습니다. ① 이미지를 누르면 이미 그 이미지만 선택(`NodeSelection`)되었지만, 선택 표시(`ProseMirror-selectednode`의 연한 파란 2px)가 마우스를 올렸을 때의 1px 테두리(`.document-image:hover`)에 덮여 선택한 것과 올려 둔 것이 같아 보였습니다. 선택한 이미지는 마우스가 위에 있어도 강조색(`--accent`) 2px 테두리로 보입니다. 선택한 이미지를 복사하면 일반 텍스트가 비어 있었으므로(`clipboardMarkdown`이 인라인 노드만 있는 범위로 문서를 만들지 못함) 그 줄로 감싸 `![설명](주소)`를 씁니다. ② Chromium은 이미지(편집할 수 없는 인라인 요소) 바로 앞뒤에 커서를 그리지 않고 WebKit은 이미지 높이의 커서를 그립니다(Firefox headless는 화면 캡처에 커서를 그리지 않아 확인하지 못했습니다). `DocumentImageView`의 `imageCaret` 플러그인은 빈 커서 옆 이미지에 `data-caret="before|after"` 장식만 달고, CSS가 그쪽 가장자리에 이미지 높이의 2px 깜박이는 커서를 그리며 그동안 브라우저 커서는 `caret-color: transparent`로 숨깁니다. 편집 DOM에 위젯을 넣지 않아 한글 조합 위치가 바뀌지 않습니다. 방향키는 기존처럼 이미지를 먼저 선택하고 한 번 더 누르면 반대편으로 넘어갑니다. ③ 블록 손잡이는 이미지 문단에도 첫 줄(이미지 위쪽)에 나타났지만, 화면보다 긴 이미지의 위쪽이 스크롤로 가려지면 손잡이도 화면 밖(측정 y=-624)에 놓였습니다. `place()`는 첫 줄의 위가 고정 툴바 아래로 가려지면 손잡이를 보이는 부분의 맨 위에 둡니다. 보통 높이의 줄은 그대로입니다. ④ 이미지를 직접 끌어 글자 사이에 놓으면 이미 그 자리에 들어갔지만 놓일 위치가 보이지 않았습니다. ProseMirror `dropcursor`(`@milkdown/kit/prose/dropcursor`)를 `document-drop-cursor`(강조색 2px)로 연결했습니다. 표시 위치와 실제 드롭이 같은 계산(`posAtCoords`+`dropPoint`)을 쓰고 이동은 한 트랜잭션이라 실행취소 한 번으로 되돌립니다. Milkdown `cursor` 플러그인은 이미지도 블록 사이에만 놓고 gap cursor를 함께 켜므로 쓰지 않았습니다. 블록 손잡이 끌기(포인터 이벤트)와는 겹치지 않습니다. 저장 형식·DB·API·동기화는 바꾸지 않았습니다. 그대로 둔 기존 동작: 혼자 있던 이미지를 다른 줄로 옮기면 빈 줄이 남아 `<br />`로 저장되고, HTML로 붙여 넣은 이미지는 Milkdown `parseDOM`이 설명을 제목으로도 넣으며, Firefox·WebKit의 Home 키는 혼자 있는 이미지 앞으로 가지 않습니다(←로는 갑니다). 검증: `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 661건 통과, `npm run build`·`npm run build:edge`·Prettier·`git diff --check` 통과. `E2E_PORT=4362`로 document-block-handle·task-documents·document-editor-blocks·document-input을 세 브라우저로 실행해 318건 통과·6건 조건부 제외(Firefox·WebKit의 Chromium 전용 3건씩)·실패 0건이었습니다. 새 검사(`document-editor-blocks`의 이미지 선택·삭제·복사·잘라내기·양옆 커서와 끌어 놓기·실행취소, `document-block-handle`의 긴 이미지 손잡이 위치와 끌기)는 수정 전 코드에서 각각 선택 테두리 색·놓을 위치 표시·손잡이 위치에서 실패하는 것을 확인했습니다.

2026-11-07 이미지 뒤 한글 조합: CodeRabbit이 이미지 옆 IME 조합 검사를 제안해 Chromium CDP(`Input.imeSetComposition`)로 확인하니, 문단 끝 이미지 바로 뒤에서 조합을 시작하면 `ㅎ→하→한`이 `ㅎ한`으로 남았습니다. `origin/main`에서도 같고(일반 글자 뒤는 정상), 커서 표시(`imageCaret`)와는 무관합니다. 원인은 ProseMirror가 Chromium·Safari에서 끝의 편집 불가 인라인 노드 뒤에 두는 `IMG.ProseMirror-separator`와 `BR.ProseMirror-trailingBreak`를 첫 글자가 들어올 때 지우고, Chromium은 조합 중인 글자 옆 DOM이 바뀌면 조합을 확정하기 때문입니다. DOM에서 미리 떼면 ProseMirror가 곧바로 되살려 소용없었습니다. `imageComposition` 플러그인은 이 구분 노드가 있는 상황(문단 끝 이미지 바로 뒤의 빈 커서)에서 `compositionstart` 때 폭 없는 공백(U+200B)을 실행취소 기록 없이 먼저 넣어 조합이 글자 뒤에서 시작되게 하고, `compositionend` 뒤 다음 작업에서 지웁니다. 저장은 조합 중에 하지 않고, 편집기가 넘기는 Markdown(세션 초안 포함)은 `withoutImageSpacer`로 추적 중인 공백을 뺀 문서에서 만들므로, 조합 도중 탭이 닫혀도 복원된 초안에 남지 않습니다(CodeRabbit 재리뷰 반영). 사용자가 직접 입력한 U+200B는 그대로입니다. 이어서 CodeRabbit이 조합 전에 시작한 저장이 조합 중 409 충돌로 끝나면 `mergeRemote`가 바로 원격 내용을 반영해 조합(과 공백)을 깨뜨린다고 지적했습니다. 다른 원격 변경(`receiveRemote`)은 조합 중 `pendingRemote`로 미루는데 저장 충돌 경로만 즉시 병합하던 기존 문제라, 조합 중이면 충돌 문서도 `receiveRemote`로 미뤄 조합이 끝날 때(`drainRemote`) 병합하고 다시 저장합니다. 이미지 뒤 조합 중에 다른 탭이 가운데 줄을 고쳐 보류된 저장이 충돌하는 Chromium 검사가 조합 유지, 끝난 뒤 병합·재저장을 확인하며 이 보완을 되돌리면 실패합니다. 새 Chromium 검사는 조합 중 기본 커서 표시·이미지 DOM 유지·세션 초안에 공백 없음, 조합 뒤 공백 제거와 저장 결과(`![단독](…)한글`)를 확인하며, 초안 검사는 직렬화 보완을 되돌리면 실패합니다. 같은 실행에서 `document-input.spec.ts`의 "코드 블록 Tab은 2칸이고…"가 흔들렸는데 `origin/main`에서도 4회 중 2회 실패하는 기존 문제입니다.

2026-11-06 리치 문서 목차: 원문/리치 토글 바로 오른쪽, 맨 오른쪽에 **목차** 버튼(`DocumentTocToggle`)을 두었습니다. 편집 중에는 툴바 오른쪽 끝, 읽기 전용·모바일에서는 토글이 있던 자리(업무 상세 탭 줄, 일정·메모 전체 페이지의 본문 위 줄, 메모 카드 제목 줄)에 놓이며 원문 모드에서는 숨깁니다. 원문 모드에서는 목차 버튼 자리를 보이지 않게(`data-reserved`, `visibility: hidden`, 접근성 트리 제외) 남겨 토글이 두 모드에서 같은 자리에 있습니다. 이 규칙을 확인하는 `task-documents.spec.ts`의 두 검사는 "토글 바로 오른쪽에 목차 버튼이 툴바 끝에 있다"로 바꿨습니다. 열림 여부는 `DocumentEditor`가 편집기마다 따로 들고 저장하지 않습니다. 처음 만든 H1~H5 수준 거르기는 사용자 의견에 따라 뺐고, 목차 머리줄에는 제목과 닫기(X)만 둡니다. 목차는 ProseMirror 문서가 바뀔 때만 제목(토글 제목·토글 안 제목 포함)을 다시 모으고 글자 안으로는 내려가지 않습니다. 제목을 누르면 가장 가까운 스크롤 영역(업무·일정 상세, 문서 브라우저, 메모 카드·전체 페이지)을 고정된 탭 줄·모드 줄·툴바 아래로 스크롤하고, 편집 중이면 커서를 제목 앞에 둡니다. 접힌 토글 안의 제목은 기존 `foldToggle`로 내 화면에서만 펼치므로 저장이 일어나지 않습니다. 스크롤하면 맨 위 제목을 강조합니다. 편집기 폭이 640px 이상이면 240px 목차를 본문 옆에 두고 그보다 좁으면 본문 폭은 그대로 둔 채 오른쪽 끝을 덮습니다. 700px 이하에서는 본문 위 모드 줄을 목차 버튼이 있을 때만 보여 주므로 `mobile.spec.ts`의 해당 기대값을 바꿨습니다. 블록 손잡이·여백 드래그 선택은 목차 위에서 시작하지 않고, 어두운 캘린더 테마의 배경도 맞췄습니다. Markdown·저장 형식·API·동기화는 바꾸지 않았습니다. 검증: `npm test` 661건, `npm run build`·`npm run build:edge`·변경 파일 Prettier가 통과했고, `E2E_PORT=4364`에서 새 `document-toc.spec.ts`(4건)와 `task-documents`·`document-editor-blocks`·`document-block-handle`·`annual-memos`·`document-browser`·`mobile` 검사가 Chromium 129건, Firefox 123건, WebKit 124건 모두 통과했습니다(브라우저별 기존 skip 제외, 실패 0).

2026-11-07 문서 제목 크기: 목차를 확인하던 사용자가 메모의 제목 3(h3)이 본문보다 작다고 알려 왔습니다. 앱 화면용 전역 `h3 { font-size: 13px }`가 업무 상세 밖(메모·일정·문서 브라우저·시크릿)의 문서 h3에 적용되고, h5·h6은 브라우저 기본값(약 12px·10px)이었기 때문입니다. `.document-prose`에 h3 17px·h4 16px·h5/h6 15px(모두 600)를 두어 본문(15px)보다 작지 않게 했고, 업무 상세의 h1 28px·h2 23px·h3 19px와 다른 곳의 h1·h2는 그대로입니다. `document-toc.spec.ts`의 메모 카드 검사가 본문 이상·상위 수준 이상 크기를 확인하며 수정 전에는 h3 13px로 실패합니다.

2026-11-07 문서 다운로드: 문서마다 툴바 맨 오른쪽에서 두 번째, 목차 버튼 바로 왼쪽에 **다운로드** 버튼을 두었습니다. `DocumentToolMenu`에 주 동작 없이 버튼 자체가 메뉴를 여는 형태를 더해 표 삽입·토글 메뉴와 같은 팝업·키보드 이동·Esc 처리를 공유하며, 키보드로 고른 뒤에는 초점이 버튼으로 돌아옵니다. 편집 중에는 툴바, 읽기 전용·모바일에서는 목차와 같은 줄(업무 상세 탭 줄, 일정·메모의 본문 위 줄)에 놓이고 원문 모드에서도 같은 자리를 지킵니다. 700px 이하에서 본문 위 줄을 숨기는 규칙은 다운로드 버튼이 있으면 줄을 남깁니다. 메뉴는 **PDF (인쇄 창에서 저장)**·**Markdown (.md)**·**HTML (.html)** 세 가지이며, 사용자와 협의해 PDF는 글자가 선명하고 검색되는 브라우저 인쇄 창 방식으로 정했습니다(웹 페이지는 인쇄 대상을 'PDF로 저장'으로 미리 정할 수 없음). 내보내기는 `src/document-export.ts`를 누를 때만 불러오는 별도 청크(약 8KB)이고, 받는 내용은 `DocumentEditor`가 들고 있는 현재 원문(저장 전 입력 포함)입니다. 파일 이름은 문서·일정 제목(`title` prop)에서 파일 시스템에 쓸 수 없는 글자를 공백으로 바꿔 만들고, 파일 저장은 기존 XLSX 내려받기와 같은 `saveFile`(`api.ts`)을 씁니다.

Markdown은 원문을 바꾸지 않고 remark AST의 위치로 이미지 주소와 문서 링크 주소만 바꿉니다. 문서 이미지는 같은 출처로 읽어 data URI로 넣고(너비 `#width=`는 뺌), `/links/…` 문서 링크와 토글 제목 html 안의 문서 링크는 이 사이트의 전체 주소로 바꿉니다. 코드 블록의 같은 글자는 그대로입니다. HTML·PDF는 리치 편집기와 같은 Milkdown 스키마·remark 변환(`codeBlockMetaSchema`·`remarkTableShape`·토글·문서 링크)으로 원문을 읽어 ProseMirror `DOMSerializer`로 편집 화면 없이 블록을 만들고, 토글은 `<details>`(PDF는 모두 펼침), 체크리스트는 흐려지지 않는 읽기 전용 체크박스, Mermaid는 편집기의 `renderMermaid`(밝은 테마) SVG로 바꿉니다. 이 DOM은 창이 없는 문서(`document.implementation.createHTMLDocument`)에 만들어 본문의 이미지 주소를 브라우저가 요청하지 않게 하고, 링크는 `safeDocumentLink`를 통과한 것만 남기며 지원하지 않는 html은 글자로, 외부 이미지는 링크로 남깁니다. 편집기 속성(`data-*`)·스크립트는 넣지 않습니다. HTML 파일은 앱 글꼴 없이 문서 화면과 같은 고정 스타일만 담고, PDF는 같은 페이지를 숨긴 iframe에 `document.write`로 써서(인쇄 창 바닥글에 about:blank 대신 앱 주소가 나옴) 앱의 Pretendard·Nanum Gothic Coding `@font-face`를 함께 넣고 이미지 디코딩·글꼴 로딩을 기다린 뒤 `print()`를 부르며, `afterprint`에서 iframe을 지웁니다. Chromium 계열(Brave 포함)은 iframe을 인쇄해도 PDF 파일 이름을 바깥 페이지 제목에서 가져와 사이트 제목으로 저장되는 것을 사용자가 확인했으므로, 인쇄 창이 열린 동안 페이지 제목을 문서 제목으로 바꾸고 `afterprint`에서 되돌립니다(iframe 제목도 같은 문서 제목). 인쇄가 iframe으로 옮긴 포커스는 iframe을 지운 뒤 인쇄 전 요소(키보드로 고른 경우 다운로드 버튼)로 돌려줍니다(CodeRabbit 지적). 시크릿 일정 문서는 `DocumentStorage.images`로 IndexedDB 이미지를 data URI로 넣으며 서버 요청이 없습니다. 읽지 못한 이미지는 파일에서 빼고 개수를 문서 위 알림(`document-notice`)으로 알립니다. DB·저장 형식·API·동기화는 바꾸지 않았습니다.

검증: 새 `tests/browser/document-download.spec.ts`(7개 흐름)는 버튼 위치(리치·원문 같은 자리, 전환 → 다운로드 → 목차 순서), 세 메뉴, Markdown의 이미지 data URI(저장 파일과 같은 바이트)·문서 링크 전체 주소·코드 블록 보존, HTML의 블록·접힌 토글·체크박스·Mermaid SVG·편집기 속성 없음과 로그인 없는 새 페이지에서의 표시, PDF로 보내는 페이지(모든 토글 펼침·글꼴·iframe과 페이지의 제목·인쇄 뒤 iframe 제거와 페이지 제목 복원), 원문 전용 문서의 html·스크립트·`javascript:` 링크 글자화와 외부 이미지 미요청, 키보드 선택 뒤 초점 복귀, 390px 배치를 확인합니다. 실제 인쇄 창은 자동 검사에서 열 수 없어 iframe의 `print`를 기록용 함수로 바꿔 확인했습니다. WebKit은 macOS에서 한글 파일 이름을 NFD로 돌려주므로 NFC로 맞춰 비교합니다. `secret-calendar.spec.ts`에는 시크릿 문서의 로컬 이미지가 들어간 Markdown·HTML을 받으면서 서버 요청에 제목·본문이 실리지 않는 검사를 더했습니다. 다운로드 버튼이 끼면서 바뀐 기존 기대값은 `task-documents.spec.ts`의 툴바 위치 두 곳과 원문 모드 Tab 순서(리치 문서 → 다운로드 → 원문), `document-toc.spec.ts`의 목차 버튼 위치, `mobile.spec.ts`의 본문 위 줄 버튼 수(목차 1개 → 다운로드·목차 2개)입니다. `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 661건 통과, `npm run build`·`npm run build:edge`·변경 파일 Prettier 통과입니다. `E2E_PORT=4351`에서 `document-download` 21건, `document-toc`·`task-documents`·`document-mermaid`·`mobile`·`document-editor-blocks`·`document-block-handle`·`secret-calendar`·`document-links` 483건(460 통과·16 건너뜀·7 실패), `annual-memos`·`document-browser` 75건(73 통과·2 건너뜀)을 세 브라우저로 실행했습니다. 7건 중 6건은 위 기대값 변경 전의 실패로, 갱신 뒤 해당 검사와 새 시크릿 검사 9건이 모두 통과했습니다. 나머지 WebKit `task-documents.spec.ts:2205`(사본 문서 개수, 실행취소 버튼 대기 시간 초과)는 `npm test`와 동시에 돈 긴 실행에서만 실패했고 단독 3회 반복은 모두 통과했습니다.

2026-11-07 블록 손잡이 메뉴의 위에 추가·아래에 추가: `DocumentBlockHandle`의 메뉴 맨 위에 **위에 추가**(`ListStart`)·**아래에 추가**(`ListEnd`)를 두었습니다. `insertBlock`은 손잡이의 범위(여러 블록이 선택되어 있으면 그 범위) 앞이나 뒤에 빈 블록을 넣고 커서를 그 안에 둡니다. 부모가 목록이면 이웃 항목과 같은 속성(체크리스트면 체크 해제)의 빈 목록 항목, 그 밖(최상위·토글 내용)에는 빈 문단입니다. 마지막 블록 아래에서는 새 문단 대신 trailing 플러그인이 둔 끝의 빈 입력 줄로 커서를 옮겨 저장되지 않는 빈 줄이 둘 생기지 않게 합니다. 삭제와 같이 블록 선택 상태를 풀고 `closeHistory`로 한 번의 실행취소 단위가 됩니다. 메뉴 첫 항목이 바뀌어 `document-block-handle.spec.ts`의 기존 메뉴 검사(항목 목록·처음 선택 항목·방향키 이동·Enter로 복제)를 갱신했고, 새 검사가 최상위 위에 추가·목록 항목 아래에 추가·체크리스트 위에 추가(체크 해제)·토글 안 아래에 추가·마지막 블록 아래에 추가의 입력 위치와 저장된 Markdown, 실행취소를 확인합니다. DB·저장 형식은 바꾸지 않았습니다.

2026-11-07 붙여넣은 이미지 배율: 사용자가 화면 캡처를 붙여넣으면 캡처한 크기보다 확대되어 들어간다고 알려 왔습니다. 화면 캡처는 화면의 장치 픽셀을 담으므로 레티나(`devicePixelRatio` 2) 화면에서는 보던 크기의 2배 픽셀이고, 너비 없이 넣은 이미지는 픽셀 크기 그대로 표시되어 2배로 보였습니다. 붙여넣기·끌어 놓기 업로드(`uploadConfig.uploader`)가 업로드와 함께 `capturedWidth`(`DocumentImageView.ts`)로 파일을 `createImageBitmap`해 픽셀 너비를 `devicePixelRatio`로 나눈 값을 구하고, 기존 크기 조절과 같은 `#width=` 형식(시크릿 문서는 `DocumentStorage.images.withWidth`)으로 넣습니다. 배율이 1 이하인 화면은 지금처럼 너비 없이 넣고, 읽을 수 없는 이미지도 그대로 둡니다. 저장되는 파일·서버 변환·Markdown 형식은 바뀌지 않으며, **이미지 원래 크기** 버튼은 기존대로 너비를 지워 모든 픽셀을 보입니다. 배율로만 판단하므로 레티나에서 1배로 만든 그림을 붙여넣어도 절반 너비로 들어가며, 이때는 원래 크기 버튼이나 손잡이로 키웁니다. `document-editor-blocks.spec.ts`가 배율 1(너비 없음·320px)과 `deviceScaleFactor: 2`(`#width=160`·160px, 원래 크기 버튼으로 320px·너비 제거)를 확인합니다. Playwright Firefox는 `deviceScaleFactor`를 적용하지 않아 배율 2 검사를 건너뜁니다.

## 문서 정리

2026-11-08 #100 최신 main 통합: 기존 P0~P3 네 커밋을 유지하고 `origin/main`의 `ad1e57d`(PR #103, `ada5556`·`1d984fe`)를 merge 커밋 `5ae8bdf`로 통합했습니다. 실제 충돌은 `src/sync/SyncConflictDiff.tsx`의 import 구간 한 곳이며, main의 React hooks·가상 목록과 기능 폴더의 상대 경로를 합쳤습니다. `diffRowKey`·`getItemKey`의 행 높이 보존, 접힌 줄 펼치기·끝 스크롤과 새 위치의 CSS를 유지했고, 큰 배열 spread 제거·추가 Node/브라우저 회귀·사용/개발 안내와 #103 이력도 보존했습니다. 구 src 루트에 파일을 되살리지 않았습니다. manifest baseline은 통합 main으로 갱신했고 원본608개·additions8개(소스 루트 안6개)와 기존 배치·명명 예외·보호 hash는 같습니다. main 기준 프런트엔드144개 정규화·실행 코드 비교 차이0, 기존 실행 import·순환3개 보존, 보호16개·SQL/migration·도구·fixture 불변, basename 변경·목적지 충돌·누락0과 src 루트6개를 다시 확인했습니다.

통합 검증: 같은 Node.js22.23.1·실제 PostgreSQL18.6에서 `TEST_PG_BIN=/tmp/graeboard-pg18/bin npm test` 717건(pass717/fail0/cancelled0/skip0), 두 빌드, 도구·경계15건, 기본 구조와 P3 목록(614파일/오류0/기존 검토 안내34개), 포맷·diff 검사를 통과했습니다. Node114 suite에 tooling2개를 더한116개를 보존하며 #103의 회귀2건으로 전체 사례는715→717입니다. `data-sync.spec.ts`는 전용 포트4417·임시 DB에서 Chromium16·Firefox16·WebKit16, 총48건(pass48/fail0/skip0)을 통과했습니다. 현재 main과 전체 수집1878건/43 spec 및 이번48건이 정확히 일치하며, 이전1875건은 과거 결과로 남기고 전체1878건을 다시 실행한 결과로 쓰지 않습니다. 첫 전체 Node 시도는 임시 fixture의 `git hash-object --stdin`과 Node 동기 호출 대기로716통과·취소1·fail0·skip0(종료1)이었고, 프로세스 샘플·PG idle 상태와 로그를 보존한 뒤 해당 Git 자식만 중지해 정리를 마쳤습니다. 원인은 확정하지 않았으며 코드·검사·의존성 변경 없이 같은 환경에서 해당 성능 suite6건과 전체717건을 재실행해 통과했습니다. 이전 cb87426 검증 기록과 브라우저 원시 실패76건의 분류는 그대로 보존합니다. P4~P8은 사용자에게 개발·운영 SheetClone 전환 완료를 확인하고 별도 정리 커밋을 반영하기 전까지 진행하지 않으며, main/release로의 병합·수동 배포·실운영 DB/서버 작업은 수행하지 않았습니다.

2026-11-08 #100 P3: app 5개·auth 7개·sheet 26개·settings 11개·sync 10개를 이동해 P1~P3 총 138개 파일을 기능 폴더로 묶었습니다. basename·공개 심벌·src 루트 유지 6개와 기존 사용자 흐름은 그대로이며 다른 기능의 호출자·CSS·lazy import·테스트 source-loader 경로를 함께 갱신했습니다. 외부 direct import는 기존 공통 업무 14개·portable sync 16개의 정확한 경로로 제한하고 새 서비스가 넓은 정규식에서 잘못 허용되는 실패를 임시 트리에서 먼저 재현했습니다. `sync-operation-cache`는 기존 서비스의 간접 의존으로만 남습니다. 실제 원본 `cb87426`과 프런트엔드 144개를 경로 정규화·실행 코드로 비교해 내용 차이 0, 기존 실행 import 연결과 파일 순환 묶음 3개 보존, 보호 도구·fixture 16개 SHA-256 동일, 서버·shared·worker·tools·기존 fixture·SQL/migration 변경 0을 확인했습니다. 전체 manifest는 기존 608개와 신규 additions 8개를 구분합니다.

최종 검증: `TEST_PG_BIN=/tmp/graeboard-pg18/bin npm test`는 실제 PostgreSQL 18.6 임시 DB로 715건(pass 715/fail 0/skip 0), 관련 Node 81건과 최종 도구·경계 15건, 프런트엔드·Edge 빌드, 기본 구조 검사와 P3 manifest(614개/오류 0/기존 확장자 유사명 검토 안내 34개), 변경 파일 Prettier와 `git diff --check`를 통과했습니다. 기존 Node suite 114개와 신규 도구 suite 2개가 누락 없이 수집됩니다. 브라우저 43개 spec·1,875건은 원본 수집과 일대일 대응하며 Chromium 605 통과·19 실패·기존 skip 1, Firefox 575 통과·36 실패·기존 skip 14, WebKit 592 통과·21 실패·기존 skip 12입니다. 원시 실행은 모두 통과하지 않았습니다. 초기 실패 76건 중 49건은 별도 `git archive cb87426` 소스·빌드·임시 DB에서도 재현했고 나머지 27건은 변경하지 않은 최종 소스 재실행에서 통과했습니다. 처음 전체 실행의 부분 WebKit은 중단 후 집계에서 제외하고 새 전용 포트·임시 DB로 전체 625건을 실행했습니다. 마지막 비교 13건은 원본 → 최종 순차 실행으로 양쪽 모두 통과했습니다. 검사 삭제·skip 추가·assertion 약화는 없으며 앱·브라우저 테스트 소스를 고정한 채 검증했습니다. P0~P3까지만 구현했고, P4~P8은 개발·운영 SheetClone 전환 완료 확인과 별도 도구 정리 커밋 이후에 진행합니다. 실제 전환·운영 DB·배포는 수행하지 않았습니다.

2026-11-08 #100 P2: 문서 20개·편집기 내부 10개·캘린더 21개를 이동하고 문서 lazy import, 전역/기능 CSS 참조, RichMarkdownEditor 브라우저 fixture와 캘린더 source-loader를 갱신했습니다. 관련 Node 169건(pass 169/fail 0/skip 0), 프런트엔드·Edge 빌드, `check:structure -- --migration-phase P2`, `git diff --check`를 통과했습니다. 실행 import의 정규화 결과는 P0/P1과 같고 실제 파일로 해석되지 않는 로컬 import는 0개입니다. 공용 DocumentPanel·DocumentEditor 재사용과 개인 일정 저장 소속을 유지했으며, 관련 세 브라우저 검사는 P3 최종 변경에서 합쳐 실행합니다.

2026-11-08 #100 P1: platform 11개·UI 17개를 basename과 공개 심벌 그대로 이동하고 다른 기능의 호출자, main 적재 순서, SharedWorker URL, source-loader 및 import 치환 패턴을 함께 갱신했습니다. SSE·프런트엔드 조회·오류·도구·import 경계 62건(pass 62/fail 0/skip 0), 프런트엔드·Edge 빌드, `check:structure -- --migration-phase P1`, `git diff --check`를 통과했습니다. 원본 경로로 정규화한 실행 import 3,699개와 기존 파일 순환 묶음 3개가 동일하며 누락 대상은 0개입니다. 관련 세 브라우저 검사는 P3 최종 변경에서 합쳐 실행합니다.

2026-11-08 #100 P0: 최신 main `cb87426`에서 608개 전체 manifest와 별도 추가 8개를 작성했습니다. 명명·배치·정확한 예외·중복·단계별 목록·고정 16개 SHA-256 검사, 공통 재귀 Node 수집기와 일반/PG strict 실행기, main PR 전체의 경량 CI를 구현했습니다. 기존 114개 Node suite가 일대일 보존되며 도구 suite 2개만 추가됐고 Playwright spec 43개도 보존했습니다. 임시 Git 트리의 도구/기존 import 경계 검사 15건(새 위반·보호 바이트·직간접 native 의존·PG 환경 실패·깊은 자식 실패·종료 신호 포함), `check:structure -- --migration-phase P0`, 프런트엔드·Edge 빌드, `git diff --check`를 통과했습니다. 전체 DB·브라우저 검증은 P1~P3 최종 변경에서 추가 기록합니다. 보호 도구·fixture와 migration은 변경하지 않았습니다.

- 2026-11-07: 복구 명령·TLS 리허설·스키마 버전·용량 제한·배포 조건·설정값 보관 설명을 현재 구현에 맞췄습니다. 과거 구현·검증은 [별도 이력](DEVELOPMENT_HISTORY.md)으로 옮기고 현재 색 선택·시크릿 캘린더·모바일 구현 요약을 남겼습니다.

검증: `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test`는 하위 검사를 포함해 661건 통과(실패·skip 0), `npm run build`·`npm run build:edge`는 성공했습니다. 문서 13개의 내부 링크·제목 연결 215개, npm 스크립트 이름, Bash·Zsh 셸 예시 문법과 이동한 과거 기록 16개 구간의 원문 보존을 확인했습니다. TLS 값이 있는 임시 환경 파일에 리허설의 빈 TLS 환경 변수를 적용해 HTTP health 200을 확인했습니다. 문서만 변경해 브라우저 회귀 검사는 다시 실행하지 않았으며 운영 DB·배포는 검증 대상에 포함하지 않았습니다.

- 2026-11-07 후속: v33에서 운영을 시작한 기준에 맞춰 설치 안내의 v29~v32 → v33 업그레이드 절과 v33 변환이 필요하다는 문구를 제거했습니다. 이후 절 번호와 관련 문서 링크를 갱신하고, 향후 DB 버전 변경은 기존 운영 업데이트·DB 변경 지침을 참조하도록 정리했습니다.

후속 검증: 문서 13개의 내부 링크·제목 연결 218개와 1~14절의 연속 번호, 설치 안내 셸 예시의 Bash·Zsh 문법, `npm run build:edge`·`git diff --check`를 확인했습니다. 앞서 통과한 전체 테스트·프런트엔드 빌드는 앱·테스트 코드 변경이 없어 반복하지 않았습니다.

- 2026-11-07 Claude 문서 리뷰 반영: 사용자 승인에 따라 5개 지적을 정리했습니다. 패치 체크리스트에 v33 운영 기준을 명시하고 일반 업데이트는 운영 안내를 따르도록 연결했습니다. 구버전 변환과 외부 DB 초기화는 해당 조건의 참고 절차로 구분하고 운영 배포 브랜치를 release로 맞췄습니다. 현재 동작 설명은 개발 안내, 날짜별 변경·검증 기록은 이 문서에 남기도록 AGENTS 규칙을 맞추고 위 두 문서 정리 기록을 원문 그대로 옮겼습니다. 클라우드 설치 안내는 배포 토큰의 화면 메모리 처리, 비밀이 아닌 6개 설정값의 브라우저 보관, 내부 GitHub 토큰의 서버 암호화 저장을 구분했습니다. 숫자로 남아 있던 절 링크 문구는 제목으로 바꾸고, 서비스 확인 명령은 HTTP와 직접 HTTPS 예시를 나눴습니다.

검증: Markdown AST를 읽어 문서 13개의 내부 링크·제목 연결 225개, Bash·Zsh 각각 셸 예시 57개의 구문, 설치 안내 1~14절 번호와 표시 문구를 확인했습니다. 이동한 기록 2건과 기존 이력 본문의 원문 보존, `npm run build:edge`·`git diff --check`도 통과했습니다. 추가한 HTTPS 명령은 임시 인증서·로컬 TLS 서버에서 `/api/health`와 `/api/setup` 응답을 확인했으며 같은 서버에 대한 기존 HTTP 명령은 실패했습니다. 이 검사는 명령 예시의 검증이며 실제 운영 서비스 확인이 아닙니다. 앱·테스트 코드 변경이 없어 앞서 통과한 전체 테스트 661건과 프런트엔드 빌드는 반복하지 않았고, 브라우저 회귀 검사·운영 DB 변경·배포는 수행하지 않았습니다.

## 코드 배치와 파일 명명 규칙

2026-11-08 디렉토리 리팩토링 실행 설계 보완: 이슈 #100에 기준 커밋 `94dd7f4`의 576개 파일 전체에 대해 이동 529개·유지 47개의 경로와 단계별 순서, 통합 파일·실행 환경의 경계, 테스트 수집기·명명 검사·CI의 구현 계약, 문자열 경로와 브라우저 검증 대상을 명시했습니다. 파일 목록과 import를 조사해 대응표의 누락·중복·목적지 충돌·파일명 변경이 없음을 확인했습니다. 가이드는 실행 설계와 연결하고 일회성 이동 목록과 지속적인 유지보수 검사를 구분합니다. 문서·설계만 변경하며 소스 이동, 새 검사 도구 구현, 앱 테스트·빌드·배포는 수행하지 않았습니다.

2026-11-08 코드 배치와 파일 명명 가이드: `docs/CODE_ORGANIZATION.md`에 기능별 폴더의 책임, 파일 접두어 유지, 범용·중복 이름 방지와 기존 예외, 공유·런타임 경계, 가이드 확정 후 단계별 이동·검증·유지보수 절차를 정리했습니다. `AGENTS.md`·README·개발 안내에서 연결합니다. 목표 배치와 현재 경로를 구분하며 이번 변경에서는 소스 이동·명칭 교정·DB·배포 변경을 수행하지 않았습니다. 검증: 추가한 로컬 문서 링크·앵커 16개, 새 가이드의 Prettier, `git diff --check`가 통과했습니다. 기존 import 경계·테스트 수집 설정과 설명을 대조했습니다. 문서만 변경하여 앱 테스트·빌드·브라우저 검사는 실행하지 않았습니다.

## 사본 명칭 SheetClone 전환

2026-11-08 사본 명칭 SheetClone 전환(#97): 사본 도메인이 코드·API·SQL·JSON·링크·SSE·동기화에서 `report`라는 이름을 써 화면의 원본/사본 개념과 맞지 않고 앞으로의 리포트 기능과 겹쳤습니다. 이슈의 명칭 표대로 한 번에 바꾸고, 런타임에는 옛 이름의 별칭·이중 기록·대체 경로를 두지 않았습니다. API는 `/api/sheet-clones`(`/:id/events`·사본 업무 문서·사본 메모), 링크는 `/links/sheet-clone-task/…`·`/links/sheet-clone-memo/…`, SQLite 테이블은 `sheet_clones`·`sheet_clone_documents`·`sheet_clone_memos`(열 `sheet_clone_id`), 동기화 엔티티는 `sheetClone`·`sheetCloneTask`·`sheetCloneCell`, 문서 키 범위는 `sheetClone`·`sheetCloneMemo`, 감사 action은 `sheet-clone`·`sheet-clone-*`, XLSX 가져오기 mode는 `report` → `create-sheet-clone`·`copy` → `append-to-sheet-clone`, 생성 재시도 키는 `sheet-clone-create:<id>`, JSON 반출(v7)은 `sheetClones`입니다. 서버·Edge·공유 모듈과 화면 파일(`sheet-clones.mjs`·`sheet-clone-*.mjs`·`useSheetCloneDraft.ts` 등)과 검사 파일도 같은 이름으로 옮겼습니다. 영어 일반 동사 report(오류 보고 등)와 성능 검사 결과 보고 이름은 사본과 무관하므로 그대로입니다.

버전은 SQLite v34, PostgreSQL team v3, JSON 반출 v7, 논리 이관 v2, 동기화 프로토콜 3(사본 한 레코드, 옛 1)·4(행·셀 분할, 옛 2)입니다. 프로토콜 3·4는 1·2와 구조·병합 예산·hash 규칙이 같고 이름만 다르며, 런타임은 1·2를 읽지 않습니다. 옛 이름은 일회성 전환 도구 `tools/sheet-clone-cutover/`(`names.mjs`·`markdown-links.mjs`·`convert.mjs`·`cutover.mjs`·`cli.mjs`)와 v34 DDL, 기존 migration 원문, 검사 fixture에만 남고 앱·Edge는 이 디렉터리를 불러오지 않습니다. v34(`034-sheet-clones.sql`)는 테이블·열·인덱스를 `ALTER TABLE … RENAME`으로 바꿔 외래키가 `sheet_clones`를 가리키는 신규 설치와 같은 스키마가 되고, team v3(`003-team-sheet-clones.sql`)는 스키마를 바꾸지 않고 버전만 기록하며, 저장 값은 같은 트랜잭션에서 전환 도구가 바꿉니다. 전환 기록 테이블은 두지 않습니다(실행 기록은 DB 밖의 `journal.json`). 변환은 SQLite·PostgreSQL 각 DB의 한 트랜잭션에서 저장된 사본 행, 감사·작업·가져오기 기록, 문서 본문의 링크, C·L·P의 엔티티 이름·키, 동기화 이벤트·보존·수정 이력·정리 작업 기록을 바꾸고, 기존 ID·내용·권한·서식·문서·메모·이미지·이력은 보존합니다. 문서 버전은 불변이므로 링크가 바뀐 본문은 새 버전(같은 hash면 기존 버전)으로 저장하고 모든 참조와 revision을 옮깁니다. 링크는 remark 위치로 링크·정의·autolink, html 주석 밖 `<a>` 태그의 `href`, 그리고 토글 html 안에서 앱(`DocumentToggle`의 `parseOpen`·`groupDetails`)이 Markdown으로 읽는 부분(대소문자 무관 `<details>` 바로 다음 `<summary>` 줄의 제목, 빈 줄 없이 이어진 본문, 열린 토글을 닫는 `</details>` 뒤 글자, 중첩 토글)의 주소만 바꾸며, 코드·인라인 코드·주석·escape된 글자·문장과 앱이 html로 남기는 토글(지원하지 않는 속성, html이 든 제목)의 글자는 그대로입니다. 목록·인용문 안의 html은 줄머리를 뺀 줄 단위로 저장 위치를 맞춥니다. 모든 변경은 원문 전체에서 바꿀 주소가 그 자리에 있는지 다시 확인하고, 저장된 한 구간은 한 번만 바꾸며 어긋나거나 겹치면 변환을 거절합니다. 상대 주소는 항상, 절대 주소는 `--site-origin`으로 지정한 운영 주소만 바꾸고 query·fragment를 보존합니다. 변환은 전환 도구(`npm run cutover:sheet-clone`)만 실행합니다. migration은 변환 함수(`convert`)를 받을 때만 기존 DB의 v34·team v3를 적용하고, `npm run migrate`·일반 시작·복구는 변환 전 DB를 도구 안내와 함께 거절합니다(빈 DB의 `--initialize`는 그대로). SQL Editor용 `site-key-migration-sql.mjs`는 team v2까지만 적용합니다. 도구의 `--dry-run`은 SQLite를 `VACUUM INTO` 임시 사본에서, PostgreSQL을 ROLLBACK 트랜잭션에서 변환해 같은 결과를 출력하고, `export`는 JSON v6 파일을 새 v7 파일로 바꿉니다(`--dry-run`이면 파일을 쓰지 않음). 재실행은 기록된 버전에서 아무것도 바꾸지 않습니다.

동기화는 사용자 결정(B 구조)대로 모든 사이트를 멈춘 뒤 도구가 한 번에 전환하며, 런타임에는 전환 중 상태가 없습니다. 도구(`runCutover`)는 먼저 두 DB를 미리 변환해 기준 head·hash·결과 hash가 같은지, Git의 현재 head가 그 기준 head이고 그 커밋에 기록된 결과가 두 사이트의 C인지 확인합니다. 그다음 사내 DB 변환(SQLite 트랜잭션) → 외부 DB 변환(PostgreSQL 트랜잭션) → 기준 head의 자식인 경계 커밋 게시(`events/sheet-clone-1-<head>.json`, kind `sheet-clone-cutover`, 1 → 3·2 → 4) → 그 자식인 표준 checkpoint 게시(`checkpointFiles`, 변환된 C의 snapshot) → 사내·외부 canonical 커서를 checkpoint로 이동(`advanceHead`)합니다. 각 DB 변환은 계획한 결과 hash가 아니면 커밋하지 않고, Git 게시는 기대 head를 확인하는 `transport.publish`이며, DB 밖의 실행 기록 `journal.json`이 계획·끝난 단계·도구 digest를 원자적으로 기록해 같은 명령이 처음 끝나지 않은 단계부터 이어 갑니다. 게시했지만 기록하지 못한 경계·checkpoint는 원격 head의 커밋 내용으로 알아보고, 그 밖의 원격 변경·커서 이동·변환 뒤 저장된 명령은 덮어쓰거나 지우지 않고 멈춥니다. 이전 런타임은 프로토콜 3·4를, 새 런타임은 경계 이벤트 종류를 거절합니다. 새 외부 가져오기·`sync:recover`·외부 복구는 기존 규칙대로 최신 checkpoint(`loadCheckpoint`의 부모 결과 hash·reachability 검사)부터 읽으므로 전환 전 이벤트·snapshot을 읽지 않으며, 새 부트스트랩 계약이나 Git 경로의 새 해석은 더하지 않았습니다. 과거 Git 이벤트 원문·저장소 `manifest.json`의 `protocol:1, reducer:1`·기존 migration checksum은 바꾸지 않았습니다. 프로토콜 3 → 4 명시 전환은 옛 1 → 2와 같은 구조 전환이며 그 checkpoint도 같은 `checkpointFiles`로 만듭니다.

이 구조로 바꾸며 이전 설계(외부 → 내부 순서의 온라인 전환 커밋 `sync:upgrade --execute`)를 위한 런타임 부분을 모두 제거했습니다: 전환 커밋 게시·수신 분기, `readConversion`·`readConversionSnapshot`·`completeConversion`, 변환 중 팀의 capture 대상 포함과 쓰기·재개·재연결 409, 상태 응답의 `conversion` 필드, `sync_conversions`·`data_conversions` 테이블과 백업·논리 이관 행. 아래 리뷰 반영 중 이 부분에 대한 항목(독립 리뷰 ④, CodeRabbit 1차 ②③, 2차 ②)은 대상 자체가 없어져 함께 사라졌습니다. 034·003은 배포 전이라 전환 기록 테이블을 빼고 고쳤습니다. 일반 잠금·권한·재생 방지·복구 동작은 f744ead와 같고, checkpoint 파일 생성만 도구와 함께 쓰도록 `checkpointFiles`(`server/sync/checkpoint.mjs`)로 떼어 냈습니다(내용 동일). 정리 시점: 운영·개발 환경의 전환을 모두 마친 뒤 후속 변경에서 도구와 그 검사·fixture·스크립트를 지우며, 그 뒤 전환이 필요하면 이 도구가 든 릴리스 태그의 코드로 실행하고 `journal.json`의 `toolDigest`로 같은 코드인지 확인합니다([운영 안내](OPERATIONS.md#사본-명칭sheetclone-일괄-전환)).

지원 범위는 사용자 결정대로 **통제된 한 번의 정상 상태 전환**입니다. 대상은 현재 DB와, 동기화를 마치고 충돌을 해결한 뒤 쓰기를 멈추고 만든 정상 최종 백업이며, 일시정지·미전송/held 0·미해결 충돌 0·정리 작업 없음·canonical hash 일치가 아니면 아무것도 쓰지 않고 `SHEET_CLONE_PREFLIGHT`로 거절합니다. 미전송·충돌을 지워 조건을 맞추거나, 과거의 미완료 상태를 위한 변환·복구·런타임 분기는 만들지 않았습니다. 이미 해결된 이전 프로토콜 충돌은 해결 receipt가 있는 기록으로만 보존·검증합니다. 전환 전 세션의 사본 생성 재시도는 op_id만 새 접두사로 옮기고 요청 hash·응답 원문은 그대로 두므로 409로 거절되고 사본을 다시 만들지 않습니다. XLSX 가져오기 재시도 키는 연도가 기록되지 않으므로 가져오기 기록(감사의 시트·mode·사본)마다 앱이 받는 모든 연도(2000~2100)의 키를 만들어, 남은 재시도 행 하나하나를 새 mode 이름의 키로 옮깁니다. 같은 시트를 여러 연도에 반영한 기록도 각각 옮기며, 어느 기록으로도 설명되지 않거나 새 키가 이미 있으면 변환을 거절합니다. 새 요청의 재시도·중복 방지는 그대로입니다. 운영 절차는 [운영 안내: 사본 명칭 일괄 전환](OPERATIONS.md#사본-명칭sheetclone-일괄-전환)입니다.

검사 fixture `tests/fixtures/sheet-clone-legacy/`는 f744ead 코드로 만든 사내 SQLite v33·외부 PostgreSQL team v2·Git bundle·문서 이미지·JSON v6 반출과 당시 API 응답(`expected-f744ead.json`)이며 `generate-f744ead.mjs`로 다시 만들 수 있습니다. `sheet-clone-conversion.test.mjs`는 프로토콜 1·2 두 이력을 각각 v34로 변환해 신규 설치와 같은 스키마, 옛 API 응답과 같은 새 API 응답(이름·링크만 다름), 링크 원문 비교, 재시도·이력 복구, 재실행 무변경, preflight 거절의 무변경, dry-run과 실제 실행의 같은 결과, JSON v6 → v7, v33 최종 백업 복원 후 변환을 확인합니다. `sheet-clone-cutover.test.mjs`는 실제 SQLite·PostgreSQL·Git(f744ead 릴리스 fixture)으로 1 → 3·2 → 4 각각 미리보기 무변경, 사내 변환 뒤·경계 게시 뒤 기록 전·사내 커서 뒤 중단에서의 재개, 완료 기록 재실행 무변경, Git 과거 이력 불변과 경계·표준 checkpoint 형식, 사내 → 외부 순서 시작과 재개, 전환 전 생성 재시도 409(중복 없음), 양방향 사본 편집·사본 문서 링크와 제목, 양쪽 hash 일치, 새 checkpoint에서의 새 외부 가져오기(전환 전 커밋·이벤트·snapshot을 읽지 않음)와 `sync:recover`, 옛 프로토콜 커밋 거절을 확인합니다. 원격 head 이동·사이트 가동·단계 사이 원격 변경·변환 뒤 저장된 명령은 기록·명령을 그대로 둔 채 거절하고, 앱·Edge·공유·스크립트 코드가 도구와 전환 기록 테이블을 참조하지 않음도 검사합니다. f744ead 프로토콜 1 이력에는 변환 전부터 사내 앱 테이블과 C가 다른 사본 두 개(R1 T4 문서 수, R5 사용자 목록)가 있어 이 사본의 다음 전체 레코드 편집은 변환 전후 모두 충돌이 되므로, 전환 검사는 R2를 편집합니다. 이 차이는 변환과 무관한 기존 동작으로 별도 확인이 필요합니다.

독립 리뷰 반영(11-08): ① 토글 제목 안의 `<a href>`가 html `href` 검사와 제목 재해석에서 두 번 바뀌어 끝 UUID가 늘어나고, html 주석·`<pre><code>&lt;a href=…&gt;</code></pre>`의 글자도 바뀌던 문제를 위의 규칙으로 고쳤습니다. ② 감사 기록마다 처음 맞는 연도 하나만 찾아 같은 시트를 2026·2027에 반영한 기록의 두 번째 재시도 행이 재현 불가로 거절되던 문제를 고쳤습니다. ③ `--engine export --dry-run`이 파일을 만들던 문제를 고쳤습니다. ④ 전환 기록을 상태 조회마다 snapshot BLOB까지 읽던 것을 기록 열과 snapshot 조회로 나눴습니다(B 구조에서 전환 기록과 함께 제거). ⑤ 새 릴리스가 전환 전 팀(team v1·v2) 원본을 논리 이관 v1로 봉인·읽던 모드(`verifyTransfer`의 `legacy`, `exportTeam`의 스키마 판별, `stateFrom(…, {legacy:true})`)를 제거했습니다. 전환의 최종 백업과 그 복원은 기존 릴리스의 도구로 하므로 새 코드에 필요하지 않습니다. `backup:external`의 팀 원본은 현재 team v3만 받으며 이전 팀은 행을 읽기 전에 checksum 불일치로 거절합니다. site·control의 이전 버전 원본 허용과 v1 묶음 복원 거절 안내는 그대로입니다. SQLite `restore`가 v29~v33 파일을 원래 버전 그대로 복원하는 기존 범위는 형식을 해석하지 않는 파일 복사이므로 유지했습니다. 각 항목의 회귀 검사를 더했습니다(링크 한 번만 변환·주석/코드 보존, 다년도 가져오기 키와 설명되지 않는 키·이미 있는 새 키의 거절, export CLI dry-run 무기록, 백업 v3의 이전 팀 원본 거절; 전환 기록 조회 검사는 B 구조에서 제거). ①~④의 새 검사는 fea32fa 코드에서 실패하고 수정 후 통과합니다. 반영 후 `npm test` 675건이 실패·skip 없이 통과했고 `npm run build`·`npm run build:edge`가 통과했습니다. 화면 코드는 바뀌지 않아 브라우저 검사는 다시 실행하지 않았습니다. 두 번째 리뷰에서 대문자 `<DETAILS>`·`<SUMMARY>` 제목의 위치를 대소문자를 구분하는 `indexOf`로 구해 `(`가 빠지고 UUID 자리가 늘던 문제와, 빈 줄 없이 `<summary>` 다음 줄에 이어진 토글 본문의 링크를 놓치던 문제가 나와 위 규칙(정규식 캡처 위치, 토글 문법)으로 고쳤습니다. ac5e4ba 코드에서는 대문자 제목이 손상되고, 빈 줄 없는 본문과 중첩 토글의 링크를 놓치며, 목록·인용문 안의 토글은 위치를 맞추지 못해 변환을 거절했습니다. 수정 후 모두 해당 주소 한 곳씩만 바뀝니다. 코드 블록·열린 토글이 없을 때의 `</details>` 뒤 글자·지원하지 않는 토글·대문자 `<A>` 경우는 수정 전후 같은 보존 결과를 확인합니다. html이 든 토글 제목은 앱이 토글로 읽지 않으므로 그 안의 Markdown 형태 글자는 바꾸지 않고 `<a>`만 바꾸도록 기대값을 고쳤습니다.

CodeRabbit 1차 리뷰 반영(11-08): ① SQLite `--dry-run`이 `VACUUM INTO`나 DB 열기에서 실패하면 임시 사본 디렉터리가 남던 것을, 사본 만들기와 열기를 정리 범위 안으로 옮겨 고쳤습니다. ②③ 연결 해제 상태에서 변환한 팀의 재연결과 사내 쓰기가 전환 커밋보다 먼저 게시될 수 있던 것을 재연결 확인과 capture 대상으로 막았습니다(B 구조에서는 전환 중 상태가 런타임에 없어 이 확인과 검사를 제거). ④⑥ 외부의 사본 생성·이름 변경·XLSX 사본 생성이 저장된 이름을 원문 그대로 비교하고 다른 문구·코드를 내던 것을, 사내와 같은 정규화 비교(`requireFreeSheetCloneName`, `shared/sheet-clone-names.js`)와 같은 409·`DUPLICATE_SHEET_CLONE_NAME`으로 맞췄습니다. XLSX로 만드는 사본 이름도 `sheetCloneNameSchema`로 검증·정규화해 저장합니다. ⑤ 외부의 XLSX 사본 추가에 사내와 같은 20,000개 업무 상한(400)을 revision 확인 뒤, 쓰기 전에 둡니다. ⑦ 정리 작업 화면의 사본 표시를 "보고서"에서 "사본"으로 고쳤습니다. 새 검사는 `sheet-clone-conversion`(실패한 dry-run 무잔존), `sheet-clone-site-parity`(외부 HTTP의 분해형 한글 이름 중복·XLSX 사본 이름·20,000개 상한)이며 50d82af 코드에서 실패하고 수정 후 통과합니다.

루트 리뷰·CodeRabbit 2차 반영(11-08): ① 이름 변경의 중복 확인이 이름을 바꾸는 사본 자신도 비교해, 저장된 분해형 이름을 같은 이름의 NFC 형태로 바꾸면 409가 났습니다(사내·외부 모두). 사내 `requireUniqueSheetCloneName`에 이름을 바꾸는 사본 ID를 넘겨 제외하고(`id IS NOT ?`), 외부도 그 사본을 summary에서 빼고 비교합니다. 다른 사본과 정규화 후 같은 이름은 그대로 409입니다. ② 연결 해제 상태로 변환한 팀의 일시정지 안내와 그 API 검사를 더했습니다(B 구조에서는 도구가 일시정지·연결 해제·복구 점검 상태를 그대로 받으므로 제거). ③ `document-sync.spec.ts`의 사본 변형이 `kind.startsWith("sheetClone")`로 사본을 만들지 않아 원본 경로를 반복했던 것을 `"sheet-clone"`으로 고치고, 각 변형의 본문 저장 PUT 경로가 사본(`/api/sheet-clones/<사본>/…`) 또는 원본인지 확인합니다. ④ `sheet-format-memo.spec.ts`의 발표 중 쓰기 감시 정규식을 실제 경로 `sheet-clones`로 고쳤습니다. ⑤ CLOUD_SETUP의 SQLite 업그레이드 제목(v29~v33 → v34)과 SQL Editor 결과의 `team_version` 3, 설정 화면의 외부 DB 완료 기준·확인 문구(site 3·team 3), DATA_FORMAT의 현재 JSON 반출 v7 설명, OPERATIONS 전환 절차의 점검 시간(운영 규모 미측정, 격리 사본에서 측정)과 복구 경계(전환 커밋 게시 전 DB·이미지를 같은 시점 최종 백업으로 함께 복원, 백업 뒤 쓰기는 따로 보존·대조)를 고쳤습니다. ⑥ 기계적 이름 바꾸기가 영어 동사 reports를 sheetClones로 바꾼 검사 이름 6곳을 되돌렸습니다.

검증: `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 671건이 실패·skip 없이 통과했고(기준 f744ead는 660/661, 실패 1건은 git 저장소가 아닌 사본 경로에서 실행한 환경 문제), 커밋을 새로 받은 체크아웃에서도 변환 관련 8개 파일 39건이 통과해 fixture 누락이 없음을 확인했습니다. `npm run build`·`npm run build:edge`·변경 파일 Prettier·`git diff --check`가 통과했습니다. `E2E_PORT=4351`에서 `sheet-clone-editing`·`sheet-clone-feedback`·`document-browser`·`document-links`·`document-sync`·`sheet-sync`·`task-documents`·`annual-memos`·`external-loading`·`selection-copy-undo`·`sheet-format-memo`·`system-audit`·`history-cleanup`·`data-sync` 531건을 세 브라우저로 실행해 512건 통과·8건 건너뜀·11건 실패였습니다. 실패한 `sheet-clone-feedback.spec.ts:504`(세 브라우저)와 `sheet-format-memo.spec.ts:530`(세 브라우저 2건씩)은 f744ead 빌드의 같은 검사(`report-feedback.spec.ts:504`)도 같은 방식으로 실패했고, WebKit `sheet-format-memo.spec.ts:244`·`task-documents.spec.ts:2205`는 단독 실행에서 양쪽 모두 통과했습니다. 사본 경로가 바뀐 `workspace.spec.ts`의 3개 흐름은 `:3493`·`:9879`가 통과하고 `:5095`(세션 만료 재인증)는 f744ead에서도 같은 실패입니다. 사본 보기의 `data-view-mode="sheet-clone"` 강조색은 기존 검사에 없어 임시 검사로 세 브라우저에서 확인했습니다. 운영 DB·외부 PostgreSQL·동기화 Git에는 실행하지 않았습니다.

B 구조 검증(11-08): `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 681건이 실패·skip 없이 통과했고, 그 뒤 더한 DB 단계 트랜잭션 중간 실패(주입한 오류: SQLite는 v33·모든 행, PostgreSQL은 team v2·공유 상태 그대로, 기록 없음 → 같은 명령으로 재개)를 포함한 `sheet-clone-cutover.test.mjs` 4건이 통과했습니다. `tools/sheet-clone-cutover`를 치운 상태에서 `npm run build`·`npm run build:edge`와 런타임 검사 103건(`api`·`sheet-clones`·`sheet-clone-site-parity`·`sync-integration`·`sync-backup-compatibility`·`sync-checkpoint`·`site-initialize-sql`)이 통과했습니다. 변경 파일 Prettier·`git diff --check`가 통과했고, `E2E_PORT=4351`에서 `data-sync`·`document-sync`·`sheet-sync`·`sheet-clone-editing` 99건이 세 브라우저에서 모두 통과했습니다. 운영 규모 전환 시간은 측정하지 않았고 운영 DB·외부 PostgreSQL·동기화 Git에는 실행하지 않았습니다.

B 구조 루트 리뷰 반영(11-08): ① 전환 뒤 일반 프로토콜 3 → 4 전환을 하면 가장 최근 snapshot 커밋이 전환 커밋이 됩니다. `loadCheckpoint`는 `latestSnapshot`이 준 커밋 하나만 보고 checkpoint가 아니면 그대로 돌아가, 새 외부 가져오기가 genesis부터 옛 이름의 기록을 재생하다 `SYNC_FORMAT`(HTTP 500)으로 실패했습니다. 이제 전환 커밋이면 그 부모에서 다시 `latestSnapshot`으로 그 앞의 snapshot 커밋을 찾아, 같은 검사(identity·reachability·부모 결과 hash·바이트·상태 hash)를 통과하는 가장 최근 표준 checkpoint에서 시작하고 전환은 그 뒤 일반 커밋처럼 재생합니다. 복구하는 DB의 head가 찾은 snapshot보다 이미 뒤에 있으면 그 head부터 재생합니다(이전에는 `SYNC_HISTORY`로 거절). 외부 복구(`recovery` 모드)도 게시하지 않는 수신 전용이므로 `paused`·`importing`처럼 전환을 받습니다. 미전송 명령이 전환을 넘지 못하는 규칙은 그대로라, 복구할 때 게시되지 않은 변경이 있는 전환 전 백업은 전환 커밋 앞에서 `SYNC_TRANSITION_PENDING`으로 멈추고 그 변경을 보존합니다([운영 안내](OPERATIONS.md#동기화-프로토콜-4-명시-전환)). ② SQLite만 변환하는 도구 경로(`convertInternalOnly`)가 마이그레이션 검사 전에 `team_sync_links`를 읽어, 그 테이블이 없는 v29에서 `no such table`로 실패했습니다. 도구는 이제 읽기 전에 원본을 마이그레이션과 같은 기준(v29 기준 스키마, v30~v33 이력·checksum, 이미 전환한 v34는 이력·무결성)으로 확인하고 그 밖의 버전은 거절하며, `team_sync_links`는 v30부터만 읽습니다. v29의 전체 전환은 `--database`만 쓰라는 안내로 거절합니다. 새 검사: `sync-checkpoint`(전환 뒤 새 사이트·복구·`sync:recover`·head가 앞선 복구를 두 transport로, checkpoint 이전 커밋을 읽지 않음), `sheet-clone-cutover`(v1에서 실제 일시정지·전환·재개 API 뒤 새 외부 가져오기, 전환 뒤 사본의 복구, 기록되지 않은 변경이 있는 전환 전 사본의 거절과 보존), `sync-migrations`(CLI로 v29~v33 각각 미리보기 무변경·적용·재실행 무변경, 이력이 다른 v34·미래 버전·이력 없는 v31·공유 이력·v29 전체 전환 거절). 각 검사는 3ea9237 코드에서 실패합니다.

CodeRabbit B 리뷰 반영(11-08): OPERATIONS의 외부 백업 설명이 논리 이관 v1 묶음의 거절 안내를 옛 `migrate` 문구로 적고 있던 것을, 실제 메시지(`verifyTransfer`)와 DATA_FORMAT처럼 일회성 전환 도구(`npm run cutover:sheet-clone`)로 고치고 전환 절차에 연결했습니다. 문서만 바뀌었습니다.

## 동기화 사람 참조 보강과 PR 통합

2026-11-07 Git 수신의 사람 참조 자리표시(#94): 사내 수신(`server/sync/entities.mjs` `materializeEntity`)은 `task.createdBy`·`report.createdBy`·`calendar.userId`·`tag.userId`·`weekly` 키의 사용자와 문서의 `actor_id`를 존재 검사 없이 `users` FK 열에 넣어, 보내는 쪽이 `person` 엔티티를 빠뜨리면 `FOREIGN KEY constraint failed`로 커밋 전체가 롤백되고 같은 커밋을 주기마다 다시 시도하며 수신이 영구 정지했습니다(2026-11-03 운영 정지와 같은 부류, #55는 `cells.task_id` 경로만 수정). `ensurePersonReference`가 참조 ID의 `users` 행이 없으면 ID를 이름으로 하는 자리표시 행(`password '!'`, `active 0`)과 `sync_person_refs`를 만들어 수신을 이어 가고, `materializePerson`은 실제 `person`이 오면 자리표시 행의 이름만 갱신하며 로컬 실제 계정은 건드리지 않습니다(이전에는 `ON CONFLICT DO NOTHING`이라 뒤늦게 온 이름이 반영되지 않았습니다). 작성자 정보가 없는 수신 문서·일정 본문의 `actor_id`·`document_versions.created_by`는 `SELECT id FROM users LIMIT 1`의 임의 사용자 대신 팀별 고정 ID(`syncActorId`, SHA-256에서 만든 UUID)의 자리표시 사용자 **외부 동기화**로 기록합니다. `protocol.mjs`의 `validateEntityPayload`는 `calendar`·`tag`의 `userId`가 `null` 또는 200자 이하 문자열인지 검사합니다. 화면에서는 `createdBy`를 표시하지 않고, 일정·개인 태그 소유자는 `users.name`으로 보이므로 실제 `person`이 오기 전까지 ID 문자열로 보입니다. 관리자 사용자 목록에는 기존 원격 자리표시 사용자와 같이 비활성 행으로 나타납니다. DB 스키마·저장 형식·동기화 형식 변경은 없고 외부 서버(PostgreSQL `site_entities`)에는 같은 FK가 없어 사내 서버만 바뀝니다. 회귀 검사 `tests/sync-person-placeholders.test.mjs`는 `person` 없는 `task`·`calendar`·`tag`·`weekly`·문서 수신, 팀별 작성자 ID의 UUID 형식과 재사용, 같은 상태 재적용의 무변화, 뒤늦은 `person`의 이름 갱신과 로컬 계정 보존, 참조만으로는 로컬 계정을 원격 사람으로 등록하지 않음, `userId` 형식 거절을 확인합니다. 검증: `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 664건이 실패·skip 없이 통과했고 `npm run build`·`npm run build:edge`·Prettier·`git diff --check`가 통과했습니다.

#95 통합(11-08): 사람 참조 자리표시(#94)를 이 브랜치에 병합하며 수신 경로를 사본 이름(`sheetClone`·`sheet_clones`·`storeSheetCloneDocuments`)에 맞췄습니다. 받은 사본 레코드의 `createdBy`는 자리표시 사용자로, 사본 문서·메모의 작성자는 팀별 동기화 작성자로 기록하며, 프로토콜 4의 행·셀 레코드도 `applicationEntities`로 합친 뒤 같은 `materializeEntity` 경로를 지납니다. `sync-person-placeholders`의 `userId` 형식 검사는 당시 분할 프로토콜 번호 2 대신 현재 3·4 모두로 확인하고, 실제 저장 경로로 만든 사본을 사람 엔티티 없이 받는 경우(프로토콜 3·4, 같은 상태 재적용 무변화, 뒤늦은 `person`의 이름 반영)를 더했습니다. 스키마·저장·동기화 형식 변경은 없습니다.

2026-11-08 PR #93·#95·#99 통합 문서 검증: 현재 안내는 SQLite v34·PostgreSQL team v3·동기화 프로토콜 3·4를 기준으로 정리했습니다. 패치 가이드의 v33 유지·옛 `migrate` 변환·외부 서버 우선 적용 안내를 일괄 전환의 중지·백업·재개·Git 경계 기준과 맞췄고, 복구에 없는 `--dry-run` 안내를 전환 미리보기와 구분했습니다. 새 main의 코드 배치 기록, SheetClone 기록, 사람 참조 보강과 통합 기록은 원문 그대로 이력 문서에 보존했습니다. 일회성 도구의 5개 경로는 코드 배치 가이드에 한시적 예외로 명시하고, 개발·운영 전환 후 도구와 예외를 함께 제거하도록 했습니다. 문서 14개에서 내부 링크·앵커 268개, Bash·Zsh 각각 셸 명령 블록 61개, 설치 안내 1~14절 번호와 기존 이력 보존 검사가 통과했습니다. 통합 코드 `6b90037`은 PostgreSQL 17을 지정한 전체 테스트 687건(실패·skip 0), 관련 회귀 55건, 프런트엔드·Edge 빌드를 통과했습니다. 이 문서 브랜치의 앱·테스트·설정 파일은 그 코드와 같으며 차이는 문서뿐입니다. 통합 변경은 화면을 바꾸지 않아 기존 브라우저 검증을 반복하지 않았고, 실제 DB 전환·운영 배포는 수행하지 않았습니다.

CodeRabbit 통합 리뷰 반영(11-08, 4505202004): 수신은 문서 본문 버전을 문서 키 JSON(`["report",…]`·`["reportMemo",…]`)으로 이름 붙여 저장하는데, 전환 도구가 `document_versions.document_id`의 이 이름을 바꾸지 않아 전환 뒤 같은 본문을 새 키로 받으면 기존 버전을 재사용하지 못하고 같은 내용의 버전을 하나 더 만들었습니다. 도구의 SQLite 문서 변환이 본문 링크 변환보다 먼저 이 두 범위의 JSON 이름만 `sheetClone`·`sheetCloneMemo`로 바꿉니다(`documentKey`). 버전 ID·본문·hash·작성자·시각과 모든 참조는 그대로이며, 링크가 바뀌는 본문의 새 버전도 새 이름으로 찾고 씁니다. 앱이 쓰는 `taskId:id`·`memo:…`·`calendar:…` 이름은 바꾸지 않습니다. `document_versions`에는 `UNIQUE(team_id,document_id,content_hash)`가 있습니다(029-base). 이전 런타임은 새 범위(`sheetClone`·`sheetCloneMemo`)의 키를 받거나 쓰지 않으므로 정상적인 전환 전 DB에서는 이름을 바꿔도 충돌하지 않으며, 예상하지 못한 충돌은 제약 오류로 migration 트랜잭션 전체를 롤백하므로 별도 충돌 처리는 두지 않았습니다. 사후 확인(`verifySqlite`)도 남은 옛 이름을 셉니다. 외부 PostgreSQL에는 이 테이블이 없습니다. 런타임 변경은 없습니다. `sheet-clone-conversion`의 새 검사(f744ead v1: 두 범위, 링크 없는 본문의 버전·참조 보존, 다른 이름 불변, 같은 본문 재수신의 재사용, 재실행 무변경)는 12bab31 도구에서 실패합니다. 검증: 전환·변환·migration 관련 검사 32건, `TEST_PG_BIN=/opt/homebrew/opt/postgresql@17/bin npm test` 688건이 실패·skip 없이 통과했고 `npm run build`·`npm run build:edge`가 통과했습니다. CodeRabbit이 수정을 확인했습니다(https://github.com/hwantage/GraeBoard/pull/99#discussion_r4505230433).

2026-11-08 코드 구조 리팩토링 설계 갱신(#100): #97의 SheetClone 구현 PR #99와 문서 PR #93이 병합된 `cda2212`를 기준으로 이슈의 전체 대응표·단계·검증 명세를 갱신했습니다. 현재 이름 22건과 추가 파일 25개를 반영해 9개 루트의 601개 파일을 이동 534개·유지 67개로 대응시켰고, Node suite 111개·브라우저 spec 43개를 기준으로 정리했습니다. 가이드는 현재 SheetClone 이름 유지, 변경 이력 문서 분리, 일회성 도구·원본 fixture의 경로·바이트 보존을 명시합니다. 도구의 import만 수정해도 `toolDigest`가 달라지므로 P4 전에 개발·운영 전환 완료 기록과 별도 정리 커밋을 확인하도록 했으며, 일반 회귀 검사 3개의 도구 의존성도 정리 대상에 포함했습니다. 대응표를 Git 추적 목록과 독립적으로 대조해 누락·중복 배정·대소문자 목적지 충돌·파일명 변경이 없음을 확인했습니다. 기존 basename 중복 16개 그룹과 고정 도구·fixture 16개, 현재 정적·리터럴 동적 import의 로컬 대상 존재, 문서 링크·앵커와 `git diff --check`를 확인했습니다. 문서만 변경했으며 소스 이동·도구 구현·테스트/빌드 실행·실제 데이터 전환·배포는 수행하지 않았습니다.

2026-11-08 PR #101 발신 기아 후속 수정: CodeRabbit 리뷰 본문의 지적을 실제 PG/Git 경로로 재현했습니다. `50db0fc`는 큰 미전송 사본이 있으면 작은 원격 커밋을 받을 때마다 예산을 소진하여, 매 실행 사이 원격 셀 편집이 계속 추가되면 6회 뒤에도 pending 4건이 남았습니다. 활성 연결의 독립 수신은 이전 C+P가 반영된 사이트 행을 유지하고 P 재투영을 생략합니다. 이름·부모·태그·수신 이력·의존성·충돌 등 관련 입력이 바뀌면 전체 P를 기존 순서로 재투영하고 실제 비용을 과금합니다. 이미지 수신과 canonical 트랜잭션은 각각 최신 P를 확인하고, 재투영을 생략해도 전체 P의 이미지·행 보호는 유지합니다. 작은 독립 수신 뒤 첫 큰 원자 명령의 발행을 허용하여 위 조건에서 pending이 4→3→0으로 2회 안에 수렴합니다(수신 4/1건, 발행 1/1건). 수신 후 새 편집 저장 시 재투영 비용을 반영해 그 실행의 큰 발행을 중단하고, 이름 충돌·부모 삭제·태그 사용자·프로토콜 4 하위 기록·이미지 보호도 검사합니다. 초기화·복구·정리의 사이트 재구성은 계속 전체 P를 투영합니다.

같은 PG 행·outbox·Git 부모를 복원한 `50db0fc` 대비 후속 수정 측정은 480업무·19,697엔티티·23,720,758바이트 C·2,470,156바이트 사본 명령(11문서 포함)과 32,867바이트 편집 3건을 사용했습니다. backlog 3건에서 완료까지 5→2회, 큰 명령 파싱 4→1회, 총 Node CPU 699.499→342.428ms, 총 wall time 1,632.745→1,052.570ms였습니다. 수신 뒤 발행이 가능해져 최대 실행 CPU는 186.233→311.646ms로 늘었으므로 실행당 CPU가 더 줄었다고 해석하지 않습니다. 최종 stateHash는 양쪽 모두 `d7907b63c8c78da0d9f5246b500641994fe5f7c04abc742e0b59fecd13e8c77e`였고 head는 각 Git head와 일치했으며 본문·서식·ID·receipt와 pending 0을 확인했습니다. 같은 프로세스에서 BASE 후 FIX 순서로 실행했고 다른 로컬 테스트도 진행 중이었으므로 OS/JIT와 스케줄링 영향을 포함하는 비교 표본입니다. 연속 원격 변경 회귀는 `50db0fc` 소스 아카이브에 최신 테스트와 fixture만 얹어 실패를 재확인했습니다. Deno 2.5.6의 별도 합성 보조 검사에서도 독립 수신 4건 뒤 같은 큰 명령과 문서 편집의 결과 보존을 확인했습니다(첫 실행 83.841ms, 워밍 후 68.357~72.833ms). Deno 보조 검사는 PG/Git I/O를 포함하지 않으며 이 Node/Deno 수치는 실제 Supabase CPU 상한 내 완료의 증거가 아닙니다. 실제 서비스·데이터·리스·outbox는 변경하지 않았습니다.

후속 수정의 최종 소스는 `TEST_PG_BIN=/tmp/graeboard-pg18/bin npm test` **702건 통과·실패/skip 0건**, `npm run build`·`npm run build:edge`, 변경 코드 Prettier와 `git diff --check`를 통과했습니다. 별도 동일 자료 복원 비교에서 최초 기준 `b87155c` 대비 최종 수정은 큰 명령 파싱 10→1회, 총 Node CPU 909.651→279.684ms, 최대 실행 CPU 909.651→233.696ms, 1→2회 실행으로 pending 0이 됐고 최종 stateHash `5be63bfc70429764cc5e9dfae44f4bc29419cdb60ed1321ed66e5d0c38649e03`가 일치했습니다. 위 50db0fc 비교와 서로 다른 표본이므로 CPU 수치를 혼합하지 않습니다. 기존 개발 안내의 표 전체 정렬에서 Prettier 경고가 기준 커밋에서도 재현되어 관련 없는 표 재서식은 하지 않았습니다. 화면 변경은 없어 브라우저 검사는 추가하지 않았으며 실제 Supabase의 단일 큰 명령 완료와 계속되는 원격 변경 중 발신 진척은 승인된 개발 배포 뒤 기존 데이터의 자연 재시도로 확인해야 합니다.

2026-11-13 충돌 보관함 목록에서 값 분리: 운영 외부 사이트의 충돌 보관함이 `HTTP 546 · WORKER_RESOURCE_LIMIT`로 열리지 않았습니다. 목록이 해결된 것까지 모든 충돌의 `base`·`current`·`desired`를 읽고 사본을 평문으로 풀어 보냈기 때문입니다. 목록은 값 없이 요약만 보내고, 값은 충돌 하나를 펼칠 때 `GET /api/teams/:id/sync/conflicts/:conflictId`로 읽습니다. 외부 서버는 PostgreSQL의 jsonb 연산으로 요약을 만들어 값을 파싱하지 않으며, 저장된 해결이 있는 충돌만 전체를 읽어 고른 방법을 판정합니다. 사내 서버도 같은 응답 형식과 단건 경로를 갖습니다(`conflictSummary`). 화면은 펼칠 때 값을 받아 비교를 그리고, 받지 못하면 그 이유와 함께 값 없이도 해결 방법을 고를 수 있다고 안내합니다. 직접 고치기만 값이 있어야 켜집니다. 닫힌 카드의 제목은 겹친 항목 대신 지금 값의 모든 작성자로 만듭니다. 저장 형식과 해결 API는 바뀌지 않습니다. `tests/sync/integration/sync-integration.test.mjs`·`sync-resolve.test.mjs`·`worker-sync-integration.test.mjs`(실제 PostgreSQL)가 목록에 값이 없고 단건이 요약과 같은 내용에 값을 더한 것인지, 없는 충돌이 404인지 확인하고, `tests/browser/sync/data-sync.spec.ts`가 펼친 충돌만 요청하는지와 불러오기 실패(546) 뒤에도 해결이 저장되는지 확인합니다.

2026-11-13 외부 수신 운영자 이어받기: 운영 외부 서버가 사내 서버의 26.6MB 사본 이벤트에서 실행 한도(CPU 2초·메모리 256MB)로 계속 중단되어 `bd239085`에서 멈췄습니다. `scripts/sync/sync-external-import.mjs`에 `--catch-up`을 추가했습니다. 활성 팀의 평상시 수신(`runTeam`, 부분 경로·이미지 설치 포함)을 운영자 PC에서 실행 한도 없이 한 리스로 저장소 head까지 돌립니다. 연결이 `active`가 아니거나 설치 ID가 다르면 쓰기 전에 거절하고, 남은 리스는 최대 10분 기다립니다. 기본은 수신만 하며 `--publish`로 게시까지 합니다. 외부 서버의 동작과 저장 형식은 바뀌지 않습니다. `tests/sync/integration/worker-sync-integration.test.mjs`가 실제 PostgreSQL에서 커밋 6개(호스팅 실행 한 번의 상한 4개 초과)를 한 번에 받고 사내와 상태 해시가 같은지, 남은 리스를 기다리는지, 리스가 풀리지 않으면 상태를 바꾸지 않고 끝나는지, 다른 설치 ID를 거절하는지 확인합니다.

## 2026-11-16 — 해결 저장 후 공유 반영의 원문 재조회 제거

- 운영에서 해결 선택 37건(큰 덮어쓰기 2건·유지 35건)이 저장됐지만 공유 반영 37건이 대기 중인 상태를 확인했다. PostgreSQL 통계에서 충돌 식별 정보 조회가 평균 4,105.9ms·최대 47,147.5ms였고, 복제 DB의 기존 조회는 37건에서 임시 블록 27,999개를 기록했다. 목록에 사용하던 요약을 후속 투영의 신원 확인에는 사용하지 않은 누락이었다.
- 승인된 v4 요약에 원본 작업의 팀·저장소 식별자를 추가하고 후속 투영에서 우선 사용한다. 이전 요약과 누락된 요약은 원문을 읽는 호환 경로를 유지하며, 실제 공유 원문과 해결 선택은 바꾸지 않는다.
- 집중 회귀 2건 통과: 대용량 충돌의 저장·실패 롤백·중복·진짜 충돌·후속 투영·목록 조회와 기존 DB 요약 검증. 식별 정보 조회의 실제 PostgreSQL 실행계획에서 임시 쓰기 0·읽기 128블록 미만을 검사한다. 앱/Edge 빌드와 구조·의존 경계 검사 통과. 직전 릴리즈에서 전체 831건을 통과했고 이번 긴급 수정에서는 사용자 요청에 따라 관련 검사와 운영 데이터 재현에 집중했다.

- 운영에서 백업한 실제 해결 선택 37건을 별도 PostgreSQL/Git 복제본에 재현했다. Supabase Edge Runtime의 CPU 2초·메모리 256MiB 제한 아래 모든 공유 요청이 HTTP 200으로 끝났고 대기 37→0·열린 충돌 37→0을 확인했다. 운영 검증 결과와는 구분한다.

## 2026-11-16 — 대용량 충돌 해결 검증값의 반복 직렬화 제거

- 앞선 요약 조회 수정 배포 뒤 운영에서 `readSlice`·`reduce`까지 진행한 후 상태 합계 단계에서 CPU 한도에 도달하는 것을 확인했다. 운영 복구 완료로 판단하지 않고 후속 처리를 중지했다.
- DB에 이미 canonical 형식으로 저장된 충돌·entity payload를 실행 범위에서 동결하고 바이트를 재사용한다. 해결 표시만 바뀔 때 원문 나머지는 그대로 보존한다. 같은 바이트를 상태 합계·용량·DB 패치에서 재사용하며 수신 명령의 검증과 실제 공유 형식은 유지한다.
- 관련 검사 23건 통과: canonical 원문/해결 후 바이트와 전체·증분 상태 합계 일치, 캐시 해제·동결·용량, 실제 대용량 해결 저장 및 롤백, 프로토콜·SQL slice 해시. 500ms 실험에서는 첫 공유 요청이 한도에 도달했으며 CPU 1초·256MiB 제한으로 실제 운영 선택 37건을 재현해 모두 HTTP 200, 대기 0·충돌 0을 확인했다. 운영 반영 완료는 별도 검증한다.

## 2026-11-16 — 저장한 해결 선택의 자기 공유본 복구에서 투영 보존

- 운영은 이미 Git에 올라갔지만 DB 승인 전에 종료된 첫 해결을 다시 수신하는 경로였다. 앞선 검증값 수정 후에도 남은 37건·12MiB를 이미지/화면에 재투영하는 단계에서 CPU 한도를 초과해 복구 완료를 보고하지 않았다.
- 이미 로컬 화면에 반영한 해결 선택의 정확한 선두 묶음은 C로 이동해도 C+P가 같다. ID 순서·원문 해시를 수신과 커밋 트랜잭션에서 확인한 경우에만 기존 화면 투영을 유지한다. 해시 불일치 롤백, 순서 불일치의 기존 경로, 대기 용량 검사를 유지한다.
- 저장 대기 명령의 canonical 바이트를 예산·해시 계산에 재사용하며 본문 검증 성공으로 간주하지 않는다. 두 큰 명령의 합계가 8MiB를 넘는 경우를 위해 파싱 캐시를 16MiB·128개, 문자열 캐시를 48MiB로 제한한다. 저장 JSON 캐시는 16MiB로 유지한다. DB·Git·사내 저장 형식 변경은 없다.
- 관련 회귀 30건 통과(해시 불일치 검사의 오류 문구 정정 후 해당 통합 검사 재통과), 앱·Edge 빌드와 구조·의존 경계 검사 통과. 운영 선택 37건과 첫 게시 응답 유실 상태를 복제한 Supabase Edge Runtime에서 CPU 500ms·메모리 256MiB 제한으로 수신·후속 게시를 모두 HTTP 200, 대기 0·열린 충돌 0까지 확인했다. API로 선택을 저장한 통합 검사에서는 화면 payload·revision 보존 및 잘못된 승인 해시의 전체 롤백을 확인했다. 운영 복구 여부는 배포 뒤 별도로 확인한다.


## 2026-11-29 팀 변경 이력과 완료 발신 기록의 7일 보관

사내 SQLite와 외부 PostgreSQL에 같은 168시간 기준을 적용하고, 운영 설정에 지정한 팀의 변경 이력과 영수증으로 확인한 완료 발신 기록을 정리하도록 했다. 사내 재시도 참조와 미전송·충돌 의존성, 최신 발신 순번을 보호한다. 두 DB에서 만료 경계·실행 중 잠금·해시 불일치·영수증 누락·미해결 참조·반복 실행을 검증했다.

## 2026-11-29 외부 팀의 저장 재시도 응답과 식별 정보 7일 보관

외부 예약 작업에 팀별 재시도 정리를 추가했다. 서버 저장 시각을 기준으로 만료된 행 전체를 삭제하며, 엑셀 가져오기는 이전 응답이 사라진 뒤에도 기존 업무 ID를 대조해 편집한 내용을 보호한다. PostgreSQL에서 168시간 경계, 팀 격리, 반복 실행, 분할 삭제와 실제 가져오기 재시도를 검증했다.

## 2026-11-29 외부 화면 갱신 알림 자동 정리

팀별 예약 작업에 화면 갱신 알림을 추가했다. 운영자가 지정한 외부 팀에서 최근 7일과 최신 1,000건을 보존한다. 실제 PostgreSQL에서 7일 경계, 최근 알림이 1,000건을 넘는 경우, 오래된 알림만 남은 팀, 다른 팀 격리, 250건 단위 반복 실행과 삭제된 커서에서의 셀 화면 복구 응답을 확인했다.
