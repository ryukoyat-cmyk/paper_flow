---
name: setup
description: paperflow 초기 설정. Codex CLI, OpenAI 의 Codex 플러그인, Antigravity CLI(agy), 로그인 상태를 점검하고 설치를 돕는다. "paperflow 설정", "paperflow setup", 번역 전 도구가 없다는 오류에 사용.
---

# paperflow 초기 설정

## 1. 점검
`node "${CLAUDE_PLUGIN_ROOT}/scripts/doctor.js"` 를 실행한다. Node.js 가 없으면 https://nodejs.org 설치를 안내하고 멈춘다.
`claude plugin list` 로 `codex@openai-codex` 설치 여부도 본다.

## 2. 설치 계획 확인
부족한 것만 모아 **한 번에** 보여 주고 설치 동의를 받는다. 모두 갖춰졌으면 5로 간다.

## 3. 동의 후 클로드가 실행
- Codex CLI 가 없으면: `npm install -g @openai/codex`
- Codex 플러그인이 없으면:
  - `claude plugin marketplace add openai/codex-plugin-cc`
  - `claude plugin install codex@openai-codex`
  `claude` 명령이 없는 환경이면 사용자에게 `/plugin marketplace add openai/codex-plugin-cc` 와 `/plugin install codex@openai-codex` 입력을 안내한다.
- 설치 후 `/reload-plugins` 를 안내한다.

## 4. 사용자가 직접 할 일
클로드는 아래를 대신하지 않는다(원격 설치 스크립트 실행, 로그인, 약관 동의).
- Antigravity CLI 설치. 공식 안내: https://antigravity.google/docs/getting-started/?tab=cli
  - Windows PowerShell: `irm https://antigravity.google/cli/install.ps1 | iex`
  - macOS / Linux: `curl -fsSL https://antigravity.google/cli/install.sh | bash`
- Antigravity 로그인: 터미널에서 `agy` 실행 후 브라우저 로그인.
- Codex 로그인: 터미널에서 `codex login` (ChatGPT 계정).

Antigravity 에는 공식 Claude Code 플러그인이 없어 CLI 를 직접 호출한다. 비공식 플러그인은 설치하지 않는다.
비밀번호·토큰·API 키는 대화창에 붙여 넣지 말라고 알린다.

## 5. 마무리
`doctor.js` 를 다시 실행해 결과를 보여 준다. 모두 `[확인]` 이면 `/paperflow:paperflow <논문.pdf>` 로 시작할 수 있다고 알린다.
이때 논문은 보내지 않는다.

알릴 것: 두 서비스의 사용량 한도와 약관은 사용자 본인 계정에 적용된다. Antigravity FAQ(https://antigravity.google/docs/faq)와 Codex 약관을 확인하도록 안내한다.
