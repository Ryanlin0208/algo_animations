const $ = (id) => document.getElementById(id);
const source = `def lengthOfLIS(nums):
    dp = [1] * len(nums)
    for i in range(len(nums)):
        for j in range(i):
            if nums[j] < nums[i]:                 # 可以接在 nums[j] 後面
                dp[i] = max(dp[i], dp[j] + 1)
    return max(dp)`;
source.split('\n').forEach((text, i) => {
  const row = document.createElement('span');
  row.className = text.trim() ? 'code-line' : 'code-line blank';
  const number = document.createElement('span');
  number.className = 'line-number';
  number.textContent = i + 1;
  row.append(number, document.createTextNode(text));
  $('code').append(row);
});

const COL = 46;
const LEFT = 16;
const TOP = 24;
const BAR = 150;
const BASE = TOP + BAR;
const CELL_Y = BASE + 26;
const CELL_H = 32;
const HEIGHT = CELL_Y + CELL_H + 50;
const py = (v) => (v ? 'True' : 'False');
let nums;
let frames;
let step = 0;
let timer = null;
let tryCells = [];

function pause() {
  clearInterval(timer);
  timer = null;
  $('play').textContent = step === frames?.length - 1 ? '重新播放' : '播放動畫';
}
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}
function svg(tag, attrs, text) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  return node;
}
const cx = (k) => LEFT + k * COL + COL / 2;
// Heights follow rank, not magnitude: only the order of values matters here,
// and one huge value would otherwise flatten every other bar.
function barTop(k) {
  const ranks = [...new Set(nums)].sort((a, b) => a - b);
  const r = ranks.indexOf(nums[k]);
  const h =
    ranks.length === 1 ? BAR * 0.55 : 22 + (r / (ranks.length - 1)) * (BAR - 34);
  return BASE - h;
}
// Follows prev[] back from k to rebuild the chain the page draws.
function chainOf(prev, k) {
  const out = [];
  for (let x = k; x !== null && x !== undefined; x = prev[x]) out.push(x);
  return out.reverse();
}

function build() {
  const header = el('div', 'try-row');
  header.append(el('span', 'try-label', 'j →'));
  for (let j = 0; j < nums.length; j++) {
    header.append(el('span', 'try-index', j));
  }
  header.append(el('span', 'try-dp', 'dp[i]'));
  tryCells = [];
  const rows = [header];
  for (let i = 0; i < nums.length; i++) {
    const row = el('div', 'try-row');
    row.append(el('span', 'try-label', `i = ${i}`));
    const list = [];
    for (let j = 0; j < nums.length; j++) {
      const cell = el('span', j < i ? 't' : 't void');
      row.append(cell);
      list.push(cell);
    }
    const dpCell = el('span', 'try-dp');
    row.append(dpCell);
    rows.push(row);
    tryCells.push({row, list, dpCell});
  }
  $('tries').replaceChildren(...rows);
}

