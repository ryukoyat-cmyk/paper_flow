// 본문 정리에서 빠진 구간을 찾는다. 외부 전송 없음.
//   node check_coverage.js <pdftotext 결과.txt> <정리한.md> [정리한2.md ...]
// 표·그림·표지·참고문헌은 후보로 나올 수 있으니 목록을 읽고 판단한다.
'use strict';
const fs = require('fs');
const [raw, ...inputs] = process.argv.slice(2);
if (!raw || !inputs.length) { console.error('사용법: node check_coverage.js <추출.txt> <정리.md> ...'); process.exit(1); }
const words = (s) => s.replace(/-\r?\n/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ');
const have = words(inputs.map((f) => fs.readFileSync(f, 'utf8')).join('\n')).join('');
const all = words(fs.readFileSync(raw, 'utf8'));
let run = [];
const out = [];
for (let i = 0; i <= all.length; i += 6) {
  const g = all.slice(i, i + 6);
  if (g.length && !have.includes(g.join(''))) run.push(...g);
  else { if (run.length >= 24) out.push(run); run = []; }
}
if (run.length >= 24) out.push(run);
console.log(`누락 의심 구간 ${out.length}곳`);
for (const r of out) console.log(`- (${r.length}단어) ${r.slice(0, 30).join(' ')}`);
