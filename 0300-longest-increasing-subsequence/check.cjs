const assert = require('node:assert/strict');
const trace = require('./algorithm.js');
let cases = 0;

// Independent check: longest strictly increasing subsequence ending at each
// index, found by trying every subset of earlier indices.
function brute(nums) {
  const n = nums.length;
  const end = Array(n).fill(1);
  for (let mask = 1; mask < 1 << n; mask++) {
    const picked = [];
    for (let k = 0; k < n; k++) if (mask & (1 << k)) picked.push(k);
    const ok = picked.every((k, t) => !t || nums[picked[t - 1]] < nums[k]);
    if (ok) {
      const last = picked.at(-1);
      end[last] = Math.max(end[last], picked.length);
    }
  }
  return end;
}

function check(nums) {
  const frames = trace(nums);
  const last = frames.at(-1);
  const end = brute(nums);
  assert.deepEqual(last.dp, end);
  assert.equal(last.answer, Math.max(...end));
  // The shown chain is a real increasing subsequence of the answer length.
  assert.equal(last.chain.length, last.answer);
  last.chain.forEach((k, t) => {
    if (t) {
      assert.ok(last.chain[t - 1] < k);
      assert.ok(nums[last.chain[t - 1]] < nums[k]);
    }
  });
  let expectJ = 0;
  for (const f of frames) {
    if (f.phase === 'outer') expectJ = 0;
    if (f.phase === 'compare') {
      // j runs 0, 1, 2… < i in order; every j is compared.
      assert.equal(f.j, expectJ++);
      assert.ok(f.j < f.i);
      assert.equal(f.less, nums[f.j] < nums[f.i]);
    }
    if (f.phase === 'update') {
      assert.equal(f.cand, f.dp[f.j] + 1);
      assert.equal(f.dp[f.i], Math.max(f.old, f.cand));
    }
    if (f.phase === 'settled') {
      assert.equal(expectJ, f.i);
      assert.equal(f.dp[f.i], end[f.i]);
    }
  }
  cases++;
}

// Every array of length 1–6 over values 0–3 (covers ties and runs).
function arrays(len) {
  if (!len) return [[]];
  return arrays(len - 1).flatMap((a) => [0, 1, 2, 3].map((v) => [...a, v]));
}
for (let len = 1; len <= 6; len++) arrays(len).forEach(check);

let seed = 7;
const rand = (m) =>
  ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) >>> 16) % m;
for (let t = 0; t < 400; t++) {
  const len = 7 + rand(8);
  check(Array.from({length: len}, () => rand(199) - 99));
}

for (const [nums, answer] of [
  [[10, 9, 2, 5, 3, 7, 101, 18], 4],
  [[0, 1, 0, 3, 2, 3], 4],
  [[7, 7, 7, 7, 7, 7, 7], 1],
  [[1, 3, 6, 7, 9, 4, 10, 5, 6], 6],
  [[5, 4, 3, 2, 1], 1],
  [[42], 1],
]) {
  assert.equal(trace(nums).at(-1).answer, answer);
  cases++;
}

for (const nums of [
  [],
  [1.5],
  [1000],
  [-1000],
  ['1'],
  Array(17).fill(1),
  null,
]) {
  assert.throws(() => trace(nums));
}

console.log(
  `PASS: ${cases} cases; dp[i] matches a subset brute force, j scans ` +
    'every index below i in order, and the shown chain is increasing.',
);
