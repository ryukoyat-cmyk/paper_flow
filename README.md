# paper_flow

영어 논문을 **표·그림·참고문헌·부록까지** 한국어로 번역해 MD 파일과 PDF 파일을 만드는 Claude Code 플러그인입니다.
제미나이(Antigravity CLI)가 번역하고, 코덱스(Codex CLI)가 원문과 대조해 검토하며, 클로드 코드가 팀장으로 전체를 판정하고 조립합니다.

## 워크플로우

```mermaid
flowchart TD
    A[논문 PDF] --> B{전송 동의<br/>유일한 확인}
    B --> C[클로드: 원문 정리<br/>본문 · 표 · 그림 · 참고문헌 · 부록]
    C --> D[누락 구간 검사]
    D --> E[제미나이: 용어 후보 → 클로드: 용어집 확정]
    E --> F[제미나이: 번역, 4조각 병렬]
    F --> G[코덱스: 원문 대조 검토]
    G --> H[제미나이: 지적 반영 또는 반박]
    H --> I[코덱스: 용어 일관성 검사]
    I --> J[클로드: 팀장 판정<br/>표 수치 대조 · 표본 대조]
    J --> K[조립: 표·그림 배치, 참고문헌·부록]
    K --> L[MD + PDF]
```

| 담당 | 하는 일 | 기본 모델 |
|---|---|---|
| 클로드 코드 | 원문 정리, 표 전사, 용어집 확정, 판정, 조립 | 사용 중인 모델 |
| 제미나이 (`agy`) | 용어 후보, 번역, 지적 반영 | `gemini-4-hydrogen-medium` |
| 코덱스 (`codex`) | 검토, 용어 일관성 | `gpt-6.1-terra` |

- 참고문헌과 코드는 번역하지 않고 원문 그대로 싣습니다.
- 그림은 원본 이미지를 넣고, 그림 속 영어는 대응표로 옮깁니다.
- 중단되면 같은 명령으로 남은 조각만 다시 처리합니다.

## 설치

Claude Code 에서:

```
/plugin marketplace add ryukoyat-cmyk/paper_flow
/plugin install paperflow@paper-flow
/reload-plugins
/paperflow:setup
```

`/paperflow:setup` 은 도구를 점검하고, 동의를 받은 뒤 Codex CLI 와 OpenAI 의 [Codex 플러그인](https://github.com/openai/codex-plugin-cc)을 설치합니다.
Antigravity CLI 설치와 두 서비스 로그인은 직접 해야 합니다. Antigravity 에는 공식 Claude Code 플러그인이 없어 CLI 를 호출합니다.

## 필요한 것

- Claude Code, Node.js 18 이상
- ChatGPT 계정 (Codex CLI), Google 계정 (Antigravity CLI)
- `pdftotext` (윈도우는 Git for Windows 에 포함, 그 밖에는 Poppler 또는 Xpdf)
- Chrome 또는 Edge (PDF 만들기)

## 사용

```
/paperflow:paperflow 논문.pdf
```

결과는 현재 폴더의 `번역결과/`, 작업 파일은 `paperflow_runs/` 에 생깁니다.

## 알아 둘 점

- **논문 텍스트가 Google 과 OpenAI 로 전송됩니다.** 미발표 원고, 심사 중인 원고, 개인정보나 기밀이 든 문서는 보내기 전에 권한을 확인하세요.
- Codex 의 읽기 전용 모드는 **파일 쓰기를 막을 뿐, 작업 폴더 밖의 파일 읽기까지 막지 않습니다.** 민감한 파일이 있는 컴퓨터에서는 이 점을 고려하세요. 이 플러그인은 빈 임시 폴더에서 호출하고 논문 텍스트만 전달하지만, 완전한 격리는 아닙니다.
- 신뢰할 수 없는 PDF 에는 AI 를 속이려는 지시문이 숨어 있을 수 있습니다.
- AI 번역본입니다. 인용하기 전에 원문을 확인하세요. 검토 지적이 없어도 오류가 없다는 뜻은 아닙니다.
- 번역본을 공개·배포하기 전에 원문의 저작권과 이용 조건을 확인하세요.
- 각 서비스의 사용량 한도와 약관은 본인 계정에 적용됩니다. [Antigravity FAQ](https://antigravity.google/docs/faq)

## 시험한 범위

- Windows 11 에서만 시험했습니다. macOS·Linux 는 시험하지 않았고, 그림 자르기 스크립트(`render_pages.ps1`)는 윈도우 전용입니다.
- 영어 논문(글자를 추출할 수 있는 PDF)만 대상입니다. 스캔본과 다른 언어는 지원하지 않습니다.
- 여러 논문을 한 번에 처리하는 경로는 충분히 시험하지 않았습니다.

## 라이선스

[MIT](LICENSE). 번역 대상 논문과 번역 결과물에는 이 라이선스가 적용되지 않습니다. 원문의 저작권과 이용 조건을 따르세요.
