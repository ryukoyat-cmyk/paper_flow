// 필요한 도구가 설치·로그인됐는지 확인한다. 논문 내용은 보내지 않는다.
'use strict';
const { spawnSync } = require('child_process');
const platform = require('./platform.js');

const run = (exe, args) => spawnSync(exe, args, { encoding: 'utf8', timeout: 60000, windowsHide: true });
const results = [];
const report = (name, ok, hint) => results.push({ name, ok, hint });

report('Node.js 18 이상', Number(process.versions.node.split('.')[0]) >= 18, 'https://nodejs.org 에서 설치');

const codex = platform.codex();
report('Codex CLI', !!codex, 'npm install -g @openai/codex');
if (codex) {
  const r = run(codex[0], [...codex[1], 'login', 'status']);
  report('Codex 로그인', r.status === 0, '터미널에서 codex login 실행 (직접 로그인)');
}

const agy = platform.agy();
report('Antigravity CLI(agy)', !!agy, 'https://antigravity.google 의 공식 안내로 설치');
if (agy) {
  const r = run(agy, ['models']);
  report('Antigravity 로그인과 gemini 모델', r.status === 0 && /gemini-/.test(r.stdout), '터미널에서 agy 를 실행해 직접 로그인');
}

report('pdftotext', run('pdftotext', ['-v']).error === undefined, 'Poppler 또는 Xpdf 설치 (윈도우는 Git for Windows 에 포함)');
report('Chrome 또는 Edge (PDF 만들기)', !!platform.browser(), 'Chrome 설치');

for (const r of results) console.log(`${r.ok ? '[확인]' : '[필요]'} ${r.name}${r.ok ? '' : ` → ${r.hint}`}`);
if (process.platform !== 'win32') console.log('[참고] 윈도우 외 환경은 시험하지 않았습니다. 그림 잘라내기(render_pages.ps1)는 윈도우 전용입니다.');
process.exitCode = results.every((r) => r.ok) ? 0 : 1;
