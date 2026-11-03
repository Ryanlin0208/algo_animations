/*
 * Mirrors the Python boolean 0/1 knapsack line by line; snapshots are for
 * playback only. `by[s]` remembers which number first made s reachable, so
 * the final frame can show one actual split (presentation only).
 */
(function (root) {
  function trace(nums) {
    if (
      !Array.isArray(nums) ||
      nums.length < 1 ||
      nums.length > 8 ||
      nums.some((n) => !Number.isInteger(n) || n < 1 || n > 20)
    ) {
      throw new Error('動畫支援 1–8 個介於 1 至 20 的整數。');
    }
    const total = nums.reduce((a, b) => a + b, 0);
    if (total > 60) throw new Error(`總和需 ≤ 60（目前 ${total}）。`);
    const frames = [];
    const rounds = [];
    let target = null;
    let dp = [];
    let by = [];
    function add(phase, line, title, note, extra = {}) {
      frames.push({
        phase,
        line,
        title,
        note,
        total,
        target,
        dp: [...dp],
        rounds: rounds.map((r) => [...r]),
        ...extra,
      });
    }
    add('sum', [3], '先算總和', `total = ${nums.join(' + ')} = ${total}。`);
    const odd = total % 2 === 1;
    add(
      'check',
      [4],
      odd ? '總和是奇數' : '總和是偶數',
      odd
        ? `${total} 無法平分成兩個整數，不可能切成兩半。`
        : `${total} 可以平分，接著看能不能挑出一組總和剛好是一半。`,
      {fail: odd},
    );
    if (odd) {
      add('done', [5], '回傳 False', '奇數總和不可能分成兩個相等的子集合。', {
        answer: false,
      });
      return frames;
    }
    target = total / 2;
    add(
      'target',
      [7],
      `target = ${total} // 2 = ${target}`,
      `只要挑得出一組總和為 ${target} 的數字，剩下的自然也是 ${target}。`,
    );
    dp = Array(target + 1).fill(false);
    by = Array(target + 1).fill(null);
    add(
      'alloc',
      [8],
      `建立 dp[0…${target}]，全部 False`,
      'dp[s] = 用目前看過的數字，能不能挑出總和恰好為 s。',
    );
    dp[0] = true;
    rounds.push([...dp]);
    add('base', [9], 'dp[0] = True', '什麼都不選，總和就是 0。', {s: 0});
    nums.forEach((x, k) => {
      add(
        'pick',
        [11],
        `處理第 ${k} 個數字 x = ${x}`,
        x > target
          ? `x = ${x} 大於 target，range(${target}, ${x - 1}, −1) 是空的，dp 不變。`
          : `s 由 ${target} 往左到 ${x}。由右往左，dp[s − x] 才會是放入 x 之前的舊值。`,
        {k, x},
      );
      rounds.push([...dp]);
      for (let s = target; s >= x; s--) {
        const before = dp[s];
        const src = dp[s - x];
        dp[s] = dp[s] || dp[s - x];
        const flipped = !before && dp[s];
        if (flipped) by[s] = k;
        rounds[rounds.length - 1] = [...dp];
        add(
          'update',
          [12],
          `dp[${s}] = dp[${s}] or dp[${s - x}]`,
          before
            ? `dp[${s}] 本來就是 True，不需要 x = ${x}。`
            : src
              ? `dp[${s - x}] 是 True：湊得出 ${s - x}，再加上 x = ${x} 就湊得出 ${s}。`
              : `dp[${s - x}] 是 False，加上 x = ${x} 也到不了 ${s}。`,
          {k, x, s, from: s - x, before, src, flipped},
        );
      }
    });
    const answer = dp[target];
    let pick = [];
    if (answer) {
      for (let s = target; s > 0; s -= nums[by[s]]) pick.push(by[s]);
      pick = pick.reverse();
    }
    add(
      'done',
      [14],
      `回傳 dp[${target}] = ${answer ? 'True' : 'False'}`,
      answer
        ? `挑出 ${pick.map((i) => nums[i]).join(' + ')} = ${target}，剩下的數字總和也是 ${target}。`
        : `沒有任何子集合總和為 ${target}，所以無法平分。`,
      {answer, pick},
    );
    return frames;
  }
  if (typeof module !== 'undefined') module.exports = trace;
  else root.partitionTrace = trace;
})(globalThis);
