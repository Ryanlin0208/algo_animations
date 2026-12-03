const assert = require('node:assert/strict');
const trace = require('./algorithm.js');
let cases = 0;

// Every binary tree shape with n nodes, as {left, right} objects.
function shapes(n) {
  if (n === 0) return [null];
  const out = [];
  for (let k = 0; k < n; k++) {
    for (const left of shapes(k)) {
      for (const right of shapes(n - 1 - k)) out.push({left, right});
    }
  }
  return out;
}

// Gives each node a distinct value and returns the LeetCode array plus an
// independent parent map used by the oracle.
function serialize(shape) {
  let next = 10;
  const parent = new Map();
  const vals = [];
  (function label(node, up) {
    if (!node) return;
    node.val = next;
    next += 7;
    vals.push(node.val);
    parent.set(node.val, up);
    label(node.left, node.val);
    label(node.right, node.val);
  })(shape, null);
  const out = [];
  const queue = [shape];
  while (queue.length) {
    const node = queue.shift();
    out.push(node ? node.val : null);
    if (node) queue.push(node.left, node.right);
  }
  while (out.at(-1) === null) out.pop();
  return {array: out, parent, vals, shape};
}

function height(node) {
  return node ? 1 + Math.max(height(node.left), height(node.right)) : 0;
}

function ancestors(parent, v) {
  const list = [];
  for (let x = v; x !== null; x = parent.get(x)) list.push(x);
  return list;
}

function oracle(parent, p, q) {
  const up = new Set(ancestors(parent, p));
  return ancestors(parent, q).find((x) => up.has(x));
}

function check({array, parent, vals}, p, q) {
  const {nodes, frames} = trace(array, p, q);
  const val = (id) => (id === null ? null : nodes[id].val);
  assert.equal(val(frames.at(-1).value), oracle(parent, p, q));
  assert.equal(nodes.length, vals.length);
  for (const n of nodes) assert.equal(parent.get(n.val), val(n.parent));

  // What each call must return: p/q itself, the LCA when both are below,
  // the one that is below, or None.
  const inside = (v, top) => ancestors(parent, v).includes(top);
  const expect = (top) => {
    if (top === p || top === q) return top;
    const hasP = inside(p, top);
    const hasQ = inside(q, top);
    if (hasP && hasQ) return oracle(parent, p, q);
    return hasP ? p : hasQ ? q : null;
  };
  let depth = 0;
  const skipped = new Set();
  for (const f of frames) {
    assert.ok(Math.abs(f.stack.length - depth) <= 1);
    depth = f.stack.length;
    if (f.phase === 'call' && f.cur !== null) {
      assert.ok(!skipped.has(f.cur), 'visited a skipped node');
    }
    f.status.forEach((s, id) => s === 'skipped' && skipped.add(id));
    if ((f.phase === 'return' || f.phase === 'found') && f.cur !== null) {
      assert.equal(val(f.value), expect(val(f.cur)));
      assert.equal(f.ret[f.cur], f.value);
    }
    if (f.phase === 'receive') {
      const top = f.stack.at(-1);
      assert.equal(top.id, f.cur);
      assert.equal(top[f.fromSide], f.value);
    }
  }
  assert.equal(frames.at(-1).stack.length, 0);
  cases++;
}

for (let n = 2; n <= 7; n++) {
  for (const shape of shapes(n)) {
    if (height(shape) > 6) continue;
    const tree = serialize(shape);
    for (const p of tree.vals) {
      for (const q of tree.vals) if (p !== q) check(tree, p, q);
    }
  }
}

for (const [array, p, q, answer] of [
  [[3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], 5, 1, 3],
  [[3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], 7, 0, 3],
  [[3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], 5, 4, 5],
  [[3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], 6, 4, 5],
  [[1, 2], 1, 2, 1],
  [[1, null, 2, null, 3, null, 4], 2, 4, 2],
]) {
  const {nodes, frames} = trace(array, p, q);
  assert.equal(nodes[frames.at(-1).value].val, answer);
  cases++;
}

for (const [array, p, q] of [
  [[], 1, 2],
  [[null, 1], 1, 2],
  [[1], 1, 1],
  [[1, 2], 1, 1],
  [[1, 2], 1, 3],
  [[1, 1], 1, 1],
  [[1, null, null, 2], 1, 2],
  [[1, 2.5], 1, 2.5],
  [[1, 1000], 1, 1000],
  [Array.from({length: 21}, (_, i) => i), 0, 1],
  [[1, 2, null, 3, null, 4, null, 5, null, 6, null, 7], 1, 7],
]) {
  assert.throws(() => trace(array, p, q));
}

console.log(
  `PASS: ${cases} cases; every tree shape with 2–7 nodes (≤ 6 levels) ` +
    '× every (p, q) pair against an ancestor-set oracle, ' +
    'per-call return values, ' +
    'skipped subtrees and invalid inputs.',
);
