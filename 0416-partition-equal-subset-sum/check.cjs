const assert = require('node:assert/strict');
const trace = require('./algorithm.js');
let cases = 0;
// Brute force: try every subset.
function brute(nums) {
  const total = nums.reduce((a, b) => a + b, 0);
  for (let mask = 0; mask < 1 << nums.length; mask++) {
    let sum = 0;
    nums.forEach((n, i) => (sum += mask & (1 << i) ? n : 0));
    if (sum * 2 === total) return true;
  }
  return false;
}
function check(nums) {
  const frames = trace(nums);
  const last = frames.at(-1);
  assert.equal(last.answer, brute(nums));
  if (last.answer) {
    // The shown split really is half, with each number used once.
    assert.equal(new Set(last.pick).size, last.pick.length);
    const sum = last.pick.reduce((a, i) => a + nums[i], 0);
    assert.equal(sum, last.target);
  }
  let previous;
  for (const f of frames) {
    if (f.phase === 'pick') previous = f.dp;
    if (f.phase !== 'update') continue;
    // Reverse scan: dp[s - x] still holds last round's value.
    assert.equal(f.src, previous[f.from]);
    assert.equal(f.dp[f.s], f.before || f.src);
    assert.deepEqual(f.rounds.at(-1), f.dp);
  }
  cases++;
}
function enumerate(a, n) {
  if (a.length === n) return check(a);
  for (let v = 1; v <= 6; v++) enumerate([...a, v], n);
}
for (let n = 1; n <= 6; n++) enumerate([], n);
let seed = 7;
const rand = (m) =>
  ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) >>> 16) % m;
for (let i = 0; i < 3000; i++) {
  const nums = Array.from({length: 1 + rand(8)}, () => 1 + rand(20));
  if (nums.reduce((a, b) => a + b, 0) <= 60) check(nums);
}
assert.equal(trace([1, 5, 11, 5]).at(-1).answer, true);
assert.equal(trace([1, 2, 3, 5]).at(-1).answer, false);
assert.equal(trace([1]).at(-1).answer, false);
assert.equal(trace([2, 2]).at(-1).answer, true);
for (const n of [[], [0], [1.5], [21], Array(9).fill(1), Array(4).fill(20)]) {
  assert.throws(() => trace(n));
}
console.log(
  `PASS: ${cases} cases match brute-force subsets; every update reads the old dp[s − x].`,
);
