const $ = (id) => document.getElementById(id);
const source = `class Solution:
    def findMaxForm(self, strs: list[str], m: int, n: int) -> int:
        most = [[0] * (n + 1) for _ in range(m + 1)]

        for s in strs:
            zeros = s.count('0')
            ones = s.count('1')
            for i in range(m, zeros - 1, -1):         # 0 的容量，由右往左
                for j in range(n, ones - 1, -1):      # 1 的容量，由右往左
                    most[i][j] = max(most[i][j], most[i - zeros][j - ones] + 1)

        return most[m][n]`;
source.split('\n').forEach((text, i) => {
  const row = document.createElement('span');
  row.className = text.trim() ? 'code-line' : 'code-line blank';
  const number = document.createElement('span');
  number.className = 'line-number';
  number.textContent = i + 1;
  row.append(number, document.createTextNode(text));
  $('code').append(row);
});
const zerosOf = (s) => [...s].filter((c) => c === '0').length;
let strs;
let frames;
let step = 0;
let timer = null;
let boxes = [];
let rowAxes = [];
let colAxes = [];
let minis = [];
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
function heat(node, value) {
  node.style.setProperty('--heat', value / strs.length);
  node.classList.toggle('positive', value > 0);
}
function build() {
  const {m, n} = frames[0];
  $('strs-row').replaceChildren(
    ...strs.map((s) => {
      const chip = el('div', 'chip');
      const z = zerosOf(s);
      chip.append(el('b', '', s), el('small', '', `${z}·${s.length - z}`));
      chip.title = `${z} 個 0、${s.length - z} 個 1`;
      return chip;
    }),
  );
  const table = $('table');
  table.style.setProperty('--cols', n + 1);
  table.replaceChildren(el('span', 'axis corner', 'i ＼ j'));
  colAxes = [];
  rowAxes = [];
  boxes = [];
  for (let j = 0; j <= n; j++) {
    colAxes.push(table.appendChild(el('span', 'axis col', `j=${j}`)));
  }
  for (let i = 0; i <= m; i++) {
    rowAxes.push(table.appendChild(el('span', 'axis', `i=${i}`)));
    boxes.push([]);
    for (let j = 0; j <= n; j++) {
      const box = el('div', 'cell-box');
      box.title = `most[${i}][${j}]`;
      boxes[i].push(table.appendChild(box));
    }
  }
  minis = [];
  $('rounds').replaceChildren(
    ...['初始', ...strs.map((s) => `"${s}"`)].map((label) => {
      const round = el('div', 'round');
      const grid = el('div', 'mini-grid');
      grid.style.setProperty('--cols', n + 1);
      const cells = [];
      for (let i = 0; i <= m; i++) {
        cells.push([]);
        for (let j = 0; j <= n; j++) cells[i].push(grid.appendChild(el('span', 'mc')));
      }
      round.append(el('span', 'round-label', label), grid);
      minis.push({round, cells});
      return round;
    }),
  );
}
function center(box) {
  return [box.offsetLeft + box.offsetWidth / 2, box.offsetTop + box.offsetHeight / 2];
}
function drawArrow(f) {
  const svg = $('arrow');
  const wrap = $('table-wrap');
  svg.setAttribute('width', wrap.scrollWidth);
  svg.setAttribute('height', wrap.scrollHeight);
  const show = f.phase === 'update';
  if (!show) {
    $('arrow-path').setAttribute('d', '');
    $('arrow-label').textContent = '';
    return;
  }
  const [x1, y1] = center(boxes[f.from[0]][f.from[1]]);
  const [x2, y2] = center(boxes[f.i][f.j]);
  // Bend the curve sideways so it never runs through the cells in between.
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  const bend = Math.min(34, len / 3);
  const cx = (x1 + x2) / 2 + (dy / len) * bend;
  const cy = (y1 + y2) / 2 - (dx / len) * bend;
  // Start and stop at the cell edge, not its centre.
  const pad = 15 / len;
  const sx = x1 + (cx - x1) * pad * 2;
  const sy = y1 + (cy - y1) * pad * 2;
  const ex = x2 + (cx - x2) * pad * 2;
  const ey = y2 + (cy - y2) * pad * 2;
  $('arrow-path').setAttribute('d', `M${sx} ${sy}Q${cx} ${cy} ${ex} ${ey}`);
  svg.classList.toggle('flat', !f.improved);
  const label = $('arrow-label');
  label.setAttribute('x', (x1 + x2) / 2 + (dy / len) * bend * 0.6);
  label.setAttribute('y', (y1 + y2) / 2 - (dx / len) * bend * 0.6 + 4);
  label.textContent = len > 80 ? '+1' : '';
}
function drawPack(f) {
  const show = f.phase === 'done' && f.answer > 0;
  $('pack').hidden = !show;
  if (!show) return;
  const used = (c) => f.pick.reduce((a, k) => a + [...strs[k]].filter((x) => x === c).length, 0);
  $('pack-note').textContent = `${f.answer} 個字串`;
  $('pack-bars').replaceChildren(
    ...[
      ['0', f.m, used('0')],
      ['1', f.n, used('1')],
    ].map(([c, cap, total]) => {
      const bar = el('div', 'pack-bar');
      bar.append(el('span', 'pack-name', `${c} 的容量`));
      const track = el('div', 'pack-track');
      f.pick.forEach((k, order) => {
        const w = [...strs[k]].filter((x) => x === c).length;
        if (!w) return;
        const seg = el('span', 'seg', strs[k]);
        seg.style.flexGrow = w;
        seg.style.flexBasis = 0;
        seg.style.setProperty('--d', `${order * 50}ms`);
        seg.title = `"${strs[k]}" 用了 ${w} 個 ${c}`;
        track.append(seg);
      });
      if (cap > total) {
        const free = el('span', 'seg free');
        free.style.flexGrow = cap - total;
        free.style.flexBasis = 0;
        track.append(free);
      }
      bar.append(track, el('b', 'pack-sum', `${total} / ${cap}`));
      return bar;
    }),
  );
}
function render() {
  const f = frames[step];
  const inRound = ['pick', 'count', 'update', 'round'].includes(f.phase);
  const counted = ['count', 'update', 'round'].includes(f.phase);
  const done = f.phase === 'done';
  const s = f.k != null ? strs[f.k] : null;
  $('s').textContent = s == null || done ? '—' : `"${s}"`;
  $('zeros').textContent = counted ? f.zeros : '—';
  $('ones').textContent = counted ? f.ones : '—';
  $('i').textContent = f.i ?? '—';
  $('j').textContent = f.j ?? '—';
  $('best').textContent = f.most[f.m][f.n];
  $('phase').textContent = {
    alloc: 'ALLOCATE',
    pick: 'NEXT STRING',
    count: f.fits ? 'COUNT 0 / 1' : 'TOO BIG',
    update: '↖ UPDATE',
    round: 'ROUND DONE',
    done: `ANSWER ${f.answer}`,
  }[f.phase];
  const picked = new Set(f.pick ?? []);
  const fitsOf = (k) => zerosOf(strs[k]) <= f.m && strs[k].length - zerosOf(strs[k]) <= f.n;
  [...$('strs-row').children].forEach((chip, k) => {
    const past = done || (inRound && (k < f.k || (k === f.k && f.phase === 'round')));
    chip.classList.toggle('selected', !done && past);
    chip.classList.toggle('entering', inRound && k === f.k && f.phase !== 'round');
    chip.classList.toggle('skipped', past && !fitsOf(k) && !picked.has(k));
    chip.classList.toggle('picked', done && picked.has(k));
  });
  // Cells the current string can reach, and which of them the reverse scan has passed.
  const active = counted && f.fits;
  const prev = f.rounds.length > 1 && counted ? f.rounds.at(-2) : null;
  const passed = (i, j) =>
    f.phase === 'round' || (f.phase === 'update' && (i > f.i || (i === f.i && j >= f.j)));
  boxes.forEach((row, i) =>
    row.forEach((box, j) => {
      const value = f.most[i][j];
      box.textContent = value;
      heat(box, value);
      const reach = active && i >= f.zeros && j >= f.ones;
      box.classList.toggle('idle', counted && !reach);
      box.classList.toggle('visited', reach && passed(i, j));
      box.classList.toggle('raised', Boolean(prev) && value > prev[i][j]);
      const now = f.phase === 'update' && i === f.i && j === f.j;
      box.classList.toggle('entering', now);
      box.classList.toggle('bumped', now && f.improved);
      box.classList.toggle(
        'source',
        f.phase === 'update' && i === f.from[0] && j === f.from[1],
      );
      box.classList.toggle('answer', done && i === f.m && j === f.n);
    }),
  );
  rowAxes.forEach((a, i) => a.classList.toggle('live', f.phase === 'update' && i === f.i));
  colAxes.forEach((a, j) => a.classList.toggle('live', f.phase === 'update' && j === f.j));
  const current = f.rounds.length - 1;
  minis.forEach(({round, cells}, r) => {
    const table = f.rounds[r];
    round.classList.toggle('current', inRound && r === current);
    round.classList.toggle('future', !table);
    cells.forEach((row, i) =>
      row.forEach((cell, j) => {
        const value = table?.[i][j];
        cell.textContent = value ?? '';
        heat(cell, value ?? 0);
        cell.classList.toggle('new', r > 0 && table != null && value > f.rounds[r - 1][i][j]);
        cell.classList.toggle(
          'cursor',
          f.phase === 'update' && r === current && i === f.i && j === f.j,
        );
      }),
    );
  });
  drawArrow(f);
  drawPack(f);
  const target = f.phase === 'update' ? boxes[f.i][f.j] : null;
  if (target) {
    const wrap = $('table-wrap').parentElement;
    const offset = target.offsetLeft - wrap.clientWidth / 2;
    wrap.scrollTo({left: Math.max(0, offset), behavior: 'smooth'});
  }
  $('direction').textContent = counted
    ? f.fits
      ? `i 由 ${f.m} 往下到 ${f.zeros}，每個 i 裡 j 由 ${f.n} 往下到 ${f.ones}`
      : `"${s}" 裝不下，這一輪跳過`
    : 'most[i][j] = 最多 i 個 0、j 個 1 能挑幾個字串';
  $('expression').textContent = {
    alloc: `most = ${f.m + 1} × ${f.n + 1} 個 0`,
    pick: `s = "${s}"`,
    count: `zeros = ${f.zeros}，ones = ${f.ones}`,
    update: `max(${f.keep}, most[${f.from?.[0]}][${f.from?.[1]}] + 1 = ${f.take}) = ${f.most[f.i ?? 0][f.j ?? 0]}`,
    round: `most[${f.m}][${f.n}] = ${f.most[f.m][f.n]}`,
    done: `return most[${f.m}][${f.n}]`,
  }[f.phase];
  $('operation-note').textContent =
    f.phase === 'update'
      ? f.improved
        ? `放入 "${s}" 比較多，most[${f.i}][${f.j}] 由 ${f.keep} 變成 ${f.take}`
        : `不放 "${s}" 不會比較少，維持 ${f.keep}`
      : '每次只執行高亮的程式碼';
  $('title').textContent = f.title;
  $('note').textContent = f.note;
  $('result').textContent = done ? `答案 = ${f.answer}` : '';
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
function parseCount(id, name) {
  const raw = $(id).value.trim();
  if (!/^\d+$/.test(raw)) throw new Error(`${name} 需為 0 至 6 的整數。`);
  return Number(raw);
}
function load() {
  pause();
  try {
    const raw = $('strs')
      .value.trim()
      .replace(/^\[/, '')
      .replace(/\]$/, '')
      .replace(/["']/g, '');
    if (!/^[01]+(?:[\s,，]+[01]+)*$/.test(raw)) {
      throw new Error('請用逗號或空白分隔只含 0 和 1 的字串。');
    }
    const nextStrs = raw.split(/[\s,，]+/);
    const nextFrames = onesZeroesTrace(nextStrs, parseCount('m', 'm'), parseCount('n', 'n'));
    strs = nextStrs;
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
$('skip').onclick = () => {
  pause();
  const end = frames.findIndex((f, i) => i > step && ['round', 'done'].includes(f.phase));
  step = end < 0 ? frames.length - 1 : end;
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
  classic: [['10', '0001', '111001', '1', '0'], 5, 3],
  small: [['10', '0', '1'], 1, 1],
  none: [['111', '000'], 1, 1],
  zero: [['1', '11', '0', '111'], 0, 3],
  same: [['0', '0', '0', '0'], 2, 1],
  trade: [['0011', '01', '01', '1', '0'], 2, 2],
};
document.querySelectorAll('[data-example]').forEach(
  (button) =>
    (button.onclick = () => {
      const [s, m, n] = examples[button.dataset.example];
      $('strs').value = s.join(', ');
      $('m').value = m;
      $('n').value = n;
      load();
    }),
);
window.addEventListener('resize', () => frames && drawArrow(frames[step]));
load();