function drawChart(f) {
  const width = Math.max(LEFT * 2 + nums.length * COL, 320);
  const chart = $('chart');
  chart.setAttribute('viewBox', `0 0 ${width} ${HEIGHT}`);
  chart.setAttribute('width', width);
  chart.setAttribute('height', HEIGHT);
  const body = $('chart-body');
  body.replaceChildren();
  const done = f.phase === 'done';
  const scanning = f.i != null && f.i > 0 && !done;
  const comparing = f.j != null;

  // Which chain to draw: the one ending at j that nums[i] would extend,
  // the settled chain ending at i, or the final answer.
  let chain = [];
  if (done) chain = f.chain;
  else if (comparing && f.less) chain = [...chainOf(f.prev, f.j), f.i];
  else if (f.phase === 'settled') chain = chainOf(f.prev, f.i);
  const inChain = new Set(chain);

  body.append(
    svg('line', {x1: LEFT, x2: width - LEFT, y1: BASE, y2: BASE,
      class: 'baseline'}),
  );
  if (scanning) {
    const y = barTop(f.i);
    body.append(
      svg('line', {x1: LEFT, x2: cx(f.i), y1: y, y2: y, class: 'threshold'}),
    );
  }

  nums.forEach((v, k) => {
    const top = barTop(k);
    let cls = 'bar';
    if (!done && f.i != null && k > f.i) cls += ' later';
    if (scanning && k < f.i && nums[k] < nums[f.i]) cls += ' below';
    if (inChain.has(k)) cls += done ? ' answer' : ' chain';
    if (!done && k === f.i) cls += ' current';
    if (comparing && k === f.j) cls += f.less ? ' probe ok' : ' probe bad';
    body.append(
      svg('rect', {x: LEFT + k * COL + 7, y: top, width: COL - 14,
        height: BASE - top, rx: 6, class: cls}),
    );
    body.append(
      svg('text', {x: cx(k), y: top - 7, class: 'bar-value' +
        (k === f.i && !done ? ' current' : '')}, v),
    );
    body.append(svg('text', {x: cx(k), y: BASE + 15, class: 'bar-index'}, k));

    let cell = 'dp-cell';
    if (!done && f.i != null && k > f.i) cell += ' later';
    if (!done && k === f.i) cell += ' current';
    if (comparing && k === f.j) cell += f.less ? ' source' : ' muted';
    if (f.phase === 'update' && f.improved && k === f.i) cell += ' raised';
    if (done && k === f.end) cell += ' answer';
    else if (done && f.dp[k] === f.answer) cell += ' tie';
    body.append(
      svg('rect', {x: LEFT + k * COL + 4, y: CELL_Y, width: COL - 8,
        height: CELL_H, rx: 7, class: cell}),
    );
    body.append(
      svg('text', {x: cx(k), y: CELL_Y + CELL_H / 2, class: 'dp-value' +
        (cell.includes('raised') ? ' raised' : '')}, f.dp[k]),
    );
  });

  if (chain.length > 1) {
    body.append(
      svg('polyline', {
        points: chain.map((k) => `${cx(k)},${barTop(k)}`).join(' '),
        class: 'chain-line' + (done ? ' final' : ''),
      }),
    );
    chain.forEach((k) =>
      body.append(svg('circle', {cx: cx(k), cy: barTop(k), r: 4,
        class: 'chain-dot' + (done ? ' final' : '')})),
    );
  }

  if (comparing) {
    const a = cx(f.j);
    const b = cx(f.i);
    const y = CELL_Y + CELL_H + 4;
    const mid = (a + b) / 2;
    const arc = svg('g', {class: 'arc' + (f.less ? '' : ' empty')});
    arc.append(svg('path', {d: `M${a} ${y}Q${mid} ${y + 40} ${b} ${y}`}));
    arc.append(
      svg('text', {x: mid, y: y + 34},
        f.less ? `dp[${f.j}] + 1 = ${f.dp[f.j] + 1}` : '接不上'),
    );
    body.append(arc);
  }

  const focus = done ? f.end : f.i;
  if (focus != null) {
    const wrap = chart.parentElement;
    const offset = cx(focus) - wrap.clientWidth / 2;
    wrap.scrollTo({left: Math.max(0, offset), behavior: 'smooth'});
  }
}

function drawTries(f) {
  const done = f.phase === 'done';
  tryCells.forEach(({row, list, dpCell}, i) => {
    row.classList.toggle('current', f.i === i && !done);
    list.forEach((cell, j) => {
      const t = f.tries[i][j];
      cell.className = j < i ? 't' : 't void';
      cell.textContent = '';
      if (t) {
        cell.classList.add(t.kind);
        if (t.cand != null) cell.textContent = t.cand;
      }
      cell.classList.toggle('cursor', f.i === i && f.j === j);
    });
    const known =
      done ||
      (f.i != null &&
        (i < f.i || (i === f.i && (f.phase === 'settled' || i === 0))));
    dpCell.textContent = known ? f.dp[i] : '';
    dpCell.classList.toggle('answer', done && i === f.end);
  });
}

