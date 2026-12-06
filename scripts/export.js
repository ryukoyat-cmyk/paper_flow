// 번역 마크다운을 MD 와 PDF 두 파일로 내보낸다. 외부 전송 없음.
//   node export.js <번역.md> <파일이름> [머리말.md]
// 결과: 현재 폴더의 번역결과/<파일이름>.md, .pdf (PAPERFLOW_OUT 으로 변경 가능)
'use strict';
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const platform = require('./platform.js');

const OUT = path.resolve(process.env.PAPERFLOW_OUT || '번역결과');

// 논문 본문은 신뢰할 수 없는 입력이므로 HTML 을 모두 이스케이프한다.
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = (s) => esc(s)
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  .replace(/(^|[\s(|])\*([^*\n]+)\*/g, '$1<em>$2</em>');
const cells = (row) => row.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());

// 그림은 결과 폴더 안의 PNG 만 PDF 에 넣는다.
function image(alt, rel) {
  const file = path.resolve(OUT, rel);
  if (!file.startsWith(path.resolve(OUT) + path.sep) || !/\.png$/i.test(file) || !fs.existsSync(file)) {
    throw new Error(`그림을 넣을 수 없습니다: ${rel}`);
  }
  return `<img alt="${esc(alt).replace(/"/g, '&quot;')}" src="data:image/png;base64,${fs.readFileSync(file).toString('base64')}">`;
}

function textBlock(b) {
  const h = b.match(/^(#{1,6})\s+(.*)$/);
  if (h) return `<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`;
  const img = b.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
  if (img) return image(img[1], img[2]);
  const lines = b.split('\n');
  if (lines.length > 1 && lines.every((l) => l.startsWith('|')) && /^[|\s:-]+$/.test(lines[1])) {
    const row = (l, tag) => `<tr>${cells(l).map((c) => `<${tag}>${inline(c)}</${tag}>`).join('')}</tr>`;
    return `<table><thead>${row(lines[0], 'th')}</thead><tbody>${lines.slice(2).map((l) => row(l, 'td')).join('')}</tbody></table>`;
  }
  if (b.startsWith('$$')) return `<pre>${esc(b)}</pre>`;
  if (lines.every((l) => l.startsWith('> '))) return `<blockquote>${lines.map((l) => inline(l.slice(2))).join('<br>')}</blockquote>`;
  if (lines.every((l) => /^[-*] /.test(l))) return `<ul>${lines.map((l) => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`;
  return `<p>${lines.map(inline).join('<br>')}</p>`;
}

// 코드 블록은 안에 빈 줄이 있으므로 먼저 떼어 낸다.
function toHtml(md) {
  return md.split(/^(\x60\x60\x60\w*\n[\s\S]*?\n\x60\x60\x60)$/m).map((part, i) => (i % 2
    ? `<pre>${esc(part.split('\n').slice(1, -1).join('\n'))}</pre>`
    : part.split(/\n{2,}/).map((x) => x.trim()).filter(Boolean).map(textBlock).join('\n'))).join('\n');
}

function main() {
  const [input, name, header] = process.argv.slice(2);
  if (!input || !name || /[\\/:*?"<>|]/.test(name)) throw new Error('사용법: node export.js <번역.md> <파일이름> [머리말.md]');
  const read = (p) => fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/<!--[\s\S]*?-->/g, '').trim();
  const md = `${header ? `${read(header)}\n\n` : ''}${read(input)}\n`;
  const browser = platform.browser();
  if (!browser) throw new Error('PDF 를 만들 Chrome 또는 Edge 를 찾지 못했습니다.');

  fs.mkdirSync(OUT, { recursive: true });
  const mdOut = path.join(OUT, `${name}.md`);
  const pdfOut = path.join(OUT, `${name}.pdf`);
  fs.writeFileSync(mdOut, md, 'utf8');

  // 사용자의 브라우저 프로필을 건드리지 않도록 임시 프로필을 쓴다.
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'paperflow-'));
  const html = path.join(tmp, 'doc.html');
  fs.writeFileSync(html, `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:">
<style>
@page { size: A4; margin: 22mm 20mm; }
body { font-family: 'Malgun Gothic', 'Apple SD Gothic Neo', 'Noto Sans CJK KR', sans-serif; font-size: 10.5pt; line-height: 1.75; word-break: keep-all; overflow-wrap: anywhere; }
h1 { font-size: 17pt; line-height: 1.4; } h2 { font-size: 13.5pt; margin-top: 1.8em; } h3 { font-size: 11.5pt; margin-top: 1.4em; }
h1, h2, h3 { break-after: avoid; }
p { margin: 0 0 .8em; text-align: justify; }
blockquote { margin: 0 0 1.5em; padding: .6em 1em; background: #f2f2f2; font-size: 9.5pt; }
pre { white-space: pre-wrap; font-family: Consolas, monospace; font-size: 8.5pt; line-height: 1.45; }
table { width: 100%; border-collapse: collapse; margin: 0 0 1.5em; font-size: 8pt; line-height: 1.4; border-top: 1.5px solid #000; border-bottom: 1.5px solid #000; }
th { border-bottom: 1px solid #000; } th, td { padding: 2px 4px; text-align: left; vertical-align: top; overflow-wrap: normal; }
tr { break-inside: avoid; }
img { max-width: 100%; max-height: 190mm; display: block; margin: 1em auto; break-inside: avoid; }
</style></head><body>${toHtml(md)}</body></html>`, 'utf8');
  if (fs.existsSync(pdfOut)) fs.unlinkSync(pdfOut);
  spawnSync(browser, ['--headless=new', '--disable-gpu', `--user-data-dir=${path.join(tmp, 'profile')}`,
    '--no-pdf-header-footer', `--print-to-pdf=${pdfOut}`, pathToFileURL(html).href], { timeout: 90000, stdio: 'ignore' });
  // 브라우저가 먼저 끝나도 파일 크기가 더 늘지 않을 때까지 최대 60초 기다린다.
  let last = -1;
  for (let i = 0; i < 60; i++) {
    const size = fs.existsSync(pdfOut) ? fs.statSync(pdfOut).size : 0;
    if (size > 1000 && size === last) break;
    last = size;
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1000);
  }
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* 임시 폴더가 잠겨 있으면 남겨 둔다 */ }
  if (!fs.existsSync(pdfOut) || fs.statSync(pdfOut).size < 1000) throw new Error('PDF 생성에 실패했습니다. 같은 이름의 PDF 가 열려 있는지 확인하세요.');
  console.log(`${mdOut}\n${pdfOut}`);
}

try { main(); } catch (e) { console.error(`[중단] ${e.message}`); process.exitCode = 1; }
