// 외부 호출이 없는 처리: 조각 나누기, 수식 보호, 기계 검사, 응답 해석, 수정 반영
'use strict';

const CHUNK_CHARS = 3000;

function splitReferences(text) {
  const m = text.match(/^(#{1,6}\s*)?(\d+\.?\s*)?(references|bibliography|참고\s*문헌)\s*$/im);
  if (!m) return { body: text.trim(), references: '' };
  return { body: text.slice(0, m.index).trim(), references: text.slice(m.index).trim() };
}

// 문단 단위로 묶는다. 코드 블록과 수식 블록 안의 빈 줄에서는 자르지 않는다.
function paragraphs(text) {
  const out = [];
  let buf = [];
  let fence = false;
  let math = false;
  const flush = () => { if (buf.length) out.push(buf.join('\n')); buf = []; };
  for (const line of text.split('\n')) {
    if (/^\s*```/.test(line)) fence = !fence;
    if (!fence && (line.split('$$').length - 1) % 2) math = !math;
    if (!line.trim() && !fence && !math) flush();
    else buf.push(line);
  }
  flush();
  return out;
}

function chunk(text, size = CHUNK_CHARS) {
  const out = [];
  let buf = [];
  let len = 0;
  const flush = () => { if (buf.length) out.push(buf.join('\n\n')); buf = []; len = 0; };
  for (const p of paragraphs(text)) {
    const heading = /^#{1,6}\s/.test(p);
    if (len && (len + p.length > size || (heading && len > size / 3))) flush();
    buf.push(p);
    len += p.length;
  }
  flush();
  return out;
}

function protect(text) {
  const math = [];
  const safe = text.replace(/```[\s\S]*?```|\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|\$(?![\s\d])[^$\n]*?[^\s\\]\$/g,
    (m) => { math.push(m); return `⟦M${math.length}⟧`; });
  return { text: safe, math };
}

const restore = (text, math) => text.replace(/⟦M(\d+)⟧/g, (m, n) => (math[n - 1] === undefined ? m : math[n - 1]));

const numbers = (s) => (s.replace(/⟦M\d+⟧/g, ' ').replace(/(\d),(?=\d{3})/g, '$1').match(/\d+(\.\d+)?/g) || []);
const count = (list) => list.reduce((m, x) => m.set(x, (m.get(x) || 0) + 1), new Map());
function missing(a, b) {
  const have = count(b);
  return [...count(a)].filter(([k, n]) => (have.get(k) || 0) < n).map(([k]) => k);
}

function mechanicalCheck(source, target) {
  const warn = [];
  const marks = (s) => s.match(/⟦M\d+⟧/g) || [];
  const cites = (s) => s.match(/\[\d+(\s*[,–-]\s*\d+)*\]/g) || [];
  const lost = (label, list) => { if (list.length) warn.push(`${label}: ${list.join(', ')}`); };
  lost('번역문에서 빠진 수식·코드 표시', missing(marks(source), marks(target)));
  lost('번역문에 더 생긴 수식·코드 표시', missing(marks(target), marks(source)));
  lost('번역문에서 빠진 인용번호', missing(cites(source), cites(target)));
  lost('번역문에서 못 찾은 숫자(단위 환산이면 정상)', missing(numbers(source), numbers(target)));
  lost('원문에 없는 숫자(단위 환산이면 정상)', missing(numbers(target), numbers(source)));
  const a = paragraphs(source).length;
  const b = paragraphs(target).length;
  if (a !== b) warn.push(`문단 수 다름: 원문 ${a}, 번역 ${b}`);
  return warn;
}

function cleanTranslation(out) {
  const s = out.trim().replace(/^```\w*\n([\s\S]*)\n```$/, '$1').replace(/<\/?(source|translation)>/g, '').trim();
  if (!/[가-힣]/.test(s)) throw new Error('한국어 번역이 아닙니다.');
  return s;
}

const MARK = (id) => `<!-- ${id} -->`;
const join = (parts) => parts.map((p) => `${MARK(p.id)}\n\n${p.text}`).join('\n\n') + '\n';

// 윤문 과정에서 조각 표시가 사라지면 원문과 짝을 지을 수 없으므로 중단한다.
function split(text, ids) {
  const out = {};
  const at = ids.map((id) => text.indexOf(MARK(id)));
  at.forEach((pos, i) => {
    if (pos < 0 || (i && pos <= at[i - 1])) throw new Error(`번역 파일에서 조각 표시 ${MARK(ids[i])} 가 없거나 순서가 다릅니다.`);
  });
  ids.forEach((id, i) => {
    out[id] = text.slice(at[i] + MARK(id).length, i + 1 < ids.length ? at[i + 1] : undefined).trim();
    if (!out[id]) throw new Error(`조각 ${id} 의 번역이 비어 있습니다.`);
  });
  return out;
}

function parseArray(out) {
  const a = out.indexOf('[');
  const b = out.lastIndexOf(']');
  if (a < 0 || b < a) throw new Error('JSON 배열이 없습니다.');
  const v = JSON.parse(out.slice(a, b + 1));
  if (!Array.isArray(v) || v.some((x) => !x || typeof x !== 'object')) throw new Error('JSON 형식이 다릅니다.');
  return v;
}

function parseIssues(out) {
  // "[]" 앞뒤에 설명이 붙은 경우의 오인식을 막기 위해 필드를 확인한다.
  const v = parseArray(out);
  if (v.some((x) => !x.type || !x.explanation)) throw new Error('지적 항목에 type/explanation 이 없습니다.');
  return v;
}

function applyFixes(text, issues, answers) {
  const results = issues.map((issue) => {
    const a = answers.find((x) => Number(x.id) === issue.id);
    if (!a) return { issue, status: 'unanswered' };
    if (a.action === 'reject') return { issue, status: 'rejected', reason: a.reason };
    if (a.action !== 'fix' || typeof a.old !== 'string' || !a.old || typeof a.new !== 'string') return { issue, status: 'unapplied', answer: a };
    const marks = (s) => (s.match(/⟦M\d+⟧/g) || []).sort().join();
    if (text.split(a.old).length !== 2 || marks(a.old) !== marks(a.new)) return { issue, status: 'unapplied', answer: a };
    text = text.replace(a.old, () => a.new);
    return { issue, status: 'fixed', old: a.old, new: a.new };
  });
  return { text, results };
}

function describeIssue(id, r) {
  const label = { rejected: '번역가가 반박함', unapplied: '자동 반영 실패', unanswered: '답변 없음' }[r.status];
  const i = r.issue;
  return `- [ ] **${id}** [${i.type}/${i.severity}] ${label}\n  - 원문: ${i.source_quote || ''}\n  - 번역: ${i.target_quote || ''}\n  - 코덱스: ${i.explanation}`
    + (r.reason ? `\n  - 제미나이: ${r.reason}` : '')
    + (r.answer && r.answer.new ? `\n  - 제안 수정: ${r.answer.new}` : '');
}

module.exports = { splitReferences, paragraphs, chunk, protect, restore, mechanicalCheck, cleanTranslation, join, split, parseArray, parseIssues, applyFixes, describeIssue };
