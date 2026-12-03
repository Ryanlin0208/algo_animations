(function (root) {
  const LIMIT =
    '請輸入 LeetCode 格式的層序陣列，例如 [3,5,1,6,2,0,8,null,null,7,4]；' +
    '2–20 個節點、深度最多 6 層、值為 -999 到 999 且不重複。';

  // Builds the tree from a level-order array the way LeetCode does:
  // each non-null node takes the next two slots as its children.
  function build(values) {
    if (
      !Array.isArray(values) ||
      !values.length ||
      values[0] === null ||
      values.some(
        (v) =>
          v !== null && (!Number.isInteger(v) || v < -999 || v > 999),
      )
    ) {
      throw new Error(LIMIT);
    }
    const nodes = [];
    function make(val, parent, side) {
      const depth = parent === null ? 0 : nodes[parent].depth + 1;
      const node = {id: nodes.length, val, left: null, right: null,
        parent, side, depth};
      nodes.push(node);
      if (parent !== null) nodes[parent][side] = node.id;
      return node.id;
    }
    const queue = [make(values[0], null, null)];
    let i = 1;
    while (queue.length && i < values.length) {
      const id = queue.shift();
      for (const side of ['left', 'right']) {
        if (i < values.length && values[i] !== null) {
          queue.push(make(values[i], id, side));
        }
        i++;
      }
    }
    if (i < values.length && values.slice(i).some((v) => v !== null)) {
      throw new Error('陣列有接不上任何節點的值：null 節點的子節點不能有值。');
    }
    const vals = nodes.map((n) => n.val);
    if (
      nodes.length < 2 ||
      nodes.length > 20 ||
      new Set(vals).size !== vals.length ||
      Math.max(...nodes.map((n) => n.depth)) > 5
    ) {
      throw new Error(LIMIT);
    }
    let rank = 0;
    (function inorder(id) {
      if (id === null) return;
      inorder(nodes[id].left);
      nodes[id].x = rank++;
      inorder(nodes[id].right);
    })(0);
    return nodes;
  }

  function trace(values, pVal, qVal) {
    const nodes = build(values);
    const find = (v) => nodes.findIndex((n) => n.val === v);
    const p = find(pVal);
    const q = find(qVal);
    if (!Number.isInteger(pVal) || !Number.isInteger(qVal) ||
        p < 0 || q < 0) {
      throw new Error('p 和 q 必須是樹裡的節點值。');
    }
    if (p === q) throw new Error('p 和 q 必須是兩個不同的節點。');

    const frames = [];
    const stack = [];
    const status = nodes.map(() => 'idle');
    const ret = {};
    let answer;
    const name = (id) => (id === null ? 'None' : `節點 ${nodes[id].val}`);
    const short = (id) =>
      id === undefined ? '?' : id === null ? 'None' : String(nodes[id].val);

    function add(phase, line, title, note, extra = {}) {
      frames.push({
        phase,
        line,
        title,
        note,
        stack: stack.map((s) => ({...s})),
        status: [...status],
        ret: {...ret},
        answer,
        ...extra,
      });
    }

    function markSkipped(id) {
      for (const side of ['left', 'right']) {
        const child = nodes[id][side];
        if (child !== null) {
          status[child] = 'skipped';
          markSkipped(child);
        }
      }
    }

    function lca(id, parent, side) {
      stack.push({id, parent, side, left: undefined, right: undefined});
      const ghost = id === null ? {parent, side} : null;
      const where = parent === null
        ? '從根節點開始'
        : `${name(parent)} 的${side === 'left' ? '左' : '右'}子節點`;
      if (id === null) {
        add('call', [2], '呼叫 lowestCommonAncestor(None)',
          `${where}是空的，這層 root = None。`, {cur: null, ghost});
        add('base', [3], 'not root 成立',
          '走到空節點，這條路上沒有 p 也沒有 q。', {cur: null, ghost});
        add('return', [4], '回傳 None',
          '空子樹回報「什麼都沒找到」。', {cur: null, ghost, value: null});
        stack.pop();
        return null;
      }
      status[id] = 'active';
      add('call', [2], `呼叫 lowestCommonAncestor(${nodes[id].val})`,
        `${where}，這層 root = ${name(id)}。`, {cur: id});
      if (id === p || id === q) {
        const who = id === p ? 'p' : 'q';
        add('base', [3], `root == ${who} 成立`,
          `比較的是節點身分：這個 root 就是 ${who} 指向的那個節點。`,
          {cur: id});
        ret[id] = id;
        status[id] = 'done';
        markSkipped(id);
        add('return', [4], `回傳 ${name(id)}，不再往下找`,
          `如果另一個節點在它底下，答案就是 ${who} 自己；` +
            '如果不在，上層會從另一側找到它。所以這棵子樹不必再走。',
          {cur: id, value: id});
        stack.pop();
        return id;
      }
      add('base', [3], '三個條件都不成立',
        `${name(id)} 不是空節點，也不是 p 或 q，要往兩側子樹找。`,
        {cur: id});

      const top = stack.at(-1);
      add('descend', [6], '往左子樹遞迴',
        `先把 root.left（${name(nodes[id].left)}）交給下一層，` +
          `${name(id)} 在呼叫堆疊裡等它回報。`, {cur: id, toward: 'left'});
      const left = lca(nodes[id].left, id, 'left');
      top.left = left;
      add('receive', [6], `left = ${short(left)}`,
        left === null
          ? '左子樹裡沒有 p 也沒有 q。'
          : `左子樹回報 ${name(left)}：p 或 q（或它們的 LCA）在左邊。`,
        {cur: id, from: nodes[id].left, fromSide: 'left', value: left});

      add('descend', [7], '往右子樹遞迴',
        `再把 root.right（${name(nodes[id].right)}）交給下一層。`,
        {cur: id, toward: 'right'});
      const right = lca(nodes[id].right, id, 'right');
      top.right = right;
      add('receive', [7], `right = ${short(right)}`,
        right === null
          ? '右子樹裡沒有 p 也沒有 q。'
          : `右子樹回報 ${name(right)}：p 或 q（或它們的 LCA）在右邊。`,
        {cur: id, from: nodes[id].right, fromSide: 'right', value: right});

      const both = left !== null && right !== null;
      add('check', [9], both ? 'left 和 right 都有值' : 'left and right 不成立',
        both
          ? 'p 和 q 分別出現在左右兩側，兩條路在這裡交會。'
          : left === null && right === null
            ? '兩側都沒找到，這棵子樹跟 p、q 無關。'
            : '只有一側找到東西，交會點不在這裡。',
        {cur: id});
      let value;
      if (both) {
        value = id;
        answer = id;
        ret[id] = id;
        status[id] = 'done';
        add('found', [10], `回傳 root：${name(id)} 是 LCA`,
          '這是最低的交會點：再往上的祖先，p、q 都會在同一側。',
          {cur: id, value});
      } else {
        value = left !== null ? left : right;
        ret[id] = value;
        status[id] = 'done';
        add('return', [12], `回傳 left or right = ${short(value)}`,
          value === null
            ? '兩側都是 None，往上回報 None。'
            : `把找到的 ${name(value)} 原封不動往上傳，讓上層繼續判斷。`,
          {cur: id, value});
      }
      stack.pop();
      return value;
    }

    add('init', [], '準備開始',
      `p = ${pVal}、q = ${qVal}。每層遞迴回報它的子樹裡找到了什麼：` +
        'None、p、q，或已經算好的 LCA。', {cur: undefined});
    const result = lca(0, null, null);
    answer = result;
    add('done', [], `答案：${name(result)}`,
      result === p || result === q
        ? `${name(result)} 本身就是另一個節點的祖先，所以它就是 LCA。`
        : `p 和 q 在 ${name(result)} 分別位於左右兩側。`,
      {cur: result, value: result});
    return {nodes, p, q, frames};
  }

  if (typeof module !== 'undefined') module.exports = trace;
  else root.lcaTrace = trace;
})(globalThis);
