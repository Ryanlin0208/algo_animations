const $ = (id) => document.getElementById(id);
const source = `class Solution:
    def lowestCommonAncestor(self, root: 'TreeNode', p: 'TreeNode', q: 'TreeNode') -> 'TreeNode':
        if not root or root == p or root == q:
            return root

        left = self.lowestCommonAncestor(root.left, p, q)
        right = self.lowestCommonAncestor(root.right, p, q)

        if left and right:
            return root

        return left or right`;
source.split('\n').forEach((text, i) => {
  const row = document.createElement('span');
  row.className = text ? 'code-line' : 'code-line blank';
  const number = document.createElement('span');
  number.className = 'line-number';
  number.textContent = i + 1;
  row.append(number, document.createTextNode(text));
  $('code').append(row);
});

const UNIT = 58;
const LEVEL = 84;
let data;
let frames;
let step = 0;
let timer = null;
let width;
let height;

function pause() {
  clearInterval(timer);
  timer = null;
  $('play').textContent = step === frames?.length - 1 ? '重新播放' : '播放動畫';
}
function svg(tag, attrs, text) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (text !== undefined) el.textContent = text;
  return el;
}
const pos = (id) => ({
  x: 40 + data.nodes[id].x * UNIT,
  y: 40 + data.nodes[id].depth * LEVEL,
});
const ghostPos = ({parent, side}) => {
  const a = pos(parent);
  return {x: a.x + (side === 'left' ? -24 : 24), y: a.y + 52};
};
const label = (id) =>
  id === undefined ? '?' : id === null ? 'None' : String(data.nodes[id].val);

function layout() {
  const depth = Math.max(...data.nodes.map((n) => n.depth));
  width = Math.max(440, data.nodes.length * UNIT + 24);
  height = depth * LEVEL + 128;
}

