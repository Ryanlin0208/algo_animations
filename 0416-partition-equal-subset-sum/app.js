const $ = (id) => document.getElementById(id);
const source = `class Solution:
    def canPartition(self, nums: list[int]) -> bool:
        total = sum(nums)
        if total % 2 == 1:
            return False

        target = total // 2
        dp = [False] * (target + 1)
        dp[0] = True

        for x in nums:
            for s in range(target, x - 1, -1):     # 由右往左，每個數字只能用一次
                dp[s] = dp[s] or dp[s - x]
        return dp[target]`;
source.split('\n').forEach((text, i) => {
  const row = document.createElement('span');
  row.className = text.trim() ? 'code-line' : 'code-line blank';
  const number = document.createElement('span');
  number.className = 'line-number';
  number.textContent = i + 1;
  row.append(number, document.createTextNode(text));
  $('code').append(row);
});
const py = (v) => (v ? 'True' : 'False');
let nums;
let frames;
let step = 0;
let timer = null;
let cols = [];
let grid = [];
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
function buildRows() {
  $('nums-row').replaceChildren(
    ...nums.map((n, i) => {
      const chip = el('div', 'chip');
      chip.append(el('b', '', n), el('small', '', i));
      return chip;
    }),
  );
  const target = frames.find((f) => f.target != null)?.target;
  $('dp-row').replaceChildren();
  $('rounds').replaceChildren();
  cols = [];
  grid = [];
  if (target == null) {
    $('dp-row').append(el('p', 'dp-empty', '總和是奇數，不需要建立 dp。'));
    return;
  }
  for (let d = 0; d <= target; d++) {
    const col = el('div', 'dp-col');
    col.append(el('div', 'value'), el('div', 'index', d));
    $('dp-row').append(col);
    cols.push(col);
  }
  const header = el('div', 'round');
  header.append(el('span', 'round-label', 's'));
  for (let d = 0; d <= target; d++) header.append(el('span', 'round-index', d));
  $('rounds').append(header);
  ['dp[0] = True', ...nums.map((x) => `x = ${x}`)].forEach((label) => {
    const row = el('div', 'round');
    row.append(el('span', 'round-label', label));
    const cells = [];
    for (let d = 0; d <= target; d++) {
      const cell = el('span', 'dot');
      row.append(cell);
      cells.push(cell);
    }
    $('rounds').append(row);
    grid.push({row, cells});
  });
}
function drawArc(f) {
  const svg = $('arc');
  svg.setAttribute('width', $('dp-row').scrollWidth);
  svg.setAttribute('height', 46);
  const show = f.phase === 'update' && cols.length;
  svg.classList.toggle('live', Boolean(show));
  if (!show) {
    $('arc-path').setAttribute('d', '');
    $('arc-label').textContent = '';
    return;
  }
  const center = (d) => cols[d].offsetLeft + cols[d].offsetWidth / 2;
  const a = center(f.from);
  const b = center(f.s);
  const mid = (a + b) / 2;
  $('arc-path').setAttribute('d', `M${a} 4Q${mid} 52 ${b} 4`);
  svg.classList.toggle('empty', !f.src);
  const label = $('arc-label');
  label.setAttribute('x', mid);
  label.setAttribute('y', 38);
  label.textContent = `+${f.x}`;
}
function drawSplit(f) {
  const show = f.phase === 'done' && f.answer;
  $('split').hidden = !show;
  if (!show) return;
  const left = new Set(f.pick);
  const groups = [
    ['A', nums.map((n, i) => [n, i]).filter(([, i]) => left.has(i))],
    ['B', nums.map((n, i) => [n, i]).filter(([, i]) => !left.has(i))],
  ];
  $('split-note').textContent = `兩組都是 ${f.target}`;
  $('split-bars').replaceChildren(
    ...groups.map(([name, items]) => {
      const bar = el('div', `split-bar group-${name.toLowerCase()}`);
      bar.append(el('span', 'split-name', name));
      const track = el('div', 'split-track');
      items.forEach(([n, i], order) => {
        const seg = el('span', 'seg', n);
        seg.style.flexGrow = n;
        seg.style.setProperty('--d', `${order * 50}ms`);
        seg.title = `nums[${i}] = ${n}`;
        track.append(seg);
      });
      bar.append(track, el('b', 'split-sum', `= ${f.target}`));
      return bar;
    }),
  );
}
function render() {
  const f = frames[step];
  const inRound = ['pick', 'update'].includes(f.phase);
  const done = f.phase === 'done';
  $('total').textContent = f.total;
  $('target').textContent = f.target ?? '—';
  $('x').textContent = f.x ?? '—';
  $('s').textContent = f.s ?? '—';
  $('reach').textContent = f.target == null ? '—' : py(f.dp[f.target]);
  $('phase').textContent = {
    sum: 'SUM',
    check: f.fail ? 'ODD TOTAL' : 'EVEN TOTAL',
    target: 'HALF',
    alloc: 'ALLOCATE DP',
    base: 'BASE CASE',
    pick: 'NEXT NUMBER',
    update: '← UPDATE DP',
    done: f.answer ? 'CAN SPLIT' : 'CANNOT SPLIT',
  }[f.phase];
  const left = new Set(f.pick ?? []);
  [...$('nums-row').children].forEach((chip, i) => {
    chip.classList.toggle(
      'selected',
      done ? f.target != null && !f.answer : inRound && i < f.k,
    );
    chip.classList.toggle('entering', inRound && i === f.k);
    chip.classList.toggle('group-a', done && f.answer && left.has(i));
    chip.classList.toggle('group-b', done && f.answer && !left.has(i));
  });
  cols.forEach((col, d) => {
    const value = f.dp[d];
    const box = col.querySelector('.value');
    box.textContent = value == null ? '' : value ? 'T' : 'F';
    col.classList.toggle('ready', value != null);
    col.classList.toggle('true', Boolean(value));
    col.classList.toggle(
      'entering',
      (f.phase === 'update' && d === f.s) || (f.phase === 'base' && d === 0),
    );
    col.classList.toggle(
      'flipped',
      f.phase === 'update' && d === f.s && f.flipped,
    );
    col.classList.toggle('source', f.phase === 'update' && d === f.from);
    col.classList.toggle('answer', done && d === f.target);
    col.classList.toggle('idle', f.phase === 'update' && d < f.x);
  });
  const current = f.rounds.length - 1;
  grid.forEach(({row, cells}, r) => {
    const values = f.rounds[r];
    row.classList.toggle('current', inRound && r === current);
    row.classList.toggle('future', !values);
    cells.forEach((cell, d) => {
      cell.classList.toggle('on', Boolean(values?.[d]));
      cell.classList.toggle(
        'new',
        Boolean(values?.[d]) && r > 0 && !f.rounds[r - 1][d],
      );
      cell.classList.toggle(
        'cursor',
        f.phase === 'update' && r === current && d === f.s,
      );
      cell.classList.toggle('goal', d === f.target);
    });
  });
  drawArc(f);
  drawSplit(f);
  if (f.s != null && cols[f.s]) {
    const wrap = $('dp-wrap').parentElement;
    const offset = cols[f.s].offsetLeft - wrap.clientWidth / 2;
    wrap.scrollTo({left: Math.max(0, offset), behavior: 'smooth'});
  }
  $('direction').textContent = inRound
    ? f.x > f.target
      ? `x = ${f.x} > target，這一輪跳過`
      : `s 由 ${f.target} 往左到 ${f.x}`
    : 'dp[s] = 能不能湊出總和 s';
  $('expression').textContent = {
    sum: `total = ${f.total}`,
    check: `${f.total} % 2 == 1？ ${f.fail ? 'True' : 'False'}`,
    target: `target = ${f.total} // 2 = ${f.target}`,
    alloc: `dp = [False] * ${f.target == null ? '' : f.target + 1}`,
    base: 'dp[0] = True',
    pick: `x = ${f.x}`,
    update: `dp[${f.s}] = ${py(f.before)} or dp[${f.from}] (${py(
      f.src,
    )}) = ${py(f.dp[f.s])}`,
    done: `return ${f.target == null ? 'False' : `dp[${f.target}]`}`,
  }[f.phase];
  $('operation-note').textContent =
    f.phase === 'update'
      ? f.flipped
        ? `dp[${f.s}] 由 False 變成 True`
        : `dp[${f.from}] 是加入 x 之前的舊值，所以 x 只會用一次`
      : '每次只執行高亮的程式碼';
  $('title').textContent = f.title;
  $('note').textContent = f.note;
  $('result').textContent = done ? `答案 = ${py(f.answer)}` : '';
  $('step-label').textContent = `STEP ${String(step + 1).padStart(2, '0')}`;
  $('counter').textContent = `${step + 1} / ${frames.length}`;
  $('seek').max = frames.length - 1;
  $('seek').value = step;
  $('prev').disabled = step === 0;
  $('next').disabled = step === frames.length - 1;
  [...$('code').children].forEach((row, i) =>
    row.classList.toggle('active', f.line.includes(i + 1)),
  );
  if (step === frames.length - 1) pause();
  else if (!timer) $('play').textContent = '播放動畫';
}
function load() {
  pause();
  try {
    const raw = $('nums').value.trim().replace(/^\[/, '').replace(/\]$/, '');
    if (!/^\d+(?:[\s,，]+\d+)*$/.test(raw)) {
      throw new Error('請使用逗號或空白分隔正整數。');
    }
    const nextNums = raw.split(/[\s,，]+/).map(Number);
    const nextFrames = partitionTrace(nextNums);
    nums = nextNums;
    frames = nextFrames;
    step = 0;
    $('error').textContent = '';
    buildRows();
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
  classic: [1, 5, 11, 5],
  fail: [1, 2, 5],
  odd: [1, 2, 4],
  big: [3, 3, 14, 2, 4],
  many: [1, 2, 3, 4, 5, 6, 7],
  pair: [7, 7],
};
document.querySelectorAll('[data-example]').forEach(
  (button) =>
    (button.onclick = () => {
      $('nums').value = examples[button.dataset.example].join(', ');
      load();
    }),
);
load();
