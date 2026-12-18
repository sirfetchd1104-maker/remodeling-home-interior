# 리모델링 홈 인테리어 · B안

브랜치 **develop**의 [preview/](preview/)가 테스트 페이지입니다. 루트 파일은 기존 운영본을 보존한 것입니다. 이 브랜치에 공개 배포 작업이나 운영 전송 기능을 추가하지 않았습니다. GitHub 저장소는 공개 상태이므로 비밀 키와 고객 데이터는 커밋하지 마세요.

## PC 없이 작업하기

Codex Cloud의 Default environment에서 이 저장소를 복제하고 develop을 기준으로 작업하세요. 저장소가 이미 열려 있다면 먼저 git status와 git branch --show-current로 작업 상태를 확인하세요. 검토용 변경은 develop을 대상으로 제출합니다. 기본 브랜치는 운영용 master입니다.

## 실행과 검증

Node.js 16 이상으로 실행합니다. 패키지 설치, 환경 변수, 별도 네트워크 연결은 필요하지 않습니다.

- 일반 검사 — node tools/preview.cjs check
- 내장 모듈 구문 검사 포함 — node --experimental-vm-modules tools/preview.cjs check
- 미리보기 — node tools/preview.cjs serve
- 브라우저에서 http://127.0.0.1:4173/ 을 열어 방문합니다. 이 주소는 실행 중인 컴퓨터 안에서만 유효합니다. 원격 검토 시에는 화면 캡처 또는 preview 폴더 압축 파일을 요청하세요.
- PC와 모바일에서 시공 전후 비교, 동작 제어, 타일 색상 변경, 3D 바닥색과 수량표, 상담 초안 전달을 확인합니다.

## 파일

- preview/index.html, motion.css, motion.js — 홈페이지와 모션
- preview/simulator.html — 3D 타일 시뮬레이터
- preview/compare.html — 모델 개선 전후 비교
- preview/images, pretendard.woff2, OFL.txt — 이미지, 글꼴과 이용 조건

3D 화면은 오프라인에서도 열 수 있도록 JavaScript 모듈을 HTML 안에 포함합니다. 새 작업 복사본에서 node tools/preview.cjs unpack 을 한 번 실행하면 .preview-edit/에 모듈이 풀립니다. 기존 파일이 있으면 덮어쓰지 않습니다. 시뮬레이터는 simulator/systems/ObjectGeometries.js, 비교 화면의 개선 모델은 compare/fresh.mjs를 편집합니다. 모듈 이름은 해당 HTML의 import map을 따릅니다. 수정 후 node tools/preview.cjs pack 과 검사를 실행하세요. 변경된 HTML을 커밋하고 임시 폴더는 제외하세요.
