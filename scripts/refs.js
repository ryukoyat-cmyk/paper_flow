// 참고문헌을 단(column) 단위로 뽑아 항목별로 이어 붙인다. 외부 전송 없음.
//   node refs.js <pdf> <첫쪽> <끝쪽> [단수 1|2] > refs.txt
// 자동 추출은 항목이 붙거나 갈라질 수 있으니 결과를 읽고 확인한다.
'use strict';
const { execFileSync } = require('child_process');
const [pdf, from, to, cols = '2'] = process.argv.slice(2);
if (!pdf || !from || !to) { console.error('사용법: node refs.js <pdf> <첫쪽> <끝쪽> [단수]'); process.exit(1); }
const text = (args) => execFileSync('pdftotext', ['-enc', 'UTF-8', '-layout', ...args, pdf, '-'], { encoding: 'utf8' });
const WIDTH = 612; // US Letter 폭(pt). A4 면 595.
const half = WIDTH / 2;
let lines = [];
for (let p = Number(from); p <= Number(to); p++) {
  for (const x of cols === '2' ? [0, half] : [0]) {
    const crop = cols === '2' ? ['-marginl', String(x), '-marginr', String(half - x)] : [];
    lines.push(...text(['-f', String(p), '-l', String(p), '-margint', '55', '-marginb', '57', ...crop])
      .replace(/\f/g, '').split(/\r?\n/).map((l) => l.trim()), '');
  }
}
const start = lines.findIndex((l) => /^(references|bibliography)\s*:?$/i.test(l));
lines = lines.slice(start + 1);
const blocks = [[]];
for (const l of lines) {
  if (!l) { if (blocks[blocks.length - 1].length) blocks.push([]); } else if (!/^\d{1,4}$/.test(l)) blocks[blocks.length - 1].push(l);
}
const join = (ls) => ls.reduce((a, l) => (!a ? l : a + (/[-‐/]$/.test(a) ? '' : ' ') + l), '').replace(/\s+/g, ' ');
const entries = [];
for (const b of blocks.filter((v) => v.length)) {
  const s = join(b);
  if (!entries.length || /^[\p{L}][^()]{0,200}\(\d{4}|^\[\d+\]/u.test(s)) entries.push(s);
  else entries.push(join([entries.pop(), s]));
}
console.log(entries.join('\n\n'));
console.error(`항목 ${entries.length}개`);