function render() {
  const f = frames[step];
  const done = f.phase === 'done';
  $('i').textContent = f.i ?? '—';
  $('j').textContent = f.j ?? '—';
  $('ni').textContent = f.i != null ? nums[f.i] : '—';
  $('di').textContent = f.i != null ? f.dp[f.i] : '—';
  $('phase').textContent = {
    alloc: 'ALLOCATE DP',
    outer: 'NEXT I',
    compare: f.less ? 'CAN EXTEND' : 'CANNOT EXTEND',
    update: f.improved ? 'LONGER' : 'NO CHANGE',
    settled: 'DP SETTLED',
    done: 'MAX OF DP',
  }[f.phase];
  drawChart(f);
  drawTries(f);
  $('direction').textContent =
    f.i != null && !done
      ? `正在算 dp[${f.i}]：以 ${nums[f.i]} 結尾的最長長度`
      : '柱高依大小排序，下方格子 = dp';
  $('expression').textContent = {
    alloc: `dp = [1] * ${nums.length}`,
    outer: `i = ${f.i}`,
    compare: `nums[${f.j}] < nums[${f.i}]  →  ${nums[f.j]} < ${nums[f.i]}  →  ${py(f.less)}`,
    update: `dp[${f.i}] = max(${f.old}, dp[${f.j}] + 1 = ${f.cand})  →  ${f.dp[f.i]}`,
    settled: `dp[${f.i}] = ${f.dp[f.i]}`,
    done: `max([${f.dp.join(', ')}]) = ${f.answer}`,
  }[f.phase];
  $('operation-note').textContent =
    f.phase === 'compare'
      ? f.less
        ? `折線是以 ${nums[f.j]} 結尾的那條，再接上 ${nums[f.i]}`
        : '只有比虛線矮的柱子才能接'
      : f.phase === 'update'
        ? '取「原本的 dp[i]」和「接在 j 後面」的較大者'
        : f.phase === 'done'
          ? '折線是動畫額外追出的一組最長子序列'
          : '每次只執行高亮的程式碼';
  $('title').textContent = f.title;
  $('note').textContent = f.note;
  $('result').textContent = done
    ? `答案 = ${f.answer}（${f.chain.map((k) => nums[k]).join(' → ')}）`
    : '';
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
  if (step === frames.length - 1) pause();
  else if (!timer) $('play').textContent = '播放動畫';
}

function load() {
  pause();
  try {
    const raw = $('nums').value.trim().replace(/^\[|\]$/g, '');
    const parts = raw.split(/[\s,，]+/).filter(Boolean);
    const next = parts.map(Number);
    if (parts.some((p) => !/^-?\d+$/.test(p))) {
      throw new Error('nums 只能包含整數，用逗號或空白分隔。');
    }
    const nextFrames = lisTrace(next);
    nums = next;
    frames = nextFrames;
    step = 0;
    $('error').textContent = '';
    build();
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
// Jumps to where the current i's dp value is settled (or to the answer).
$('skip').onclick = () => {
  pause();
  let target = frames.length - 1;
  for (let k = step + 1; k < frames.length; k++) {
    if (frames[k].phase === 'settled' || frames[k].phase === 'done') {
      target = k;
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
const examples = {
  classic: '10, 9, 2, 5, 3, 7, 101, 18',
  dips: '0, 1, 0, 3, 2, 3',
  late: '1, 3, 6, 7, 9, 4, 10, 5, 6',
  equal: '7, 7, 7, 7, 7, 7, 7',
  down: '5, 4, 3, 2, 1',
  single: '42',
};
document.querySelectorAll('[data-example]').forEach(
  (button) =>
    (button.onclick = () => {
      $('nums').value = examples[button.dataset.example];
      load();
    }),
);
load();
