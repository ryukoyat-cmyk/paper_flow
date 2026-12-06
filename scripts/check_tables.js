// 번역한 표의 수치 칸이 원문과 같은지 대조한다. 외부 전송 없음.
//   node check_tables.js <원문.md> <번역.md>
'use strict';
const fs = require('fs');
const [a, b] = process.argv.slice(2);
if (!a || !b) { console.error('사용법: node check_tables.js <원문.md> <번역.md>'); process.exit(1); }
const rows = (f) => fs.readFileSync(f, 'utf8').split(/\r?\n/).filter((l) => l.startsWith('|'))
  .map((l) => l.trim().slice(1, -1).split('|').map((s) => s.trim()));
const x = rows(a);
const y = rows(b);
let bad = x.length === y.length ? 0 : 1;
let checked = 0;
if (bad) console.log(`표 행 수가 다름: 원문 ${x.length}, 번역 ${y.length}`);
// 숫자, 부호, 유의성 표시, 빈 칸
const numeric = /^$|^--$|^[*<>=\-−]*\.?\d[\d.,%]*[∗*†]*$/;
x.forEach((r, i) => {
  if (!y[i]) return;
  if (r.length !== y[i].length) { bad++; console.log(`${i + 1}행: 칸 수가 다름`); return; }
  r.forEach((c, j) => {
    if (!numeric.test(c)) return;
    checked++;
    if (c !== y[i][j]) { bad++; console.log(`${i + 1}행 ${j + 1}칸: 원문 "${c}" / 번역 "${y[i][j]}"`); }
  });
});
console.log(`수치·빈칸 ${checked}개 대조, 불일치 ${bad}건`);
process.exitCode = bad ? 1 : 0;