function drawTree(f) {
  const graph = $('graph');
  graph.replaceChildren();
  graph.setAttribute('viewBox', `0 0 ${width} ${height}`);
  graph.style.width = `${width}px`;
  graph.style.height = `${height}px`;
  graph.append(
    svg('title', {}, '二元樹：圓圈內是節點值，下方標籤是該層遞迴的回傳值'),
  );
  const onStack = new Set(f.stack.map((s) => s.id));
  const returning = f.phase === 'receive' ? f.from : undefined;

  data.nodes.forEach((n) => {
    if (n.parent === null) return;
    const a = pos(n.parent);
    const b = pos(n.id);
    let cls = 'edge';
    if (onStack.has(n.id) && onStack.has(n.parent)) cls += ' path';
    if (f.ret[n.id] !== undefined && f.ret[n.id] !== null) cls += ' carry';
    if (returning === n.id) cls += ' returning';
    if (f.status[n.id] === 'skipped') cls += ' skipped';
    graph.append(
      svg('line', {x1: a.x, y1: a.y + 21, x2: b.x, y2: b.y - 21, class: cls}),
    );
  });

  const ghost =
    f.ghost ??
    (f.phase === 'receive' && f.from === null
      ? {parent: f.cur, side: f.fromSide}
      : null);
  if (ghost) {
    const a = pos(ghost.parent);
    const g = ghostPos(ghost);
    graph.append(
      svg('line', {
        x1: a.x,
        y1: a.y + 21,
        x2: g.x,
        y2: g.y - 11,
        class: 'edge ghost-edge' + (f.ghost ? ' path' : ' returning'),
      }),
    );
    const group = svg('g', {class: 'ghost' + (f.ghost ? ' current' : '')});
    group.append(svg('circle', {cx: g.x, cy: g.y, r: 11}));
    group.append(svg('text', {x: g.x, y: g.y, class: 'ghost-label'}, '∅'));
    if (f.phase === 'return' && f.ghost) {
      group.append(
        svg('text', {x: g.x, y: g.y + 24, class: 'ghost-ret'}, '↑ None'),
      );
    }
    graph.append(group);
  }

  data.nodes.forEach((n) => {
    const {x, y} = pos(n.id);
    const g = svg('g', {class: `node ${f.status[n.id]}`});
    const role = n.id === data.p ? 'p' : n.id === data.q ? 'q' : '';
    g.append(
      svg(
        'title',
        {},
        `節點 ${n.val}${role ? `（${role}）` : ''}` +
          (f.ret[n.id] !== undefined ? `，回傳 ${label(f.ret[n.id])}` : ''),
      ),
    );
    let cls = 'tree-node';
    if (onStack.has(n.id)) cls += ' on-stack';
    if (f.cur === n.id) cls += ' current';
    if (f.answer === n.id) cls += ' answer';
    if (role) cls += ' target';
    g.append(svg('circle', {cx: x, cy: y, r: 21, class: cls}));
    g.append(svg('text', {x, y, class: 'node-label'}, n.val));
    if (role) {
      g.append(svg('rect', {x: x + 12, y: y - 30, width: 16, height: 16,
        rx: 4, class: 'role-tag'}));
      g.append(svg('text', {x: x + 20, y: y - 22, class: 'role-label'}, role));
    }
    if (f.ret[n.id] !== undefined) {
      const value = f.ret[n.id];
      const text = `↑ ${label(value)}`;
      const w = text.length * 7 + 12;
      const chip = svg('g', {
        class:
          'ret' +
          (value === null ? ' none' : '') +
          (f.answer === n.id && value === n.id ? ' found' : '') +
          (f.cur === n.id && f.value === value ? ' fresh' : ''),
      });
      chip.append(svg('rect', {x: x - w / 2, y: y + 25, width: w,
        height: 18, rx: 5}));
      chip.append(svg('text', {x, y: y + 34}, text));
      g.append(chip);
    }
    graph.append(g);
  });

  const box = graph.parentElement;
  const focus =
    f.ghost
      ? ghostPos(f.ghost)
      : f.cur !== undefined && f.cur !== null
        ? pos(f.cur)
        : null;
  if (!focus) return;
  if (focus.y < box.scrollTop + 30 ||
      focus.y > box.scrollTop + box.clientHeight - 50) {
    box.scrollTop = Math.max(0, focus.y - box.clientHeight / 2);
  }
  if (focus.x < box.scrollLeft + 30 ||
      focus.x > box.scrollLeft + box.clientWidth - 30) {
    box.scrollLeft = Math.max(0, focus.x - box.clientWidth / 2);
  }
}

function drawStack(f) {
  const list = $('stack');
  list.replaceChildren();
  if (!f.stack.length) {
    const empty = document.createElement('li');
    empty.className = 'empty';
    empty.textContent =
      f.phase === 'done' ? '遞迴全部結束' : '尚未呼叫';
    list.append(empty);
    return;
  }
  [...f.stack].reverse().forEach((s, i) => {
    const item = document.createElement('li');
    item.className = i === 0 ? 'top' : '';
    const call = document.createElement('code');
    call.textContent = `lca(${label(s.id)})`;
    item.append(call);
    if (s.id !== null) {
      for (const side of ['left', 'right']) {
        const slot = document.createElement('span');
        slot.className =
          'slot' +
          (s[side] === undefined ? ' waiting' : s[side] === null ? ' none' : ' hit');
        slot.textContent = `${side} = ${label(s[side])}`;
        item.append(slot);
      }
    }
    list.append(item);
  });
}

