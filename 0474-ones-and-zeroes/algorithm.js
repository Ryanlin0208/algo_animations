/*
 * Mirrors the Python 2-D 0/1 knapsack line by line; snapshots are for
 * playback only. `rounds[k]` is the table after string k, so the final frame
 * can walk back through them to show one chosen subset (presentation only).
 */
(function (root) {
  function trace(strs, m, n) {
    if (
      !Array.isArray(strs) ||
      strs.length < 1 ||
      strs.length > 6 ||
      strs.some((s) => typeof s !== 'string' || !/^[01]{1,8}$/.test(s))
    ) {
      throw new Error('動畫支援 1–6 個字串，每個是 1–8 位的 0/1。');
    }
    if ([m, n].some((v) => !Number.isInteger(v) || v < 0 || v > 6)) {
      throw new Error('m 與 n 需為 0 至 6 的整數。');
    }
    const frames = [];
    const rounds = [];
    let most = [];
    function add(phase, line, title, note, extra = {}) {
      frames.push({
        phase,
        line,
        title,
        note,
        m,
        n,
        most: most.map((row) => [...row]),
        rounds: rounds.map((t) => t.map((row) => [...row])),
        ...extra,
      });
    }
    most = Array.from({length: m + 1}, () => Array(n + 1).fill(0));
    rounds.push(most.map((row) => [...row]));
    add(
      'alloc',
      [3],
      `建立 ${m + 1} × ${n + 1} 的表格，全部是 0`,
      `most[i][j] = 最多用 i 個 0、j 個 1 時，能挑出幾個字串。還沒看任何字串，所以都是 0。`,
    );
    strs.forEach((s, k) => {
      add('pick', [5], `處理第 ${k} 個字串 "${s}"`, '每個字串只能選一次：這一輪決定要不要把它放進背包。', {k});
      const zeros = [...s].filter((c) => c === '0').length;
      const ones = s.length - zeros;
      const fits = zeros <= m && ones <= n;
      add(
        'count',
        [6, 7],
        `"${s}" 有 ${zeros} 個 0、${ones} 個 1`,
        fits
          ? `i 從 ${m} 往下到 ${zeros}、j 從 ${n} 往下到 ${ones}；更小的容量裝不下它，維持原值。`
          : `${zeros > m ? `需要 ${zeros} 個 0，超過 m = ${m}` : `需要 ${ones} 個 1，超過 n = ${n}`}，迴圈範圍是空的，表格不變。`,
        {k, zeros, ones, fits},
      );
      rounds.push(most.map((row) => [...row]));
      for (let i = m; i >= zeros; i--) {
        for (let j = n; j >= ones; j--) {
          const keep = most[i][j];
          const from = [i - zeros, j - ones];
          const take = most[from[0]][from[1]] + 1;
          most[i][j] = Math.max(keep, take);
          const improved = most[i][j] > keep;
          rounds[rounds.length - 1] = most.map((row) => [...row]);
          add(
            'update',
            [10],
            `most[${i}][${j}] = max(${keep}, most[${from[0]}][${from[1]}] + 1)`,
            improved
              ? `放入 "${s}"：剩下的容量 (${from[0]}, ${from[1]}) 原本能選 ${take - 1} 個，再加上它就是 ${take} 個，比 ${keep} 多。`
              : take === keep
                ? `放入 "${s}" 也是 ${take} 個，和不放一樣，維持 ${keep}。`
                : `放入 "${s}" 只有 ${take} 個，不放反而能選 ${keep} 個，維持原值。`,
          {k, zeros, ones, fits, i, j, from, keep, take, improved},
          );
        }
      }
      add(
        'round',
        [5],
        `"${s}" 這一輪結束`,
        fits
          ? `右下角 most[${m}][${n}] 現在是 ${most[m][n]}。`
          : `"${s}" 放不進背包，表格和上一輪相同。`,
        {k, zeros, ones, fits},
      );
    });
    const answer = most[m][n];
    // Walk back: string k was taken at (i, j) exactly when round k changed that cell.
    const pick = [];
    let i = m;
    let j = n;
    for (let k = strs.length - 1; k >= 0; k--) {
      if (rounds[k + 1][i][j] !== rounds[k][i][j]) {
        pick.push(k);
        const s = strs[k];
        const z = [...s].filter((c) => c === '0').length;
        i -= z;
        j -= s.length - z;
      }
    }
    pick.reverse();
    add(
      'done',
      [12],
      `回傳 most[${m}][${n}] = ${answer}`,
      answer
        ? `例如選 ${pick.map((k) => `"${strs[k]}"`).join('、')}，共用 ${pick.reduce((a, k) => a + [...strs[k]].filter((c) => c === '0').length, 0)} 個 0、${pick.reduce((a, k) => a + [...strs[k]].filter((c) => c === '1').length, 0)} 個 1。`
        : '沒有任何字串裝得下，答案是 0。',
      {answer, pick},
    );
    return frames;
  }
  if (typeof module !== 'undefined') module.exports = trace;
  else root.onesZeroesTrace = trace;
})(globalThis);
