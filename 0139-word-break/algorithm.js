/*
 * Mirrors the Python prefix dp line by line; snapshots are for playback only.
 * `by[i]` remembers the j that made dp[i] True (the first one, because of the
 * break), so the final frame can show one actual segmentation.
 */
(function (root) {
  function trace(s, wordDict) {
    if (typeof s !== 'string' || !/^[a-z]{1,16}$/.test(s)) {
      throw new Error('s 需為 1–16 個小寫英文字母。');
    }
    if (
      !Array.isArray(wordDict) ||
      wordDict.length < 1 ||
      wordDict.length > 10 ||
      wordDict.some((w) => typeof w !== 'string' || !/^[a-z]{1,16}$/.test(w))
    ) {
      throw new Error('wordDict 需為 1–10 個單字，每個 1–16 個小寫字母。');
    }
    const words = new Set(wordDict);
    const n = s.length;
    const frames = [];
    let dp = [];
    const by = [];
    // tries[i - 1][j]: 'skip' (dp[j] False), 'miss', 'hit', or undefined.
    const tries = Array.from({length: n}, () => []);
    function add(phase, line, title, note, extra = {}) {
      frames.push({
        phase,
        line,
        title,
        note,
        n,
        dp: [...dp],
        tries: tries.map((r) => [...r]),
        ...extra,
      });
    }
    add(
      'set',
      [3],
      'words = set(wordDict)',
      `轉成 set，之後查「s[j:i] 是不是單字」平均 O(1)。共 ${words.size} 個不重複單字。`,
    );
    add('len', [4], `n = len(s) = ${n}`, `切點從 0 到 ${n}，共 ${n + 1} 個。`);
    dp = Array(n + 1).fill(false);
    add(
      'alloc',
      [5],
      `建立 dp[0…${n}]，全部 False`,
      'dp[i] = 前 i 個字元 s[:i] 能不能完全拆成字典裡的單字。',
    );
    dp[0] = true;
    add('base', [6], 'dp[0] = True', '空字串不用拆，視為拆得開。', {i: 0});
    for (let i = 1; i <= n; i++) {
      add(
        'outer',
        [8],
        `i = ${i}：檢查前綴 "${s.slice(0, i)}"`,
        `找一個切點 j < ${i}：前面 s[:j] 拆得開，最後一段 s[j:${i}] 又剛好是單字。`,
        {i},
      );
      let found = false;
      for (let j = 0; j < i; j++) {
        const piece = s.slice(j, i);
        if (!dp[j]) {
          tries[i - 1][j] = 'skip';
          add(
            'check',
            [9, 10],
            `j = ${j}：dp[${j}] 是 False`,
            `s[:${j}] 本身就拆不開，and 短路，不用查 "${piece}"。`,
            {i, j, piece, ok: false, inDict: null},
          );
          continue;
        }
        const inDict = words.has(piece);
        tries[i - 1][j] = inDict ? 'hit' : 'miss';
        add(
          'check',
          [9, 10],
          `j = ${j}：dp[${j}] 是 True，"${piece}" ${inDict ? '是' : '不是'}單字`,
          inDict
            ? `s[:${j}] 拆得開，再接上單字 "${piece}"，整個 s[:${i}] 就拆得開。`
            : `s[:${j}] 拆得開，但最後一段 "${piece}" 不在字典裡。`,
          {i, j, piece, ok: inDict, inDict},
        );
        if (inDict) {
          dp[i] = true;
          by[i] = j;
          add('mark', [11], `dp[${i}] = True`, `"${s.slice(0, i)}" 拆得開。`, {
            i,
            j,
            piece,
            ok: true,
          });
          add(
            'break',
            [12],
            'break',
            i - j - 1 > 0
              ? `已經確定 dp[${i}]，剩下 j = ${j + 1}…${i - 1} 不必再試。`
              : `j = ${j} 已是最後一個切點，break 直接進下一個 i。`,
            {i, j, piece, ok: true},
          );
          found = true;
          break;
        }
      }
      if (!found) {
        add(
          'miss',
          [9],
          `dp[${i}] 維持 False`,
          `所有切點 j = 0…${i - 1} 都不行，"${s.slice(0, i)}" 拆不開。`,
          {i},
        );
      }
    }
    const answer = dp[n];
    const cuts = [];
    if (answer) {
      for (let i = n; i > 0; i = by[i]) cuts.push([by[i], i]);
      cuts.reverse();
    }
    add(
      'done',
      [13],
      `回傳 dp[${n}] = ${answer ? 'True' : 'False'}`,
      answer
        ? `一種拆法：${cuts.map(([a, b]) => s.slice(a, b)).join(' + ')}。`
        : `沒有任何拆法能剛好用完整個 "${s}"。`,
      {answer, cuts},
    );
    return frames;
  }
  if (typeof module !== 'undefined') module.exports = trace;
  else root.wordBreakTrace = trace;
})(globalThis);
