const $ = (id) => document.getElementById(id);
const source = `class Solution:
    def wordBreak(self, s: str, wordDict: list[str]) -> bool:
        words = set(wordDict)
        n = len(s)
        dp = [False] * (n + 1)
        dp[0] = True

        for i in range(1, n + 1):
            for j in range(i):
                if dp[j] and s[j:i] in words:
                    dp[i] = True
                    break
        return dp[n]`;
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
let s;
let dict;
let frames;
let step = 0;
let timer = null;
let cells = [];
let chars = [];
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
function build() {
  const unique = [...new Set(dict)];
  $('words').replaceChildren(
    ...unique.map((w) => {
      const chip = el('div', 'chip word', w);
      chip.dataset.word = w;
      return chip;
    }),
  );
  chars = [...s].map((c, k) => {
    const tile = el('div', 'char');
    tile.append(el('b', '', c), el('small', '', k));
    return tile;
  });
  $('chars').replaceChildren(...chars);
  cells = [];
  $('dp-row').replaceChildren();
  for (let d = 0; d <= s.length; d++) {
    const col = el('div', 'dp-col');
    col.append(el('div', 'value'), el('div', 'index', d));
    $('dp-row').append(col);
    cells.push(col);
  }
  const header = el('div', 'try-row');
  header.append(el('span', 'try-label', 'j →'));
  for (let j = 0; j < s.length; j++) header.append(el('span', 'try-index', j));
  tryCells = [];
  const rows = [header];
  for (let i = 1; i <= s.length; i++) {
    const row = el('div', 'try-row');
    row.append(el('span', 'try-label', `i = ${i}`));
    const list = [];
    for (let j = 0; j < s.length; j++) {
      const cell = el('span', j < i ? 't' : 't void');
      row.append(cell);
      list.push(cell);
    }
    rows.push(row);
    tryCells.push({row, list});
  }
  $('tries').replaceChildren(...rows);
}
function drawArc(f) {
  const svg = $('arc');
  svg.setAttribute('width', $('dp-row').scrollWidth);
  svg.setAttribute('height', 46);
  const show = f.j != null && cells.length;
  svg.classList.toggle('live', Boolean(show));
  if (!show) {
    $('arc-path').setAttribute('d', '');
    $('arc-label').textContent = '';
    return;
  }
  const center = (d) => cells[d].offsetLeft + cells[d].offsetWidth / 2;
  const a = center(f.j);
  const b = center(f.i);
  const mid = (a + b) / 2;
  $('arc-path').setAttribute('d', `M${a} 4Q${mid} 52 ${b} 4`);
  svg.classList.toggle('empty', !f.ok);
  const label = $('arc-label');
  label.setAttribute('x', mid);
  label.setAttribute('y', 38);
  label.textContent = `"${f.piece}"`;
}
function drawSplit(f) {
  const show = f.phase === 'done' && f.answer;
  $('split').hidden = !show;
  if (!show) return;
  const track = el('div', 'split-track');
  f.cuts.forEach(([a, b], k) => {
    const seg = el(
      'span',
      `seg ${k % 2 ? 'group-b' : 'group-a'}`,
      s.slice(a, b),
    );
    seg.style.flexGrow = b - a;
    seg.style.setProperty('--d', `${k * 60}ms`);
    seg.title = `s[${a}:${b}]`;
    track.append(seg);
  });
  const bar = el('div', 'split-bar');
  bar.append(track);
  $('split-bars').replaceChildren(bar);
}
function render() {
  const f = frames[step];
  const done = f.phase === 'done';
  const scanning = f.j != null;
  const ready = f.dp.length > 0;
  $('n').textContent = ['set'].includes(f.phase) ? '—' : f.n;
  $('i').textContent = f.i ?? '—';
  $('j').textContent = f.j ?? '—';
  $('piece').textContent = scanning ? `"${f.piece}"` : '—';
  $('reach').textContent = ready ? py(f.dp[f.n]) : '—';
  $('phase').textContent = {
    set: 'BUILD SET',
    len: 'LENGTH',
    alloc: 'ALLOCATE DP',
    base: 'BASE CASE',
    outer: 'NEXT PREFIX',
    check: f.ok
      ? 'WORD FOUND'
      : f.inDict === null
        ? 'SHORT-CIRCUIT'
        : 'NOT A WORD',
    mark: 'MARK TRUE',
    break: 'BREAK',
    miss: 'STAYS FALSE',
    done: f.answer ? 'CAN BREAK' : 'CANNOT BREAK',
  }[f.phase];
  [...$('words').children].forEach((chip) => {
    const looked = scanning && f.inDict !== null;
    chip.classList.toggle('entering', looked && chip.dataset.word === f.piece);
    chip.classList.toggle(
      'selected',
      done &&
        f.answer &&
        f.cuts.some(([a, b]) => s.slice(a, b) === chip.dataset.word),
    );
  });
  const segOf = (k) =>
    done && f.answer ? f.cuts.findIndex(([a, b]) => k >= a && k < b) : -1;
  chars.forEach((tile, k) => {
    const inWin = scanning && k >= f.j && k < f.i;
    tile.classList.toggle('win', inWin);
    tile.classList.toggle('hit', inWin && f.ok);
    tile.classList.toggle('skip', inWin && f.inDict === null);
    tile.classList.toggle('later', f.i != null && !done && k >= f.i);
    const seg = segOf(k);
    tile.classList.toggle('group-a', seg >= 0 && seg % 2 === 0);
    tile.classList.toggle('group-b', seg >= 0 && seg % 2 === 1);
    tile.classList.toggle('cut', seg >= 0 && k > 0 && segOf(k - 1) !== seg);
  });
  cells.forEach((col, d) => {
    const value = f.dp[d];
    col.querySelector('.value').textContent =
      value == null ? '' : value ? 'T' : 'F';
    col.classList.toggle('ready', value != null);
    col.classList.toggle('true', Boolean(value));
    col.classList.toggle(
      'entering',
      (f.i === d && !done && f.phase !== 'base') ||
        (f.phase === 'base' && d === 0),
    );
    col.classList.toggle('flipped', f.phase === 'mark' && d === f.i);
    col.classList.toggle('source', scanning && d === f.j);
    col.classList.toggle('answer', done && d === f.n);
  });
  tryCells.forEach(({row, list}, r) => {
    row.classList.toggle('current', f.i === r + 1 && !done);
    list.forEach((cell, j) => {
      const state = f.tries[r][j];
      cell.classList.toggle('hit', state === 'hit');
      cell.classList.toggle('miss', state === 'miss');
      cell.classList.toggle('skip', state === 'skip');
      cell.classList.toggle('cursor', scanning && f.i === r + 1 && f.j === j);
    });
  });
  drawArc(f);
  drawSplit(f);
  const focus = done ? f.n : f.i;
  if (focus != null && cells[focus]) {
    const wrap = $('strip').parentElement;
    const offset = cells[focus].offsetLeft - wrap.clientWidth / 2;
    wrap.scrollTo({left: Math.max(0, offset), behavior: 'smooth'});
  }
  $('direction').textContent =
    f.i != null && !done && f.phase !== 'base'
      ? `正在算 dp[${f.i}]：s[:${f.i}] = "${s.slice(0, f.i)}"`
      : 'dp[i] = 前 i 個字元拆不拆得開';
  $('expression').textContent = {
    set: `words = {${[...new Set(dict)].map((w) => `'${w}'`).join(', ')}}`,
    len: `n = ${f.n}`,
    alloc: `dp = [False] * ${f.n + 1}`,
    base: 'dp[0] = True',
    outer: `i = ${f.i}`,
    check:
      f.inDict === null
        ? `dp[${f.j}] (False) and …  → False`
        : `dp[${f.j}] (True) and "${f.piece}" in words (${py(f.inDict)}) → ${py(f.ok)}`,
    mark: `dp[${f.i}] = True`,
    break: `break  # 跳出 j 迴圈`,
    miss: `dp[${f.i}] = False`,
    done: `return dp[${f.n}]`,
  }[f.phase];
  $('operation-note').textContent =
    f.phase === 'check'
      ? f.inDict === null
        ? 'and 左邊已是 False，右邊的切片與查表都不執行'
        : `切點 j = ${f.j}，最後一段是 s[${f.j}:${f.i}]`
      : f.phase === 'break'
        ? '只要一個切點成立就夠了'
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
const parseWords = (raw) =>
  raw
    .trim()
    .replace(/^\[|\]$/g, '')
    .split(/[\s,，]+/)
    .map((w) => w.replace(/^["']|["']$/g, ''))
    .filter(Boolean);
function load() {
  pause();
  try {
    const nextS = $('s')
      .value.trim()
      .replace(/^["']|["']$/g, '');
    const nextDict = parseWords($('dict').value);
    const nextFrames = wordBreakTrace(nextS, nextDict);
    s = nextS;
    dict = nextDict;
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
  classic: ['leetcode', 'leet, code'],
  reuse: ['applepenapple', 'apple, pen'],
  fail: ['catsandog', 'cats, dog, sand, and, cat'],
  early: ['catsanddog', 'cat, cats, and, sand, dog'],
  overlap: ['aaaaaaa', 'aaaa, aaa'],
  none: ['abc', 'd, ef'],
};
document.querySelectorAll('[data-example]').forEach(
  (button) =>
    (button.onclick = () => {
      [$('s').value, $('dict').value] = examples[button.dataset.example];
      load();
    }),
);
load();
