const assert = require('node:assert/strict');
const trace = require('./algorithm.js');
let cases = 0;
const count = (s, c) => [...s].filter((x) => x === c).length;
// Brute force: try every subset.
function brute(strs, m, n) {
  let best = 0;
  for (let mask = 0; mask < 1 << strs.length; mask++) {
    let z = 0;
    let o = 0;
    let size = 0;
    strs.forEach((s, i) => {
      if (mask & (1 << i)) {
        z += count(s, '0');
        o += count(s, '1');
        size++;
      }
    });
    if (z <= m && o <= n) best = Math.max(best, size);
  }
  return best;
}
function check(strs, m, n) {
  const frames = trace(strs, m, n);
  const last = frames.at(-1);
  assert.equal(last.answer, brute(strs, m, n));
  // The shown subset is valid and has the answer's size.
  assert.equal(new Set(last.pick).size, last.answer);
  assert.ok(last.pick.reduce((a, k) => a + count(strs[k], '0'), 0) <= m);
  assert.ok(last.pick.reduce((a, k) => a + count(strs[k], '1'), 0) <= n);
  let previous;
  for (const f of frames) {
    if (f.phase === 'count') previous = f.most;
    if (f.phase !== 'update') continue;
    // Reverse scan: the source cell still holds last round's value.
    assert.equal(f.take, previous[f.from[0]][f.from[1]] + 1);
    assert.equal(f.most[f.i][f.j], Math.max(f.keep, f.take));
    assert.deepEqual(f.rounds.at(-1), f.most);
  }
  cases++;
}
let seed = 11;
const rand = (k) =>
  ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) >>> 16) % k;
for (let t = 0; t < 4000; t++) {
  const strs = Array.from({length: 1 + rand(6)}, () =>
    Array.from({length: 1 + rand(5)}, () => rand(2)).join(''),
  );
  check(strs, rand(7), rand(7));
}
for (const s of ['0', '1', '01', '10']) {
  for (let m = 0; m <= 2; m++) for (let n = 0; n <= 2; n++) check([s], m, n);
}
assert.equal(trace(['10', '0001', '111001', '1', '0'], 5, 3).at(-1).answer, 4);
assert.equal(trace(['10', '0', '1'], 1, 1).at(-1).answer, 2);
assert.equal(trace(['111', '000'], 1, 1).at(-1).answer, 0);
for (const [s, m, n] of [
  [[], 1, 1],
  [['2'], 1, 1],
  [[''], 1, 1],
  [['0'], -1, 1],
  [['0'], 7, 1],
  [['0'], 1.5, 1],
  [Array(7).fill('0'), 1, 1],
  [['000000000'], 1, 1],
]) {
  assert.throws(() => trace(s, m, n));
}
console.log(
  `PASS: ${cases} cases match brute-force subsets; every update reads last round's most[i − zeros][j − ones].`,
);
