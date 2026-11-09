const assert = require('node:assert/strict');
const trace = require('./algorithm.js');
let cases = 0;
// Independent check: plain recursion over every first word.
function brute(s, words) {
  if (!s) return true;
  return words.some((w) => s.startsWith(w) && brute(s.slice(w.length), words));
}
function check(s, dict) {
  const frames = trace(s, dict);
  const last = frames.at(-1);
  assert.equal(last.answer, brute(s, dict));
  if (last.answer) {
    // The shown segmentation covers s exactly with dictionary words.
    assert.equal(last.cuts.map(([a, b]) => s.slice(a, b)).join(''), s);
    last.cuts.forEach(([a, b]) => assert.ok(dict.includes(s.slice(a, b))));
  }
  let expectJ = 0;
  for (const f of frames) {
    if (f.phase === 'outer') expectJ = 0;
    if (f.phase !== 'check') continue;
    // j runs 0, 1, 2… in order and stops right after the first hit.
    assert.equal(f.j, expectJ++);
    assert.equal(f.ok, f.dp[f.j] && dict.includes(f.piece));
    assert.equal(f.dp[f.i], false);
  }
  cases++;
}
const alpha = ['a', 'b'];
function strings(len) {
  if (!len) return [''];
  return strings(len - 1).flatMap((p) => alpha.map((c) => p + c));
}
const pool = [...strings(1), ...strings(2), ...strings(3)];
let seed = 11;
const rand = (m) =>
  ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) >>> 16) % m;
for (let len = 1; len <= 9; len++) {
  for (const s of strings(len)) {
    for (let t = 0; t < 4; t++) {
      const dict = Array.from({length: 1 + rand(4)}, () => pool[rand(14)]);
      check(s, dict);
    }
  }
}
assert.equal(trace('leetcode', ['leet', 'code']).at(-1).answer, true);
assert.equal(trace('applepenapple', ['apple', 'pen']).at(-1).answer, true);
assert.equal(
  trace('catsandog', ['cats', 'dog', 'sand', 'and', 'cat']).at(-1).answer,
  false,
);
assert.equal(trace('a', ['b']).at(-1).answer, false);
for (const [s, d] of [
  ['', ['a']],
  ['A', ['a']],
  ['a'.repeat(17), ['a']],
  ['ab', []],
  ['ab', ['a b']],
  ['ab', Array(11).fill('a')],
]) {
  assert.throws(() => trace(s, d));
}
console.log(
  `PASS: ${cases} cases match recursive search; j scans in order and stops at the first hit.`,
);
