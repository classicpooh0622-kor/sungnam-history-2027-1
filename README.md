# 역사 탐구 수업 웹앱

단원별로 성취기준 → 탐구 질문 → 핵심 내용 → 사료 → 용어 → 답하기 → 활동지·도서 추천을 한 화면에서 진행하는 수업용 웹앱입니다.
학생 기록은 클래스룸의 개인 문서에 붙여 넣는 방식이라, 이 사이트에는 학생 정보가 저장되지 않습니다.

## 파일 구성

```
index.html        화면 틀 (고칠 일 거의 없음)
style.css         디자인
app.js            동작 (고칠 일 거의 없음)
config.js         설정: 도서 데이터 위치, 타이머 시간
data/units.json   단원 목록
data/units/*.json 단원별 수업 자료 (단원마다 파일 1개)
data/books.json   도서 목록 (구글 시트를 쓰면 필요 없음)
```

## GitHub Pages에 올리기

1. GitHub에서 새 저장소(Repository)를 만듭니다. 예: `history-inquiry`
2. 저장소 화면의 **Add file › Upload files**로 이 폴더 안의 파일을 폴더 구조 그대로 끌어다 놓고 **Commit changes**를 누릅니다.
3. **Settings › Pages**에서 Source를 `Deploy from a branch`, Branch를 `main` / `(root)`로 정하고 저장합니다.
4. 1~2분 뒤 `https://<내아이디>.github.io/history-inquiry/` 주소가 생깁니다. 이 주소를 클래스룸에 올리면 됩니다.
   - 특정 단원으로 바로 보내려면: `...?unit=ws-04-01`

> 사이트는 공개됩니다. 학생 정보는 올리지 말고, 교과서 본문·사료를 올릴 때는 저작권을 확인하세요.

## 새 단원 추가하기

1. `data/units/ws-04-01.json`을 복사해 새 이름(예: `ws-04-02.json`)으로 저장하고 내용을 바꿉니다.
2. `data/units.json`에 한 줄을 추가합니다.

```json
{ "id": "ws-04-02", "label": "세계사 Ⅳ-2. 제2차 세계 대전", "file": "data/units/ws-04-02.json" }
```

단원 파일의 칸:

| 칸 | 내용 |
|---|---|
| `standard` | 재구성 성취기준 |
| `concepts` | 핵심 개념 (목록) |
| `questionStarters` | 질문 시작어 예시 |
| `summary` | 핵심 내용 카드 `{heading, text}` 목록 |
| `worksheetUrl` | 학습지 링크 (https로 시작, 없으면 비움) |
| `sources` | 사료 `{title, citation, text, questions[]}` 목록 |
| `terms` | 용어 `{term, def, extra}` — `extra: true`면 '추가 용어' 표시 |
| `activity` | 활동지 `{title, text}` |

## 도서 데이터

### 방법 A: `data/books.json` 파일 교체
`reviewed: true`인 책만 학생에게 보입니다. `units`에 단원 id를 넣으면 그 단원에서 검색할 때 위로 올라옵니다.

### 방법 B: 구글 시트 (추천 — 시트만 고치면 바로 반영)
1. 첫 줄(머리글)을 아래 이름 그대로 만듭니다.

   `제목 | 저자 | 출판사 | 청구기호 | ISBN | 표지 | 소개 | 목차 | 키워드 | 관련 단원 | 검토`

   - 목차: 장마다 줄바꿈하거나 `|`로 구분
   - 키워드·관련 단원: 쉼표로 구분
   - 검토: `N` 또는 `미검토`라고 쓴 책은 학생에게 숨겨짐
2. 시트에서 **파일 › 공유 › 웹에 게시 › (해당 시트) › 쉼표로 구분된 값(.csv)** 으로 게시하고 주소를 복사합니다.
3. `config.js`의 `booksCsvUrl: ''` 따옴표 안에 그 주소를 붙여 넣습니다.

## 학생 기록

- 학생이 쓴 질문·해석·답은 그 기기의 브라우저에만 임시 저장됩니다.
- 6단계의 **[내 기록 문서에 붙여넣을 내용 복사]** 버튼을 누르면 이번 차시 기록이 한 번에 복사됩니다. 클래스룸 개인 문서의 해당 차시 표에 붙여 넣게 안내하세요.