function render() {
  const f = frames[step];
  const top = f.stack.at(-1);
  $('phase').textContent = f.phase.toUpperCase();
  $('root').textContent =
    f.cur === undefined ? '—' : f.ghost ? 'None' : label(f.cur);
  $('left').textContent = top && top.id !== null ? label(top.left) : '—';
  $('right').textContent = top && top.id !== null ? label(top.right) : '—';
  $('depth').textContent = f.stack.length;
  drawTree(f);
  drawStack(f);
  $('title').textContent = f.title;
  $('note').textContent = f.note;
  const p = data.nodes[data.p].val;
  const q = data.nodes[data.q].val;
  $('result').textContent =
    f.phase === 'done'
      ? `LCA(${p}, ${q}) = 節點 ${label(f.value)}`
      : `p = 節點 ${p}，q = 節點 ${q}`;
  $('step-label').textContent = `STEP ${String(step + 1).padStart(2, '0')}`;
  $('counter').textContent = `${step + 1} / ${frames.length}`;
  $('seek').max = frames.length - 1;
  $('seek').value = step;
  $('prev').disabled = step === 0;
  $('next').disabled = step === frames.length - 1;
  $('skip').disabled = step === frames.length - 1;
  [...$('code').children].forEach((row, i) =>
    row.classList.toggle('active', f.line.includes(i + 1)),
  );
  const active = $('code').querySelector('.active');
  if (active) {
    const a = active.getBoundingClientRect();
    const b = $('code').getBoundingClientRect();
    if (a.top < b.top || a.bottom > b.bottom) {
      $('code').scrollTop += a.top - b.top - 30;
    }
  }
  if (step === frames.length - 1) pause();
  else if (!timer) $('play').textContent = '播放動畫';
}

function parseNumber(text, name) {
  const value = Number(text.trim());
  if (!text.trim() || !Number.isInteger(value)) {
    throw new Error(`${name} 必須是整數。`);
  }
  return value;
}
function load() {
  pause();
  try {
    let values;
    try {
      values = JSON.parse($('tree').value.replace(/None/g, 'null'));
    } catch {
      throw new Error('請輸入 JSON 陣列，例如 [3, 5, 1, null, 2]。');
    }
    const next = lcaTrace(
      values,
      parseNumber($('p').value, 'p'),
      parseNumber($('q').value, 'q'),
    );
    data = next;
    frames = next.frames;
    step = 0;
    layout();
    $('graph').parentElement.scrollTo(0, 0);
    $('error').textContent = '';
    render();
  } catch (error) {
    $('error').textContent = error.message;
  }
}
function play() {
  if (timer) return pause();
  if (step === frames.length - 1) {
    step = 0;
    render();
  }
  $('play').textContent = '暫停';
  timer = setInterval(
    () => {
      step++;
      render();
    },
    Number($('speed').value),
  );
}
$('inputs').addEventListener('submit', (event) => {
  event.preventDefault();
  load();
});
$('play').onclick = play;
$('reset').onclick = () => {
  pause();
  step = 0;
  render();
};
$('prev').onclick = () => {
  pause();
  step = Math.max(0, step - 1);
  render();
};
$('next').onclick = () => {
  pause();
  step = Math.min(frames.length - 1, step + 1);
  render();
};
// Jumps to the first frame after the current call has been popped, i.e.
// where the caller receives its return value.
$('skip').onclick = () => {
  pause();
  const depth = frames[step].stack.length;
  let target = frames.length - 1;
  for (let i = step + 1; i < frames.length; i++) {
    if (depth && frames[i].stack.length < depth) {
      target = i;
      break;
    }
  }
  step = target;
  render();
};
$('seek').oninput = () => {
  pause();
  step = Number($('seek').value);
  render();
};
$('speed').onchange = () => {
  if (timer) {
    pause();
    play();
  }
};
const classic = '[3, 5, 1, 6, 2, 0, 8, null, null, 7, 4]';
const examples = {
  classic: [classic, 7, 0],
  ancestor: [classic, 5, 4],
  deep: [classic, 6, 4],
  tiny: ['[1, 2]', 1, 2],
  chain: ['[1, null, 2, null, 3, null, 4]', 2, 4],
};
document.querySelectorAll('[data-example]').forEach(
  (button) =>
    (button.onclick = () => {
      const [tree, p, q] = examples[button.dataset.example];
      $('tree').value = tree;
      $('p').value = p;
      $('q').value = q;
      load();
    }),
);
load();
