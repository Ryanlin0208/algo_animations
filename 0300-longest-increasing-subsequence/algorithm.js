/*
 * Mirrors the Python O(n²) dp line by line; snapshots are for playback only.
 * `prev[i]` remembers the j that last raised dp[i], so the page can draw the
 * increasing chain that ends at each index. The Python code does not keep it.
 */
(function (root) {
  function trace(nums) {
    if (
      !Array.isArray(nums) ||
      nums.length < 1 ||
      nums.length > 16 ||
      nums.some((v) => !Number.isInteger(v) || v < -999 || v > 999)
    ) {
      throw new Error('nums 需為 1–16 個整數，每個介於 -999 到 999。');
    }
    const n = nums.length;
    const frames = [];
    let dp = [];
    const prev = Array(n).fill(null);
    // tries[i][j]: {kind: 'no'} when nums[j] >= nums[i], otherwise
    // {kind: 'up' | 'same', cand: dp[j] + 1}.
    const tries = Array.from({length: n}, () => []);
    function add(phase, line, title, note, extra = {}) {
      frames.push({
        phase,
        line,
        title,
        note,
        dp: [...dp],
        prev: [...prev],
        tries: tries.map((r) => r.map((t) => (t ? {...t} : t))),
        ...extra,
      });
    }
    dp = Array(n).fill(1);
    add(
      'alloc',
      [2],
      `dp = [1] * ${n}`,
      'dp[i] = 以 nums[i] 結尾的最長遞增子序列長度。每個數字自己就是長度 1 的子序列。',
    );
    for (let i = 0; i < n; i++) {
      add(
        'outer',
        [3],
        `i = ${i}：算以 ${nums[i]} 結尾的最長長度`,
        i === 0
          ? 'range(0) 是空的，前面沒有數字可以接，dp[0] 維持 1。'
          : `往前看 j = 0…${i - 1}，找比 ${nums[i]} 小的數字，看接在誰後面最長。`,
        {i},
      );
      for (let j = 0; j < i; j++) {
        const less = nums[j] < nums[i];
        if (!less) {
          tries[i][j] = {kind: 'no'};
          add(
            'compare',
            [4, 5],
            `j = ${j}：${nums[j]} < ${nums[i]} 不成立`,
            nums[j] === nums[i]
              ? '一樣大不算遞增（題目要求嚴格遞增），不能接。'
              : `${nums[j]} 比 ${nums[i]} 大，接上去就變成下降了。`,
            {i, j, less},
          );
          continue;
        }
        add(
          'compare',
          [4, 5],
          `j = ${j}：${nums[j]} < ${nums[i]} 成立`,
          `${nums[i]} 可以接在以 ${nums[j]} 結尾、長度 ${dp[j]} 的子序列後面。`,
          {i, j, less},
        );
        const old = dp[i];
        const cand = dp[j] + 1;
        const improved = cand > old;
        if (improved) {
          dp[i] = cand;
          prev[i] = j;
        }
        tries[i][j] = {kind: improved ? 'up' : 'same', cand};
        add(
          'update',
          [6],
          improved
            ? `dp[${i}] = max(${old}, ${cand}) = ${cand}`
            : `dp[${i}] = max(${old}, ${cand}) = ${old}`,
          improved
            ? `接在 ${nums[j]} 後面更長：長度從 ${old} 變成 ${cand}。`
            : `接在 ${nums[j]} 後面只有 ${cand}，沒有比目前的 ${old} 長，dp[${i}] 不變。`,
          {i, j, less, old, cand, improved},
        );
      }
      if (i > 0) {
        add(
          'settled',
          [4],
          `dp[${i}] 定案 = ${dp[i]}`,
          dp[i] === 1
            ? `前面沒有比 ${nums[i]} 小的數字，只能自己一個。`
            : `以 ${nums[i]} 結尾最長是 ${dp[i]} 個數字。之後的 i 會直接拿這個值來用。`,
          {i},
        );
      }
    }
    const answer = Math.max(...dp);
    const end = dp.indexOf(answer);
    const chain = [];
    for (let k = end; k !== null; k = prev[k]) chain.push(k);
    chain.reverse();
    add(
      'done',
      [7],
      `return max(dp) = ${answer}`,
      `最長的子序列不一定以最後一個數字結尾，所以要取整個 dp 的最大值。` +
        `其中一組：${chain.map((k) => nums[k]).join(' → ')}。`,
      {answer, end, chain},
    );
    return frames;
  }
  if (typeof module !== 'undefined') module.exports = trace;
  else root.lisTrace = trace;
})(globalThis);
