# ABTER Todo

총무 연간·반복 업무를 관리하는 가벼운 Windows 데스크톱 투두. MS To Do의 "오늘 할 일"과 Todoist의 빠른 입력·다가오는 일정을 섞었다. ABTER HUB의 로컬 TODO 시제품.

## 기능
- **한 줄 입력**: `소방점검 매년 3/10 #총무 !1`, `급여대장 매월 25일`, `4대보험 정산 매월 말일`, `주간회의 매주 월요일`
- **보기**: 오늘(직접 추가 포함) · 다가오는 7일 · 전체 · 연간(12개월) · 완료 기록 · 라벨별
- **반복**: 매일/매주/격주/매월/말일/분기/반기/매년/N개월마다. 체크하면 다음 회차로 넘어가고 기록이 남는다
- **트레이 상주**, `Ctrl+Alt+T`로 창 열기/숨기기, 윈도우 시작 시 실행, 항상 위
- **아침 알림**: 9시 이후 처음 켜졌을 때 오늘 할 일·지난 일정 개수
- **로컬 파일 저장**: `문서\ABTER Todo\tasks.json`. 밖에서 고치면 바로 반영(AI 에이전트용, `AGENTS.md` 참고). 하루 한 번 `backups\`에 사본
- **슬랙에서 가져오기**: 최근 3일간 나에게 온 DM·멘션 중 고른 것만 할 일로 추가. 사용자 토큰(`search:read`)이 필요하고 읽기만 한다. 토큰은 이 PC에 암호화해 저장
- **투두 복사**: 오늘 화면에서 완료·진행 목록을 텍스트로 복사
- **자동 업데이트**: GitHub Releases에 새 버전이 올라오면 받아서 재시작 시 적용

## 설치
Releases에서 `ABTER-Todo-Setup-x.y.z.exe`를 받아 실행. (코드 서명이 없어 처음엔 Windows SmartScreen이 뜨 수 있다 → 추가 정보 → 실행)

## 개발
```bash
npm install
npm start        # 개발 실행
npm test         # 렌더러 스모크 테스트
npm run dist     # 로컬에서 설치파일 빌드(dist/)
```

## 새 버전 내보내기
```bash
npm version patch        # 0.1.0 → 0.1.1, 커밋과 태그 v0.1.1 생성
git push --follow-tags   # GitHub Actions가 설치파일을 만들어 Releases에 올림
```
설치된 앱은 4시간마다(그리고 켤 때) 확인해서 새 버전을 내려받고, "재시작해서 업데이트"를 누르거나 앱을 끌 때 적용한다.

## 구조
```
src/main.js            메인 프로세스: 창, 트레이, 단축키, 파일 저장·감시, 업데이트, 알림
src/slack.js           슬랙 메시지 조회, 토큰 저장
src/preload.js         렌더러에 노출하는 API (load/save/onExternal …)
src/renderer/          화면 (index.html, app.js)
scripts/icons.js       앱 아이콘을 코드로 생성 (npm install 시 자동)
docs/DATA_FORMAT.md    tasks.json 형식
AGENTS.md              AI 에이전트가 파일을 고칠 때 규칙
```

> 회사 업무 데이터(tasks.json)는 저장소에 넣지 않는다. 저장소에는 코드만.
