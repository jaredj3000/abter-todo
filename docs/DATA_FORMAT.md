# 데이터 형식 (tasks.json)

앱의 모든 데이터는 JSON 파일 하나에 있다. 기본 위치는 `문서\ABTER Todo\tasks.json`이고, 트레이 메뉴 → 데이터 폴더 바꾸기로 옮길 수 있다.

```json
{
  "version": 1,
  "updatedAt": "2026-12-18T02:00:00.000Z",
  "tasks": [ { ...task }, ... ]
}
```

## task

| 필드 | 형식 | 설명 |
|---|---|---|
| `id` | string | 고유값. 영문·숫자·`_-.~:@+`, 100자 이내 |
| `title` | string | 제목 (필수) |
| `notes` | string | 메모 |
| `due` | `YYYY-MM-DD` \| null | 다음 기한. 반복 업무는 **다음 회차 날짜** |
| `rrule` | string | 반복 규칙(RFC 5545 부분집합). 없으면 `""` |
| `status` | `todo` \| `done` | 반복 업무는 완료해도 `todo`로 남고 `due`가 다음 회차로 넘어간다 |
| `remindAt` | `HH:MM` | 알림 시각. `due`나 `myDay`가 오늘인 날 그 시각에 알림. 없으면 필드를 두지 않는다 |
| `stage` | `doing` \| `waiting` | 진행 상태(진행 중·대기). 할 일 상태면 필드를 두지 않는다. 완료하면 지운다 |
| `stageAt` | `YYYY-MM-DD` | `stage`를 바꾼 날 |
| `subtasks` | `{id, title, done}[]` | 하위 항목. 반복 업무는 완료할 때 전부 `done: false`로 되돌린다 |
| `links` | `{title, url}[]` | 관련 링크. `url`은 `http(s)://` 주소나 파일·폴더 전체 경로 |
| `priority` | 1–4 | 1 긴급, 2 높음, 3 보통, 4 없음 |
| `labels` | string[] | 라벨(법인명, `수시` 등) |
| `assignee` | string | 담당 |
| `myDay` | `YYYY-MM-DD` \| null | 이 날짜의 "오늘 할 일"에 직접 추가된 경우 |
| `history` | `{due, doneAt, skipped?}[]` | 완료·건너뜀 기록(최근 40개) |
| `project` | string | 기본 `총무` |
| `source` | string | `local`, `import`, `google`, `slack`, `인수인계서` 등 |
| `sourceUrl` | string | 슬랙에서 가져온 경우 원문 링크 |
| `externalId` | string | 나중에 옮길 협업툴의 이슈 번호 |
| `createdAt`, `updatedAt` | ISO 8601 | |
| `doneAt` | `YYYY-MM-DD` | 반복 아닌 업무를 끝낸 날 |

## rrule

지원하는 키: `FREQ`(`DAILY`·`WEEKLY`·`MONTHLY`·`YEARLY`), `INTERVAL`, `BYMONTHDAY`(`-1`은 말일).

| 뜻 | rrule |
|---|---|
| 매월 25일 | `FREQ=MONTHLY;INTERVAL=1;BYMONTHDAY=25` |
| 매월 말일 | `FREQ=MONTHLY;INTERVAL=1;BYMONTHDAY=-1` |
| 분기(3·6·9·12월 1일) | `FREQ=MONTHLY;INTERVAL=3;BYMONTHDAY=1` + `due`를 3·6·9·12월 중 하나로 |
| 반기(4월·10월 6일) | `FREQ=MONTHLY;INTERVAL=6;BYMONTHDAY=6` |
| 매년 3월 10일 | `FREQ=YEARLY;INTERVAL=1;BYMONTHDAY=10` + `due`를 3월 10일로 |
| 매주 | `FREQ=WEEKLY;INTERVAL=1` (`due`의 요일 기준) |

다음 회차 = `due`에 INTERVAL만큼 더하고, `BYMONTHDAY`가 그 달에 없으면 그 달 말일.
