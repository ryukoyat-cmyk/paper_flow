// 실행 파일 위치를 운영체제별로 찾는다. 외부 전송 없음.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');

const WIN = process.platform === 'win32';
const first = (list) => list.find((p) => p && fs.existsSync(p));

// PATH 에서 실행 파일을 찾는다. 윈도우의 .cmd 래퍼는 셸이 필요해 쓰지 않는다.
const onPath = (name) => first((process.env.PATH || '').split(path.delimiter)
  .map((d) => path.join(d, WIN ? `${name}.exe` : name)));

function agy() {
  return first([process.env.PAPERFLOW_AGY,
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'agy', 'bin', 'agy.exe'),
    path.join(os.homedir(), '.local', 'bin', 'agy')]) || onPath('agy');
}

// [실행 파일, 앞에 붙일 인자]. 찾지 못하면 null.
function codex() {
  const js = (root) => root && path.join(root, 'node_modules', '@openai', 'codex', 'bin', 'codex.js');
  const found = first([process.env.PAPERFLOW_CODEX_JS,
    js(process.env.APPDATA && path.join(process.env.APPDATA, 'npm'))]);
  if (found) return [process.execPath, [found]];
  const bin = onPath('codex');
  return bin ? [bin, []] : null;
}

function browser() {
  const pf = process.env.ProgramFiles || '';
  const pf86 = process.env['ProgramFiles(x86)'] || '';
  // Edge 는 PDF 를 다 쓰기 전에 종료하는 경우가 있어 Chrome 을 먼저 쓴다.
  return first([process.env.PAPERFLOW_BROWSER,
    WIN && path.join(pf, 'Google/Chrome/Application/chrome.exe'),
    WIN && path.join(pf86, 'Microsoft/Edge/Application/msedge.exe'),
    WIN && path.join(pf, 'Microsoft/Edge/Application/msedge.exe'),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']) || onPath('google-chrome') || onPath('chromium');
}

// API 키 값이 오류 메시지에 섞여 나오지 않게 가린다.
const redact = (s) => String(s).replace(/(sk-|AIza|ya29\.)[A-Za-z0-9._-]{8,}/g, '[가림]')
  .replace(/(Bearer\s+)[A-Za-z0-9._-]+/gi, '$1[가림]');

module.exports = { agy, codex, browser, redact };
