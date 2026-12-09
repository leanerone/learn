// ========== 知识图谱视图 ==========
// 由 knowledge-graph 的数据自动整理成逻辑图 / 思维导图，节点可拖动，关系可以直接在图上增删改。
// 纯 SVG 实现，不依赖绘图库；颜色全部走主题 token，深浅色自动跟随。

const GRAPH_VIEW_KEY = 'eap-graph-view';
const GRAPH_DRAFT_KEY = 'eap-graph-draft';
const GRAPH_VIEWS = { logic: '逻辑图', mind: '思维导图', free: '自由布局' };
const GRAPH_LEGEND = [['core', '核心系统'], ['protocol', '协议基础'], ['adjacent', '上下游系统'], ['outer', '外围系统'], ['external', '外部节点']];

// 节点的配色类别：系统按范围分，协议 / 外部节点 / 学习地图的节点各自一类
function graphKind(n) {
  if (n.type === 'system') return n.scope === 'core' || n.scope === 'adjacent' ? n.scope : 'outer';
  return ['protocol', 'external', 'root', 'ms', 'task'].includes(n.type) ? n.type : 'outer';
}
const gRound = v => Math.round(v * 10) / 10;
const gClamp = (v, a, b) => Math.min(b, Math.max(a, v));
const gPair = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
// 三次贝塞尔曲线上的点
const gBez = (p0, c1, c2, p1, t) => (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * c1 + 3 * (1 - t) * t * t * c2 + t ** 3 * p1;

const Graph = {
  pending: {},
  keepSelect: null,
  live: [],

  // 页面函数先登记数据，App.render 把页面画完后统一挂载
  stage(key, data) { this.pending[key] = data; },

  mountAll(root) {
    this.live.forEach(v => v.destroy());
    this.live = [];
    const pending = this.pending;
    this.pending = {};
    root.querySelectorAll('[data-graph]').forEach(el => {
      const data = pending[el.dataset.graph];
      if (!data) return;
      try {
        const v = Object.create(this);
        v.init(el, data);
        this.live.push(v);
      } catch (e) {
        console.error(e);
        el.innerHTML = `<div class="empty" style="margin:14px"><b>图谱绘制出错</b><p>${esc(e.message)}</p></div>`;
      }
    });
  },

  // 知识库的数据 → 图谱用的节点列表（没有 md 文件的端点作为外部节点）
  fromKg(nodes, graph) {
    return {
      nodes: [
        ...nodes.map(n => ({ id: n.key, name: n.name, type: n.type === 'protocol' ? 'protocol' : 'system', scope: n.scope || 'outer', status: n.status || 'draft', summary: n.summary || '', href: '#/kb?node=' + n.key })),
        ...(graph.external || []).map(x => ({ id: x.id, name: x.name || x.id, type: 'external', note: x.note || '' }))
      ],
      edges: graph.edges || [],
      external: graph.external || [],
      layout: graph.layout || {}
    };
  },

  // 学习路线的数据 → 以「EAP 业务大脑」为根的学习地图
  fromPath(tasks, checks, phases) {
    const done = new Set(checks.map(c => c.task_id));
    const weeks = list => (list.length > 1 ? `第 ${Math.min(...list.map(t => t.week))}–${Math.max(...list.map(t => t.week))} 周` : `第 ${(list[0] || {}).week || ''} 周`);
    return {
      nodes: [
        { id: 'root', name: 'EAP 业务大脑', type: 'root', sub: `${tasks.length} 个任务 · 已完成 ${tasks.filter(t => done.has(t.id)).length} 个`, href: '#/path' },
        ...Object.keys(phases).map(k => ({ id: 'ms-' + k, name: `${k} · ${(MS[k] || {}).short || ''}`, type: 'ms', sub: `${weeks(phases[k])} · ${phases[k].filter(t => done.has(t.id)).length}/${phases[k].length} 已完成`, href: '#/path?ms=' + encodeURIComponent(k) })),
        ...tasks.map(t => ({ id: 't' + t.id, name: t.title, type: 'task', done: done.has(t.id), href: '#/path?task=' + t.id }))
      ],
      edges: tasks.map(t => ({ from: 'ms-' + t.phase, to: 't' + t.id })),
      opts: { views: ['mind'], fixedRoot: 'root', label: '六个月学习地图', hint: '拖动平移 · 双指或 Ctrl + 滚轮缩放 · 点任务直接打开' }
    };
  },

  // ---------- 初始化 ----------
  init(el, data) {
    this.el = el;
    this.o = data.opts || {};
    this.editor = !!data.editor;
    this.zoomOnWheel = this.editor || !!this.o.zoomOnWheel;
    this.nodes = data.nodes;
    this.byId = new Map(this.nodes.map(n => [n.id, n]));
    this.edges = (data.edges || []).filter(e => e && e.from !== e.to && this.byId.has(e.from) && this.byId.has(e.to));
    this.external = this.editor ? (data.external || []).map(x => ({ ...x })) : [];

    this.views = this.o.views || ['logic', 'mind', 'free'];
    const pref = localStorage.getItem(GRAPH_VIEW_KEY);
    this.view = this.views.includes(pref) ? pref : (this.views.includes('logic') ? 'logic' : this.views[0]);
    // 手工调整过的位置：saved 是文件里的，over 是当前看到的（含本机暂存、还没保存的）
    let draft = null;
    if (this.editor) { try { draft = JSON.parse(localStorage.getItem(GRAPH_DRAFT_KEY) || 'null'); } catch (e) { draft = null; } }
    const savedRoot = data.layout && data.layout.root;
    this.baseRoot = this.byId.has(savedRoot) ? savedRoot : '';
    if (!this.baseRoot) this.baseRoot = this.defaultRoot();
    this.rootId = this.o.fixedRoot || (draft && this.byId.has(draft.root) ? draft.root : this.baseRoot);
    // 手工改过文件时可能混进无效坐标，只认 x / y 都是数字的
    const clean = m => Object.fromEntries(Object.entries(m || {}).filter(([, p]) => p && typeof p.x === 'number' && typeof p.y === 'number'));
    this.saved = {};
    this.over = {};
    ['logic', 'mind', 'free'].forEach(v => {
      this.saved[v] = clean(data.layout && data.layout.positions && data.layout.positions[v]);
      this.over[v] = { ...this.saved[v], ...clean(draft && draft.positions && draft.positions[v]) };
    });

    this.collapsed = new Set();
    this.sel = null;             // { type: 'node', id } | { type: 'edge', e } | { type: 'form', form }
    this.linking = false;        // 连线模式
    this.linkFrom = null;
    this.draftEdge = null;       // 刚连上、还没填名称的关系
    this.tf = { x: 0, y: 0, k: 1 };
    this.pointers = new Map();
    this.pan = null; this.drag = null; this.pinch = null;
    this.userMoved = false;
    this.pos = new Map(); this.notes = []; this.kids = null; this.parent = null; this.layer = null;
    this.size = new Map();
    this.family = getComputedStyle(document.body).fontFamily;
    this.ctx = document.createElement('canvas').getContext('2d');

    el.classList.add('graph');
    el.classList.toggle('is-editor', this.editor);
    el.innerHTML = `<div class="g-bar"></div>
      <div class="g-stage">
        <svg class="g-svg" role="group" aria-label="${esc(this.o.label || '知识图谱')}"><g class="g-world"></g></svg>
        <div class="g-hint"></div>
      </div>`;
    this.barEl = el.querySelector('.g-bar');
    this.stageEl = el.querySelector('.g-stage');
    this.svgEl = el.querySelector('.g-svg');
    this.world = el.querySelector('.g-world');
    this.hintEl = el.querySelector('.g-hint');
    if (this.editor) {
      this.panelEl = document.createElement('aside');
      this.panelEl.className = 'g-panel';
      this.panelEl.setAttribute('aria-label', '图谱详情');
      el.after(this.panelEl);
    }

    this.sync();
    this.bind();
    this.renderBar();
    this.draw();
    this.fit();
    this.renderPanel();
    this.ro = new ResizeObserver(() => { if (!this.userMoved) this.fit(); });
    this.ro.observe(this.stageEl);
    if (data.select && this.byId.has(data.select)) this.select({ type: 'node', id: data.select });
  },

  destroy() { if (this.ro) this.ro.disconnect(); },

  // ---------- 文字尺寸 ----------
  font(weight, px) { return `${weight} ${px}px ${this.family}`; },
  textW(text, font) { this.ctx.font = font; return this.ctx.measureText(text).width; },
  // 名称太长时截断，保证节点不会无限宽
  fitText(text, max, font) {
    if (this.textW(text, font) <= max) return text;
    let s = text;
    while (s.length > 1 && this.textW(s + '…', font) > max) s = s.slice(0, -1);
    return s + '…';
  },
  labelOf(n) {
    if (n.type === 'task') return { name: n.name, sub: '', icon: n.done ? 'check-circle' : 'circle' };
    if (n.type === 'ms') return { name: n.name, sub: n.sub || '', icon: 'flag' };
    if (n.type === 'root') return { name: n.name, sub: n.sub || '', icon: 'brain' };
    if (n.type === 'external') return { name: n.name, sub: n.note || '外部节点', icon: 'box' };
    return { name: n.name, sub: `${SCOPE[n.scope] || '外围'} · ${(STATUS[n.status] || {}).label || ''}`, icon: n.type === 'protocol' ? 'radio-tower' : 'server' };
  },
  sizeOf(n) {
    if (this.size.has(n.id)) return this.size.get(n.id);
    const l = this.labelOf(n);
    const f1 = this.font(600, 13.5), f2 = this.font(500, 11.5);
    const name = this.fitText(l.name, 200, f1);
    const sub = l.sub ? this.fitText(l.sub, 200, f2) : '';
    const s = { w: Math.max(96, Math.ceil(Math.max(this.textW(name, f1), this.textW(sub, f2))) + 52), h: sub ? 50 : 34, name, sub, icon: l.icon };
    this.size.set(n.id, s);
    return s;
  },

  // ---------- 图结构 ----------
  // 节点或关系变动后调用：重建索引，重新量尺寸
  sync() {
    this.byId = new Map(this.nodes.map(n => [n.id, n]));
    this.size = new Map();
    this._nbrs = null;
  },
  nbrs() {
    if (this._nbrs) return this._nbrs;
    const m = new Map(this.nodes.map(n => [n.id, new Set()]));
    this.edges.forEach(e => { m.get(e.from).add(e.to); m.get(e.to).add(e.from); });
    this._nbrs = new Map([...m].map(([id, s]) => [id, [...s]]));
    return this._nbrs;
  },
  defaultRoot() {
    const nbrs = this.nbrs();
    const score = n => (n.type === 'root' ? 1e6 : 0) + (graphKind(n) === 'core' ? 1000 : 0) + nbrs.get(n.id).length;
    return (this.nodes.slice().sort((a, b) => score(b) - score(a))[0] || {}).id;
  },

  // ---------- 布局 ----------
  layout() {
    const L = this.view === 'mind' ? this.layoutMind()
      : this.view === 'free' && Object.keys(this.over.free).length ? this.layoutFree()
      : this.layoutLogic();
    const over = this.over[this.view] || {};
    Object.keys(over).forEach(id => { if (L.pos.has(id)) L.pos.set(id, { x: over[id].x, y: over[id].y }); });
    return L;
  },

  // 逻辑图：按最长路径分层（左 → 右），层内按邻居的重心排序并对齐
  layoutLogic() {
    const nodes = this.nodes;
    const out = new Map(nodes.map(n => [n.id, []])), deg = new Map(nodes.map(n => [n.id, 0]));
    this.edges.forEach(e => { out.get(e.from).push(e); deg.set(e.from, deg.get(e.from) + 1); deg.set(e.to, deg.get(e.to) + 1); });
    // 成环的「回边」不参与分层，否则层数会被一路推高（图上仍然画出来）
    const back = new Set(), state = new Map();
    const visit = u => {
      state.set(u, 1);
      out.get(u).forEach(e => { if (state.get(e.to) === 1) back.add(e); else if (!state.get(e.to)) visit(e.to); });
      state.set(u, 2);
    };
    nodes.forEach(n => { if (!state.get(n.id)) visit(n.id); });
    const fwd = this.edges.filter(e => !back.has(e));
    const layer = new Map(nodes.map(n => [n.id, 0]));
    for (let i = 0; i <= nodes.length; i++) {
      let changed = false;
      fwd.forEach(e => { if (layer.get(e.to) <= layer.get(e.from)) { layer.set(e.to, layer.get(e.from) + 1); changed = true; } });
      if (!changed) break;
    }
    this.layer = layer;
    const linked = nodes.filter(n => deg.get(n.id) > 0);
    const cols = [];
    linked.forEach(n => (cols[layer.get(n.id)] = cols[layer.get(n.id)] || []).push(n));
    const nbrs = this.nbrs();
    const rank = { core: 0, protocol: 1, adjacent: 2, outer: 3 };
    cols.forEach(col => col.sort((a, b) => (rank[graphKind(a)] || 0) - (rank[graphKind(b)] || 0) || deg.get(b.id) - deg.get(a.id)));

    const index = col => { const m = new Map(); col.forEach((n, i) => m.set(n.id, i)); return m; };
    // 左右各扫两遍：把每个节点排到它邻居的平均位置附近，减少连线交叉
    for (let sweep = 0; sweep < 4 && cols.length > 1; sweep++) {
      const ltr = sweep % 2 === 0;
      for (let c = ltr ? 1 : cols.length - 2; ltr ? c < cols.length : c >= 0; c += ltr ? 1 : -1) {
        const near = index(cols[c + (ltr ? -1 : 1)]), own = index(cols[c]);
        const bary = n => {
          const ns = nbrs.get(n.id).filter(id => near.has(id));
          return ns.length ? ns.reduce((s, id) => s + near.get(id), 0) / ns.length : own.get(n.id);
        };
        cols[c].sort((a, b) => bary(a) - bary(b));
      }
    }

    const GAPX = 96, GAPY = 30;
    const colW = cols.map(col => Math.max(...col.map(n => this.sizeOf(n).w)));
    const colX = [];
    let x = 0;
    colW.forEach((w, i) => { colX[i] = x + w / 2; x += w + GAPX; });
    const pos = new Map();
    cols.forEach((col, c) => {
      const hs = col.map(n => this.sizeOf(n).h);
      let y = -(hs.reduce((s, h) => s + h, 0) + GAPY * (col.length - 1)) / 2;
      col.forEach((n, i) => { pos.set(n.id, { x: colX[c], y: y + hs[i] / 2 }); y += hs[i] + GAPY; });
    });
    // 纵向对齐：贴近邻居的重心，再从上到下消除重叠，最后整体往上收回
    for (const dir of [1, -1, 1]) {
      for (let c = dir > 0 ? 0 : cols.length - 1; dir > 0 ? c < cols.length : c >= 0; c += dir) {
        const col = cols[c], prev = c - dir;
        if (prev < 0 || prev >= cols.length) continue;
        const want = col.map(n => {
          const ns = nbrs.get(n.id).filter(id => layer.get(id) === prev);
          return ns.length ? ns.reduce((s, id) => s + pos.get(id).y, 0) / ns.length : pos.get(n.id).y;
        });
        const half = col.map(n => this.sizeOf(n).h / 2);
        const y = want.slice();
        for (let i = 1; i < col.length; i++) y[i] = Math.max(y[i], y[i - 1] + half[i - 1] + GAPY + half[i]);
        const up = Math.min(...y.map((v, i) => v - want[i]));
        col.forEach((n, i) => { pos.get(n.id).y = y[i] - up; });
      }
    }

    const notes = [];
    this.loneRow(nodes.filter(n => deg.get(n.id) === 0), pos, notes, '还没有连线的节点');
    return { pos, notes, tree: new Set() };
  },

  // 没有连线的节点排在图下方，每行最多 5 个
  loneRow(list, pos, notes, text) {
    if (!list.length) return;
    let bottom = -60;
    pos.forEach((p, id) => { bottom = Math.max(bottom, p.y + this.sizeOf(this.byId.get(id)).h / 2); });
    notes.push({ x: 0, y: bottom + 62, text });
    for (let i = 0; i < list.length; i += 5) {
      const row = list.slice(i, i + 5);
      bottom += i ? 58 : 104;
      const ws = row.map(n => this.sizeOf(n).w);
      let x = -(ws.reduce((s, w) => s + w, 0) + 48 * (row.length - 1)) / 2;
      row.forEach((n, j) => { pos.set(n.id, { x: x + ws[j] / 2, y: bottom }); x += ws[j] + 48; });
    }
  },

  // 思维导图：以中心节点为根做广度优先生成树，分支分列左右两侧
  layoutMind() {
    const nbrs = this.nbrs();
    if (!this.byId.has(this.rootId)) this.rootId = this.defaultRoot();
    const root = this.rootId;
    const parent = new Map([[root, null]]), kids = new Map(this.nodes.map(n => [n.id, []]));
    const order = new Map(this.nodes.map((n, i) => [n.id, i]));
    const rank = n => { const i = ['core', 'protocol', 'adjacent', 'outer'].indexOf(graphKind(n)); return i < 0 ? 4 : i; };
    const cmp = (a, b) => rank(a) - rank(b) || nbrs.get(b.id).length - nbrs.get(a.id).length || order.get(a.id) - order.get(b.id);
    const queue = [root];
    for (let i = 0; i < queue.length; i++) {
      const u = queue[i];
      nbrs.get(u).map(id => this.byId.get(id)).filter(v => !parent.has(v.id)).sort(cmp)
        .forEach(v => { parent.set(v.id, u); kids.get(u).push(v.id); queue.push(v.id); });
    }
    this.kids = kids; this.parent = parent;
    // 被折叠分支下的节点不参与排布
    const hid = new Set();
    const walk = id => kids.get(id).forEach(k => { hid.add(k); walk(k); });
    this.collapsed.forEach(walk);
    const vk = id => kids.get(id).filter(k => !hid.has(k));

    const pos = new Map([[root, { x: 0, y: 0 }]]);
    const notes = [];
    const branches = vk(root);
    const leaves = id => { const ks = vk(id); return ks.length ? ks.reduce((s, k) => s + leaves(k), 0) : 1; };
    const total = branches.reduce((s, id) => s + leaves(id), 0);
    // 分支按顺序先排右侧，叶子数过半后的排到左侧
    const right = [], left = [];
    let acc = 0;
    branches.forEach((id, i) => {
      if (!right.length || (acc < total / 2 && i < branches.length - 1)) right.push(id); else left.push(id);
      acc += leaves(id);
    });
    this.layoutSide(right, 1, vk, pos);
    this.layoutSide(left, -1, vk, pos);
    this.loneRow(this.nodes.filter(n => !parent.has(n.id)), pos, notes, '未连接到中心节点');

    const tree = new Set();
    parent.forEach((p, id) => { if (p) tree.add(gPair(p, id)); });
    return { pos, notes, tree };
  },

  // 一侧的分支：叶子自上而下各占一行，父节点落在第一个和最后一个子节点之间
  layoutSide(ids, dir, vk, pos) {
    if (!ids.length) return;
    const rows = [], all = [], depth = new Map(), branch = new Map();
    const walk = (id, d, top) => {
      depth.set(id, d); branch.set(id, top); all.push(id);
      const ks = vk(id);
      if (!ks.length) rows.push(id); else ks.forEach(k => walk(k, d + 1, top));
    };
    ids.forEach(id => walk(id, 1, id));
    const hOf = id => this.sizeOf(this.byId.get(id)).h;
    const total = rows.reduce((s, id) => s + hOf(id), 0) + 16 * (rows.length - 1) + 28 * (ids.length - 1);
    let y = -total / 2;
    rows.forEach((id, i) => {
      if (i && branch.get(id) !== branch.get(rows[i - 1])) y += 28;
      pos.set(id, { x: 0, y: y + hOf(id) / 2 });
      y += hOf(id) + 16;
    });
    // 内层节点要等子节点排好才能定位，所以自下而上处理
    all.slice().reverse().forEach(id => {
      const ks = vk(id);
      if (!ks.length) return;
      const a = pos.get(ks[0]).y, b = pos.get(ks[ks.length - 1]).y;
      pos.set(id, { x: 0, y: (a + b) / 2 });
    });
    // 横向：每一层贴着上一层最宽的节点往外排
    const maxW = new Map();
    all.forEach(id => { const w = this.sizeOf(this.byId.get(id)).w, d = depth.get(id); if (w > (maxW.get(d) || 0)) maxW.set(d, w); });
    let edge = dir * (this.sizeOf(this.byId.get(this.rootId)).w / 2 + 64);
    [...maxW.keys()].sort((a, b) => a - b).forEach(d => {
      all.filter(id => depth.get(id) === d).forEach(id => {
        const w = this.sizeOf(this.byId.get(id)).w;
        pos.get(id).x = dir > 0 ? edge + w / 2 : edge - w / 2;
      });
      edge += dir * (maxW.get(d) + 64);
    });
  },

  // 自由布局：用手工保存的位置，没保存过的节点沿用逻辑图的位置
  layoutFree() {
    const L = this.layoutLogic();
    Object.keys(this.over.free).forEach(id => { if (L.pos.has(id)) L.pos.set(id, { x: this.over.free[id].x, y: this.over.free[id].y }); });
    L.notes = [];
    return L;
  },

  // ---------- 绘制 ----------
  draw() {
    const L = this.layout();
    this.pos = L.pos; this.notes = L.notes;
    const vis = new Set([...L.pos.keys()]);
    this.shown = this.edges.filter(e => vis.has(e.from) && vis.has(e.to));
    this.world.innerHTML = `<g class="g-edges">${this.shown.map(e => this.edgeSvg(e, L.tree.has(gPair(e.from, e.to)))).join('')}</g>
      <g class="g-notes">${L.notes.map(n => `<text class="g-note" x="${gRound(n.x)}" y="${gRound(n.y)}" text-anchor="middle" dominant-baseline="central">${esc(n.text)}</text>`).join('')}</g>
      <g class="g-nodes">${this.nodes.filter(n => vis.has(n.id)).map(n => this.nodeSvg(n)).join('')}</g>
      <path class="g-tmp" hidden/>`;
    this.tmp = this.world.querySelector('.g-tmp');
    this.elById = new Map([...this.world.querySelectorAll('.g-node')].map(g => [g.dataset.id, g]));
    this.edgeEls = new Map();
    this.world.querySelectorAll('.g-edge').forEach(g => {
      const key = g.dataset.key;
      const e = this.shown.find(x => x.from + '>' + x.to === key);
      this.edgeEls.set(key, { el: g, e, tree: g.classList.contains('is-tree'), line: g.querySelector('.g-line'), arrow: g.querySelector('.g-arrow'), label: g.querySelector('.g-elabel'), hit: g.querySelector('.g-hit') });
    });
    if (this.linking && this.linkFrom) this.tmp.hidden = false;
    this.applyTf();
    this.applySel();
  },

  nodeSvg(n) {
    const p = this.pos.get(n.id), s = this.sizeOf(n);
    const tx = -s.w / 2 + 38;
    const kids = this.view === 'mind' && this.kids ? this.kids.get(n.id) : [];
    const right = p.x >= this.pos.get(this.rootId).x;
    return `<g class="g-node t-${graphKind(n)}${n.done ? ' done' : ''}${this.view === 'mind' && n.id === this.rootId ? ' is-root' : ''}" data-id="${esc(n.id)}" transform="translate(${gRound(p.x)},${gRound(p.y)})" tabindex="0" role="button" aria-label="${esc(s.name)}">
      <rect class="g-box" x="${-s.w / 2}" y="${-s.h / 2}" width="${s.w}" height="${s.h}" rx="10"/>
      <svg class="g-ico" x="${-s.w / 2 + 14}" y="-8" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[s.icon] || ICONS.circle}</svg>
      <text class="g-name" x="${tx}" y="${s.sub ? -8 : 0}">${esc(s.name)}</text>
      ${s.sub ? `<text class="g-sub" x="${tx}" y="9.5">${esc(s.sub)}</text>` : ''}
      ${kids.length ? `<g class="g-toggle" data-toggle="${esc(n.id)}" transform="translate(${right ? s.w / 2 + 1 : -s.w / 2 - 1},0)"><circle r="8"/><text y=".5">${this.collapsed.has(n.id) ? kids.length : '−'}</text></g>` : ''}
    </g>`;
  },

  // 两个节点之间的连线：从起点朝向终点一侧的边出发，箭头贴在终点上
  edgeGeom(a, b, tree) {
    const A = this.pos.get(a.id), B = this.pos.get(b.id);
    const sa = this.sizeOf(a), sb = this.sizeOf(b);
    const V = { right: [1, 0], left: [-1, 0], bottom: [0, 1], top: [0, -1] };
    let fa, tb;
    if (tree) {
      // 思维导图的分支：子节点用朝向中心的一侧，父节点用朝外的一侧
      const childIsA = this.parent.get(a.id) === b.id;
      const childRight = (childIsA ? A.x : B.x) >= this.pos.get(this.rootId).x;
      fa = childIsA ? (childRight ? 'left' : 'right') : (childRight ? 'right' : 'left');
      tb = childIsA ? (childRight ? 'right' : 'left') : (childRight ? 'left' : 'right');
    } else {
      const dx = B.x - A.x, dy = B.y - A.y;
      const horiz = Math.abs(dx) >= Math.abs(dy) * 0.8;
      const forward = horiz ? dx >= 0 : dy >= 0;
      const [s1, s2] = horiz ? ['right', 'left'] : ['bottom', 'top'];
      fa = forward ? s1 : s2; tb = forward ? s2 : s1;
    }
    const at = (P, s, v) => [P.x + v[0] * s.w / 2, P.y + v[1] * s.h / 2];
    const [x1, y1] = at(A, sa, V[fa]), [x2, y2] = at(B, sb, V[tb]);
    const horiz = fa === 'right' || fa === 'left';
    const mx = (x2 - x1) / 2, my = (y2 - y1) / 2;
    const d = horiz
      ? `M${gRound(x1)},${gRound(y1)} C${gRound(x1 + mx)},${gRound(y1)} ${gRound(x2 - mx)},${gRound(y2)} ${gRound(x2)},${gRound(y2)}`
      : `M${gRound(x1)},${gRound(y1)} C${gRound(x1)},${gRound(y1 + my)} ${gRound(x2)},${gRound(y2 - my)} ${gRound(x2)},${gRound(y2)}`;
    const dir = horiz ? [Math.sign(x2 - x1) || 1, 0] : [0, Math.sign(y2 - y1) || 1];
    const nx = -dir[1], ny = dir[0], L = 9, W = 4.5;
    const arrow = `M${gRound(x2)},${gRound(y2)} L${gRound(x2 - dir[0] * L + nx * W)},${gRound(y2 - dir[1] * L + ny * W)} L${gRound(x2 - dir[0] * L - nx * W)},${gRound(y2 - dir[1] * L - ny * W)} Z`;
    // 名称落在曲线中点；跨越多层的长线改为放在起点后的空隙里，避免压在中间一层的节点上
    let lx = (x1 + x2) / 2, ly = (y1 + y2) / 2;
    if (horiz && this.layer && Math.abs(this.layer.get(a.id) - this.layer.get(b.id)) > 1) {
      const goal = x1 + dir[0] * 48;
      for (let i = 1; i <= 40; i++) {
        const t = i / 40;
        const px = gBez(x1, x1 + mx, x2 - mx, x2, t);
        if ((dir[0] > 0 && px >= goal) || (dir[0] < 0 && px <= goal)) { lx = px; ly = gBez(y1, y1, y2, y2, t); break; }
      }
    }
    return { d, arrow, lx, ly };
  },

  edgeSvg(e, tree) {
    const g = this.edgeGeom(this.byId.get(e.from), this.byId.get(e.to), tree);
    const cross = this.view === 'mind' && !tree;
    return `<g class="g-edge${cross ? ' is-cross' : ''}${tree ? ' is-tree' : ''}${e.verified ? ' is-verified' : ' is-unverified'}" data-key="${esc(e.from)}&gt;${esc(e.to)}">
      <path class="g-line" d="${g.d}"/><path class="g-arrow" d="${g.arrow}"/>
      ${e.label ? `<text class="g-elabel" x="${gRound(g.lx)}" y="${gRound(g.ly)}" text-anchor="middle" dominant-baseline="central">${esc(e.label)}</text>` : ''}
      ${this.editor ? `<path class="g-hit" d="${g.d}"/>` : ''}
    </g>`;
  },

  // 拖动节点时只更新这个节点和与它相连的线
  setPos(id, x, y) {
    const p = this.pos.get(id);
    if (!p) return;
    p.x = x; p.y = y;
    const el = this.elById.get(id);
    if (el) el.setAttribute('transform', `translate(${gRound(x)},${gRound(y)})`);
    this.edgeEls.forEach(x2 => {
      if (!x2.e || (x2.e.from !== id && x2.e.to !== id)) return;
      const g = this.edgeGeom(this.byId.get(x2.e.from), this.byId.get(x2.e.to), x2.tree);
      x2.line.setAttribute('d', g.d);
      x2.arrow.setAttribute('d', g.arrow);
      if (x2.hit) x2.hit.setAttribute('d', g.d);
      if (x2.label) { x2.label.setAttribute('x', gRound(g.lx)); x2.label.setAttribute('y', gRound(g.ly)); }
    });
  },

  // ---------- 视口 ----------
  tfStr() { return `translate(${gRound(this.tf.x)},${gRound(this.tf.y)}) scale(${gRound(this.tf.k * 1000) / 1000})`; },
  applyTf() {
    this.world.setAttribute('transform', this.tfStr());
    // 缩得很小时连线上的名称会糊成一片，先藏起来
    this.svgEl.classList.toggle('is-far', this.tf.k < 0.6);
    const z = this.barEl.querySelector('.g-zoom');
    if (z) z.textContent = Math.round(this.tf.k * 100) + '%';
  },
  bounds() {
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    this.pos.forEach((p, id) => {
      const s = this.sizeOf(this.byId.get(id));
      x1 = Math.min(x1, p.x - s.w / 2); y1 = Math.min(y1, p.y - s.h / 2);
      x2 = Math.max(x2, p.x + s.w / 2); y2 = Math.max(y2, p.y + s.h / 2);
    });
    this.notes.forEach(n => { x1 = Math.min(x1, n.x - 110); y1 = Math.min(y1, n.y - 12); });
    if (x1 === Infinity) return { x: -200, y: -100, w: 400, h: 200 };
    return { x: x1 - 28, y: y1 - 28, w: x2 - x1 + 56, h: y2 - y1 + 56 };
  },
  // 让整张图刚好放进可视区域；窄屏上不缩得太小，改为居中显示、自己平移查看
  fit() {
    const box = this.stageEl.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const b = this.bounds();
    const minK = box.width < 640 ? 0.6 : 0.3;
    const k = gClamp(Math.min(box.width / b.w, box.height / b.h, 1.25), minK, 1.25);
    this.tf = { k, x: box.width / 2 - (b.x + b.w / 2) * k, y: box.height / 2 - (b.y + b.h / 2) * k };
    this.userMoved = false;
    this.applyTf();
  },
  zoomAt(cx, cy, f) {
    const box = this.stageEl.getBoundingClientRect();
    const px = cx - box.left, py = cy - box.top;
    const k = gClamp(this.tf.k * f, 0.2, 2.5);
    if (k === this.tf.k) return;
    this.tf = { k, x: px - (px - this.tf.x) * k / this.tf.k, y: py - (py - this.tf.y) * k / this.tf.k };
    this.userMoved = true;
    this.applyTf();
  },
  zoomBy(f) {
    const box = this.stageEl.getBoundingClientRect();
    this.zoomAt(box.left + box.width / 2, box.top + box.height / 2, f);
  },

  // ---------- 选中与高亮 ----------
  select(sel) {
    this.sel = sel;
    this.applySel();
    if (this.editor) this.renderPanel();
  },
  applySel() {
    this.world.querySelectorAll('.is-selected').forEach(el => el.classList.remove('is-selected'));
    const sel = this.sel;
    const node = sel && sel.type === 'node' ? this.elById.get(sel.id) : null;
    if (node) {
      node.classList.add('is-selected');
      // 选中的节点放到最上层
      node.parentNode.appendChild(node);
    }
    if (sel && sel.type === 'edge') {
      const x = this.edgeEls.get(sel.e.from + '>' + sel.e.to);
      if (x) x.el.classList.add('is-selected');
    }
    this.focus(sel && sel.type === 'edge' ? [sel.e.from, sel.e.to] : sel && sel.type === 'node' ? [sel.id] : null);
  },
  // 突出指定的节点和与它们直接相连的节点、连线，其余淡出
  focus(ids) {
    const near = new Set(ids || []);
    (ids || []).forEach(id => this.nbrs().get(id).forEach(k => near.add(k)));
    this.svgEl.classList.toggle('has-focus', !!ids);
    this.elById.forEach((el, key) => el.classList.toggle('is-near', near.has(key)));
    this.edgeEls.forEach(x => x.el.classList.toggle('is-near', !!ids && (ids.includes(x.e.from) || ids.includes(x.e.to))));
  },

  // ---------- 交互 ----------
  bind() {
    const svg = this.svgEl;
    svg.addEventListener('pointerdown', e => this.onDown(e));
    svg.addEventListener('pointermove', e => this.onMove(e));
    svg.addEventListener('pointerup', e => this.onUp(e));
    svg.addEventListener('pointercancel', () => this.endGesture());
    svg.addEventListener('wheel', e => {
      const pinch = e.ctrlKey || e.metaKey;
      // 嵌在页面里时，普通滚轮留给页面滚动；编辑器里滚轮直接缩放
      if (!this.zoomOnWheel && !pinch) return;
      e.preventDefault();
      const dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaMode === 2 ? e.deltaY * 120 : e.deltaY;
      this.zoomAt(e.clientX, e.clientY, Math.exp(-dy * (pinch ? 0.012 : 0.0016)));
    }, { passive: false });
    svg.addEventListener('click', e => {
      const toggle = e.target.closest('.g-toggle');
      if (toggle) this.toggleCollapse(toggle.dataset.toggle);
      else if (e.target.closest('.g-node') && !this.editor) this.clickNode(e.target.closest('.g-node').dataset.id);
    });
    svg.addEventListener('keydown', e => this.onKey(e));
    // 鼠标悬停时突出这个节点和它的直接邻居
    svg.addEventListener('pointerover', e => {
      const node = e.target.closest('.g-node');
      if (node && e.pointerType === 'mouse' && !this.sel) this.focus([node.dataset.id]);
    });
    svg.addEventListener('pointerout', e => {
      if (!this.sel && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('.g-node'))) this.focus(null);
    });

    this.el.addEventListener('click', e => this.onClick(e));
    this.el.addEventListener('change', e => {
      if (e.target.matches('[data-root]')) this.setRoot(e.target.value);
    });
    if (this.panelEl) {
      this.panelEl.addEventListener('click', e => this.onClick(e));
      this.panelEl.addEventListener('submit', e => this.onSubmit(e));
      // 新建节点：类型选「外部节点」时不需要选范围
      this.panelEl.addEventListener('change', e => {
        if (e.target.id === 'gnType') this.panelEl.querySelector('[data-scope]').hidden = e.target.value === 'external';
      });
    }
  },

  onDown(e) {
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.pointers.size === 2) {
      // 第二根手指按下：切换成双指缩放
      this.drag = null; this.pan = null;
      this.svgEl.classList.remove('is-dragging', 'is-panning');
      const box = this.stageEl.getBoundingClientRect();
      const [a, b] = [...this.pointers.values()];
      this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, k: this.tf.k, px: (a.x + b.x) / 2 - box.left, py: (a.y + b.y) / 2 - box.top, tx: this.tf.x, ty: this.tf.y };
      return;
    }
    if (e.target.closest('.g-toggle')) return;
    const node = e.target.closest('.g-node');
    if (node) {
      if (!this.editor) return;
      const p = this.pos.get(node.dataset.id);
      this.drag = { id: node.dataset.id, sx: e.clientX, sy: e.clientY, ox: p.x, oy: p.y, moved: false };
    } else {
      const hit = e.target.closest('.g-hit');
      this.pan = { sx: e.clientX, sy: e.clientY, ox: this.tf.x, oy: this.tf.y, moved: false, edge: hit ? hit.parentNode.dataset.key : null };
    }
    // 捕获失败（例如合成事件 / 指针已被释放）不应阻断拖拽和平移
    if (e.pointerType === 'mouse') {
      try { this.svgEl.setPointerCapture(e.pointerId); } catch (err) { /* 忽略捕获失败 */ }
    }
  },

  onMove(e) {
    if (this.pointers.has(e.pointerId)) this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.pinch && this.pointers.size >= 2) {
      const box = this.stageEl.getBoundingClientRect();
      const [a, b] = [...this.pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const k = gClamp(this.pinch.k * d / this.pinch.d, 0.2, 2.5);
      const px = (a.x + b.x) / 2 - box.left, py = (a.y + b.y) / 2 - box.top;
      this.tf = { k, x: px - (this.pinch.px - this.pinch.tx) * k / this.pinch.k, y: py - (this.pinch.py - this.pinch.ty) * k / this.pinch.k };
      this.userMoved = true;
      this.applyTf();
      return;
    }
    if (this.linking && this.linkFrom) this.drawLink(e);
    if (this.drag) {
      const dx = e.clientX - this.drag.sx, dy = e.clientY - this.drag.sy;
      if (!this.drag.moved) {
        if (Math.hypot(dx, dy) < 4) return;
        this.drag.moved = true;
        this.svgEl.classList.add('is-dragging');
      }
      this.setPos(this.drag.id, this.drag.ox + dx / this.tf.k, this.drag.oy + dy / this.tf.k);
      return;
    }
    if (this.pan) {
      const dx = e.clientX - this.pan.sx, dy = e.clientY - this.pan.sy;
      if (!this.pan.moved) {
        if (Math.hypot(dx, dy) < 3) return;
        this.pan.moved = true;
        this.svgEl.classList.add('is-panning');
      }
      this.tf.x = this.pan.ox + dx;
      this.tf.y = this.pan.oy + dy;
      this.userMoved = true;
      this.applyTf();
    }
  },

  onUp(e) {
    this.pointers.delete(e.pointerId);
    if (this.pinch) { if (this.pointers.size < 2) this.pinch = null; return; }
    if (this.drag) {
      const d = this.drag;
      this.drag = null;
      this.svgEl.classList.remove('is-dragging');
      if (d.moved) {
        const p = this.pos.get(d.id);
        this.over[this.view][d.id] = { x: Math.round(p.x), y: Math.round(p.y) };
        this.saveDraft();
        this.renderBar();
        this.renderPanel();
      } else this.clickNode(d.id);
      return;
    }
    if (this.pan) {
      const p = this.pan;
      this.pan = null;
      this.svgEl.classList.remove('is-panning');
      if (!p.moved) {
        const x = p.edge ? this.edgeEls.get(p.edge) : null;
        if (x && this.editor) this.select({ type: 'edge', e: x.e });
        else this.clickBlank();
      }
    }
  },

  endGesture() {
    this.pointers.clear();
    this.drag = null; this.pan = null; this.pinch = null;
    this.svgEl.classList.remove('is-dragging', 'is-panning');
  },

  onKey(e) {
    const node = e.target.closest('.g-node');
    if ((e.key === 'Enter' || e.key === ' ') && node) { e.preventDefault(); this.clickNode(node.dataset.id); return; }
    if (e.key === 'Escape') { this.stopLink(); if (this.editor) this.select(null); }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && this.editor && this.sel && this.sel.type === 'edge' && !this.draftEdge) { e.preventDefault(); this.removeEdge(); }
    else if (e.key === '+' || e.key === '=') this.zoomBy(1.25);
    else if (e.key === '-') this.zoomBy(0.8);
    else if (e.key === '0') this.fit();
  },

  // 连线模式下，从起点节点拉一条虚线跟着鼠标
  drawLink(e) {
    const from = this.byId.get(this.linkFrom);
    if (!from || !this.pos.has(from.id)) return;
    const box = this.stageEl.getBoundingClientRect();
    const wx = (e.clientX - box.left - this.tf.x) / this.tf.k, wy = (e.clientY - box.top - this.tf.y) / this.tf.k;
    const p = this.pos.get(from.id), s = this.sizeOf(from);
    const x1 = p.x + (wx >= p.x ? s.w / 2 : -s.w / 2), y1 = p.y;
    const mx = (wx - x1) / 2;
    this.tmp.hidden = false;
    this.tmp.setAttribute('d', `M${gRound(x1)},${gRound(y1)} C${gRound(x1 + mx)},${gRound(y1)} ${gRound(wx - mx)},${gRound(wy)} ${gRound(wx)},${gRound(wy)}`);
  },

  clickNode(id) {
    if (this.linking) {
      if (!this.linkFrom) { this.linkFrom = id; this.hint('连线：再点击终点节点', true); return; }
      if (this.linkFrom !== id) this.finishLink(this.linkFrom, id);
      return;
    }
    if (this.editor) this.select({ type: 'node', id });
    else { const n = this.byId.get(id); if (n && n.href) App.go(n.href); }
  },
  clickBlank() {
    if (this.linking) this.stopLink();
    else if (this.editor && this.sel) this.select(null);
  },
  toggleCollapse(id) {
    if (this.collapsed.has(id)) this.collapsed.delete(id); else this.collapsed.add(id);
    this.draw();
  },

  // ---------- 连线 / 关系 ----------
  toggleLink() {
    if (this.linking) { this.stopLink(); return; }
    this.dropDraftEdge();
    this.linking = true;
    this.linkFrom = null;
    this.svgEl.classList.add('is-linking');
    if (this.editor) this.select(null);
    this.renderBar();
    this.hint('连线：先点击起点节点，再点击终点节点（点空白处取消）', true);
  },
  stopLink() {
    this.linking = false;
    this.linkFrom = null;
    if (this.tmp) this.tmp.hidden = true;
    this.svgEl.classList.remove('is-linking');
    this.renderBar();
    this.hint();
  },
  // 连线：第二次点击后先画出来，再到面板里补名称
  finishLink(from, to) {
    const exist = this.edges.find(e => e.from === from && e.to === to);
    this.stopLink();
    if (exist) { this.select({ type: 'edge', e: exist }); toast('这两个节点之间已经有关系了'); return; }
    const e = { from, to, label: '', relation: '', verified: false };
    this.edges.push(e);
    this.draftEdge = e;
    this.sync();
    this.draw();
    this.select({ type: 'edge', e });
    const input = this.panelEl.querySelector('#geLabel');
    if (input) input.focus();
  },
  // 取消时丢掉刚连上、还没有保存的关系
  dropDraftEdge() {
    if (!this.draftEdge) return;
    this.edges = this.edges.filter(e => e !== this.draftEdge);
    this.draftEdge = null;
    this.sync();
    this.draw();
  },
  async saveEdge(fd) {
    const e = this.sel && this.sel.e;
    if (!e) return;
    const from = String(fd.get('from') || ''), to = String(fd.get('to') || '');
    if (from === to) return toast('起点和终点不能是同一个节点', 'error');
    if (this.edges.some(x => x !== e && x.from === from && x.to === to)) return toast('这两个节点之间已经有关系了', 'error');
    Object.assign(e, { from, to, label: String(fd.get('label') || '').trim(), relation: String(fd.get('relation') || '').trim(), verified: fd.get('verified') === 'on' });
    if (!(await this.persist('关系已保存'))) return;
    this.draftEdge = null;
    this.sync();
    this.draw();
    this.select({ type: 'edge', e });
  },
  async removeEdge() {
    const e = this.sel && this.sel.e;
    if (!e) return;
    const draft = this.draftEdge === e;
    if (!draft && !confirm(`删除「${this.byId.get(e.from).name} → ${this.byId.get(e.to).name}」这条关系？`)) return;
    const i = this.edges.indexOf(e);
    this.edges.splice(i, 1);
    this.draftEdge = null;
    if (!draft && !(await this.persist('关系已删除'))) this.edges.splice(i, 0, e);
    this.sync();
    this.draw();
    this.select(null);
  },

  // ---------- 节点 ----------
  suggestKey() { let i = 1; while (this.byId.has('node-' + i)) i++; return 'node-' + i; },
  async createNode(fd) {
    const name = String(fd.get('name') || '').trim();
    const type = fd.get('type');
    const key = String(fd.get('key') || '').trim();
    if (!name) return toast('请填写节点名称', 'error');
    if (!/^[\w-]+$/.test(key)) return toast('标识只能包含字母、数字、- 和 _', 'error');
    if (this.byId.has(key)) return toast('这个标识已经被占用了', 'error');
    const node = { id: key, name, type };
    try {
      if (type === 'external') {
        const note = String(fd.get('note') || '').trim();
        this.external.push({ id: key, name, note });
        node.note = note;
        if (!(await this.persist())) return;
      } else {
        const scope = fd.get('scope') || 'outer';
        // 新节点按知识图谱的约定带上五段正文
        await API.kgSaveNode(key, { content: `# ${name}\n\n## 职责（用自己的话写）\n\n## 上下游与消息\n\n## 典型故障\n\n## 待搞清的问题\n\n## 我的笔记\n`, meta: { name, type, scope, status: 'draft' } });
        Object.assign(node, { scope, status: 'draft', summary: '', href: '#/kb?node=' + key });
      }
    } catch (e) { return toast('创建失败：' + e.message, 'error'); }
    toast(type === 'external' ? '外部节点已创建' : '节点已创建：knowledge-graph/nodes/' + key + '.md');
    // 知识库侧栏要出现新节点：重绘整页，并保持选中它
    Graph.keepSelect = key;
    App.render(true);
  },
  async saveExternal(fd) {
    const id = this.sel && this.sel.id;
    const x = this.external.find(y => y.id === id), n = this.byId.get(id);
    if (!x || !n) return;
    const name = String(fd.get('name') || '').trim(), note = String(fd.get('note') || '').trim();
    if (!name) return toast('请填写名称', 'error');
    Object.assign(x, { name, note });
    Object.assign(n, { name, note });
    if (!(await this.persist('外部节点已保存'))) return;
    this.sync();
    this.draw();
    this.select({ type: 'node', id });
  },
  async removeExternal(id) {
    const n = this.byId.get(id);
    const used = this.edges.filter(e => e.from === id || e.to === id).length;
    if (!n || !confirm(`删除外部节点「${n.name}」${used ? `和它的 ${used} 条关系` : ''}？`)) return;
    const edges = this.edges, external = this.external;
    this.edges = edges.filter(e => e.from !== id && e.to !== id);
    this.external = external.filter(x => x.id !== id);
    if (!(await this.persist('外部节点已删除'))) { this.edges = edges; this.external = external; return; }
    this.nodes = this.nodes.filter(x => x.id !== id);
    this.sync();
    this.draw();
    this.select(null);
  },

  // ---------- 布局的保存 ----------
  dirty() { return this.rootId !== this.baseRoot || JSON.stringify(this.over) !== JSON.stringify(this.saved); },
  // 没保存的布局调整先记在本机，离开页面再回来不会丢
  saveDraft() {
    if (!this.editor) return;
    if (this.dirty()) localStorage.setItem(GRAPH_DRAFT_KEY, JSON.stringify({ positions: this.over, root: this.rootId }));
    else localStorage.removeItem(GRAPH_DRAFT_KEY);
  },
  // 只保留图里还存在的节点的位置
  existing(map) { const out = {}; Object.keys(map).forEach(id => { if (this.byId.has(id)) out[id] = map[id]; }); return out; },
  layoutOf(map, root) {
    const positions = {};
    ['logic', 'mind', 'free'].forEach(v => { positions[v] = this.existing(map[v] || {}); });
    return { root: this.byId.has(root) ? root : '', positions };
  },
  // 关系 / 外部节点 / 布局统一写回 knowledge-graph/edges.json
  async persist(msg, layout) {
    try {
      await API.kgSaveGraph({ edges: this.edges, external: this.external, layout: layout || this.layoutOf(this.saved, this.baseRoot) });
      if (msg) toast(msg);
      return true;
    } catch (e) { toast('保存失败：' + e.message, 'error'); return false; }
  },
  async saveLayout() {
    if (!this.dirty()) return;
    if (!(await this.persist('布局已保存到 knowledge-graph/edges.json', this.layoutOf(this.over, this.rootId)))) return;
    ['logic', 'mind', 'free'].forEach(v => { this.over[v] = this.existing(this.over[v]); this.saved[v] = { ...this.over[v] }; });
    this.baseRoot = this.rootId;
    localStorage.removeItem(GRAPH_DRAFT_KEY);
    this.renderBar();
    this.renderPanel();
  },
  // 放弃还没保存的调整，回到文件里保存过的布局
  revertLayout() {
    ['logic', 'mind', 'free'].forEach(v => { this.over[v] = { ...this.saved[v] }; });
    this.rootId = this.baseRoot;
    this.collapsed.clear();
    localStorage.removeItem(GRAPH_DRAFT_KEY);
    this.draw(); this.fit(); this.renderBar(); this.renderPanel();
  },
  // 当前视图回到自动排列（点「保存布局」后才会写进文件）
  resetLayout() {
    if (!confirm('把当前视图恢复成自动排列？已保存的手工位置会被清除，点「保存布局」后生效。')) return;
    this.over[this.view] = {};
    this.collapsed.clear();
    this.saveDraft();
    this.draw(); this.fit(); this.renderBar(); this.renderPanel();
  },
  setView(v) {
    if (!this.views.includes(v) || v === this.view) return;
    this.view = v;
    localStorage.setItem(GRAPH_VIEW_KEY, v);
    this.collapsed.clear();
    this.tmp.hidden = true;
    this.draw(); this.fit(); this.renderBar();
  },
  // 换中心节点后，原来记下的思维导图位置就没有意义了
  setRoot(id) {
    if (!this.byId.has(id) || id === this.rootId) return;
    this.rootId = id;
    this.over.mind = {};
    this.collapsed.clear();
    if (this.view !== 'mind') { this.view = 'mind'; localStorage.setItem(GRAPH_VIEW_KEY, 'mind'); }
    this.saveDraft();
    this.draw(); this.fit(); this.renderBar();
    if (this.sel && this.sel.type === 'node') this.applySel(); else this.renderPanel();
  },

  // ---------- 工具栏 / 提示 / 面板 ----------
  renderBar() {
    const v = this.view;
    this.barEl.innerHTML = `<div class="g-seg" role="group" aria-label="布局方式">${this.views.map(k => `<button type="button" class="${k === v ? 'active' : ''}" data-view="${k}">${GRAPH_VIEWS[k]}</button>`).join('')}</div>
      ${this.editor && this.views.includes('mind') ? `<label class="g-rootbox">中心<select data-root aria-label="思维导图的中心节点">${this.nodes.map(n => `<option value="${esc(n.id)}"${n.id === this.rootId ? ' selected' : ''}>${esc(n.name)}</option>`).join('')}</select></label>` : ''}
      <div class="g-tools">
        ${this.editor ? `<button type="button" class="g-btn${this.linking ? ' on' : ''}" data-act="link">${Icon('link', 14)}关系</button>
          <button type="button" class="g-btn" data-act="new-node">${Icon('plus', 14)}节点</button>` : ''}
        ${this.dirty() ? `<button type="button" class="g-btn g-dirty" data-act="save-layout">${Icon('check', 14)}保存布局</button>` : ''}
        <button type="button" class="g-btn" data-act="zoom-out" aria-label="缩小">−</button>
        <span class="g-zoom" aria-live="off"></span>
        <button type="button" class="g-btn" data-act="zoom-in" aria-label="放大">${Icon('plus', 14)}</button>
        <button type="button" class="g-btn" data-act="fit">适应</button>
      </div>
      ${this.o.legend ? `<div class="g-legend">${GRAPH_LEGEND.map(([k, label]) => `<span><i class="g-dot t-${k}"></i>${label}</span>`).join('')}<span><i class="g-dot is-dash"></i>虚线 = 待核实</span></div>` : ''}`;
    this.applyTf();
    this.hint();
  },
  hint(text, on) {
    this.hintEl.textContent = text || this.o.hint || (this.editor ? '滚轮缩放 · 拖动空白处平移 · 点节点查看和编辑' : '拖动平移 · Ctrl + 滚轮缩放 · 点节点打开文档');
    this.hintEl.classList.toggle('on', !!on);
  },

  onClick(e) {
    const v = e.target.closest('[data-view]');
    if (v) { this.setView(v.dataset.view); return; }
    const b = e.target.closest('[data-act]');
    if (b) {
      const act = b.dataset.act, id = b.dataset.id;
      if (act === 'zoom-in') this.zoomBy(1.25);
      else if (act === 'zoom-out') this.zoomBy(0.8);
      else if (act === 'fit') this.fit();
      else if (act === 'link') this.toggleLink();
      else if (act === 'link-from') { this.linking = true; this.linkFrom = id; this.renderBar(); this.hint('连线：点击终点节点（点空白处取消）', true); }
      else if (act === 'new-node') { this.stopLink(); this.dropDraftEdge(); this.select({ type: 'form', form: 'node' }); const i = this.panelEl.querySelector('#gnName'); if (i) i.focus(); }
      else if (act === 'save-layout') this.saveLayout();
      else if (act === 'revert-layout') this.revertLayout();
      else if (act === 'reset-layout') this.resetLayout();
      else if (act === 'close') { this.dropDraftEdge(); this.select(null); }
      else if (act === 'select') this.select({ type: 'node', id });
      else if (act === 'make-root') this.setRoot(id);
      else if (act === 'del-edge') this.removeEdge();
      else if (act === 'del-node') this.removeExternal(this.sel && this.sel.id);
      return;
    }
    const edit = e.target.closest('[data-edit]');
    if (edit) { const edge = this.edges[+edit.dataset.edit]; if (edge) this.select({ type: 'edge', e: edge }); return; }
    const del = e.target.closest('[data-del]');
    if (del) { const edge = this.edges[+del.dataset.del]; if (edge) { this.select({ type: 'edge', e: edge }); this.removeEdge(); } }
  },

  async onSubmit(e) {
    const form = e.target.closest('form[data-form]');
    if (!form) return;
    e.preventDefault();
    const fd = new FormData(form);
    if (form.dataset.form === 'edge') await this.saveEdge(fd);
    else if (form.dataset.form === 'node') await this.createNode(fd);
    else if (form.dataset.form === 'external') await this.saveExternal(fd);
  },

  renderPanel() {
    if (!this.editor) return;
    const sel = this.sel;
    this.panelEl.innerHTML = !sel ? this.panelHome()
      : sel.type === 'node' ? this.panelNode(this.byId.get(sel.id)) || this.panelHome()
      : sel.type === 'edge' && this.edges.includes(sel.e) ? this.panelEdge(sel.e)
      : this.panelNewNode();
  },

  panelHome() {
    const lone = this.nodes.filter(n => !this.nbrs().get(n.id).length).length;
    return `<div class="gp-head"><b>图谱概览</b></div>
      <div class="gp-stats">
        <div><b>${this.nodes.length}</b><span>节点</span></div>
        <div><b>${this.edges.length}</b><span>关系</span></div>
        <div><b>${this.edges.filter(e => e.verified).length}</b><span>已核实</span></div>
        <div><b>${lone}</b><span>未连线</span></div>
      </div>
      <div class="gp-sec">编辑</div>
      <div class="gp-actions">
        <button type="button" class="btn btn-secondary btn-sm" data-act="new-node">${Icon('plus', 14)} 新建节点</button>
        <button type="button" class="btn btn-secondary btn-sm" data-act="link">${Icon('link', 14)} 新建关系</button>
      </div>
      <p class="gp-tip">「新建关系」后依次点击两个节点即可连线。点击任意节点，可以查看和修改它的关系；拖动节点可以调整位置。</p>
      <div class="gp-sec">布局</div>
      <div class="gp-actions">
        <button type="button" class="btn btn-primary btn-sm" data-act="save-layout"${this.dirty() ? '' : ' disabled'}>保存布局</button>
        <button type="button" class="btn btn-secondary btn-sm" data-act="revert-layout"${this.dirty() ? '' : ' disabled'}>放弃调整</button>
        <button type="button" class="btn btn-ghost btn-sm" data-act="reset-layout">重置为自动排列</button>
      </div>
      <p class="gp-tip">${this.dirty() ? '布局有未保存的调整。保存后会写进 knowledge-graph/edges.json，换一台电脑也能看到。' : '节点位置由数据自动排好；新节点会自动加入，手工拖过的位置保持不变。'}</p>
      <div class="gp-sec">图例</div>
      <div class="gp-legend">${GRAPH_LEGEND.map(([k, label]) => `<span><i class="g-dot t-${k}"></i>${label}</span>`).join('')}<span><i class="g-dot is-dash"></i>虚线 = 待用厂内链路核实</span></div>
      <p class="gp-tip">滚轮缩放，拖动空白处平移，Esc 取消选择。</p>`;
  },

  panelNode(n) {
    if (!n) return '';
    if (n.type === 'external') return this.panelExternal(n);
    const rels = this.edges.filter(e => e.from === n.id || e.to === n.id);
    const kind = graphKind(n);
    const tag = { core: 'tag-brand', protocol: 'tag-cyan', adjacent: 'tag-violet', outer: 'tag-warn' }[kind] || '';
    return `${this.panelHead(n.name)}
      <div class="gp-meta"><span class="tag ${tag}">${gKindLabel[kind] || ''}</span><span class="tag ${(STATUS[n.status] || {}).cls || ''} dot">${(STATUS[n.status] || {}).label || esc(n.status)}</span><span class="tag">${n.type === 'protocol' ? '协议' : '系统'}</span></div>
      ${n.summary ? `<p class="gp-tip">${esc(n.summary)}</p>` : ''}
      <div class="gp-actions">
        ${n.href ? `<a class="btn btn-primary btn-sm" href="${n.href}">${Icon('file-text', 14)} 打开文档</a>` : ''}
        ${this.views.includes('mind') && n.id !== this.rootId ? `<button type="button" class="btn btn-secondary btn-sm" data-act="make-root" data-id="${esc(n.id)}">${Icon('target', 14)} 设为中心节点</button>` : ''}
      </div>
      <div class="gp-sec">关系 · ${rels.length}</div>
      ${rels.length ? `<div class="gp-rels">${rels.map(e => this.relRow(e, n.id)).join('')}</div>` : '<p class="gp-tip">还没有关系。点下面的按钮，把它和其他节点连起来。</p>'}
      <div class="gp-actions"><button type="button" class="btn btn-secondary btn-sm" data-act="link-from" data-id="${esc(n.id)}">${Icon('link', 14)} 从这里连一条线</button></div>`;
  },

  // 面板里的一行关系：方向 + 对方 + 名称 + 是否核实
  relRow(e, id) {
    const out = e.from === id;
    const other = this.byId.get(out ? e.to : e.from);
    return `<div class="gp-rel">
      <span class="gp-dir${out ? ' out' : ''}" title="${out ? '流向对方' : '从对方而来'}">${out ? '→' : '←'}</span>
      <button type="button" class="gp-other" data-act="select" data-id="${esc(other.id)}">${esc(other.name)}</button>
      <span class="gp-lbl">${esc(e.label || e.relation || '未命名')}</span>
      <span class="tag${e.verified ? ' tag-ok' : ''}">${e.verified ? '已核实' : '待核实'}</span>
      <button type="button" class="gp-mini" data-edit="${this.edges.indexOf(e)}" aria-label="编辑这条关系">${Icon('pen', 13)}</button>
      <button type="button" class="gp-mini danger" data-del="${this.edges.indexOf(e)}" aria-label="删除这条关系">${Icon('trash', 13)}</button>
    </div>`;
  },

  panelEdge(e) {
    const opt = sel => this.nodes.map(n => `<option value="${esc(n.id)}"${n.id === sel ? ' selected' : ''}>${esc(n.name)}</option>`).join('');
    return `${this.panelHead(this.draftEdge === e ? '新建关系' : '编辑关系')}
      <form data-form="edge">
        <label for="geFrom">起点（数据 / 指令从哪里来）</label><select id="geFrom" name="from">${opt(e.from)}</select>
        <label for="geTo">终点（流向哪里）</label><select id="geTo" name="to">${opt(e.to)}</select>
        <label for="geLabel">名称（显示在图上）</label><input id="geLabel" name="label" maxlength="24" value="${esc(e.label)}" placeholder="例：配方链路">
        <label for="geRelation">说明（消息 / 协议）</label><input id="geRelation" name="relation" maxlength="80" value="${esc(e.relation)}" placeholder="例：配方下载 / 校验请求">
        <label class="gp-check"><input type="checkbox" name="verified"${e.verified ? ' checked' : ''}> 已用厂内真实链路核实</label>
        <div class="gp-actions">
          <button type="submit" class="btn btn-primary btn-sm">保存关系</button>
          <button type="button" class="btn btn-secondary btn-sm" data-act="close">取消</button>
          ${this.draftEdge === e ? '' : `<button type="button" class="btn btn-danger btn-sm" data-act="del-edge">${Icon('trash', 14)} 删除</button>`}
        </div>
      </form>
      <p class="gp-tip">保存后写入 <code>knowledge-graph/edges.json</code>。</p>`;
  },

  panelExternal(n) {
    const x = this.external.find(y => y.id === n.id) || { name: n.name, note: n.note || '' };
    const rels = this.edges.filter(e => e.from === n.id || e.to === n.id);
    return `${this.panelHead(n.name)}
      <div class="gp-meta"><span class="tag">外部节点</span></div>
      <p class="gp-tip">外部节点不写文档，只出现在图上，用来表示机台、厂商系统这类你不维护、但必须画出来的东西。</p>
      <form data-form="external">
        <label for="gxName">名称</label><input id="gxName" name="name" maxlength="30" required value="${esc(x.name)}">
        <label for="gxNote">备注</label><input id="gxNote" name="note" maxlength="40" value="${esc(x.note)}" placeholder="例：Etch 等工艺设备">
        <div class="gp-actions">
          <button type="submit" class="btn btn-primary btn-sm">保存</button>
          <button type="button" class="btn btn-danger btn-sm" data-act="del-node">${Icon('trash', 14)} 删除节点</button>
        </div>
      </form>
      ${rels.length ? `<div class="gp-sec">关系 · ${rels.length}</div><div class="gp-rels">${rels.map(e => this.relRow(e, n.id)).join('')}</div>` : ''}`;
  },

  panelNewNode() {
    return `${this.panelHead('新建节点')}
      <form data-form="node">
        <label for="gnName">名称</label><input id="gnName" name="name" maxlength="30" required placeholder="例：FDC 故障侦测与分类">
        <label for="gnType">类型</label>
        <select id="gnType" name="type">
          <option value="system">系统（建一个节点文档）</option>
          <option value="protocol">协议（建一个节点文档）</option>
          <option value="external">外部节点（不写文档，只出现在图上）</option>
        </select>
        <div data-scope>
          <label for="gnScope">范围</label>
          <select id="gnScope" name="scope">
            <option value="core">核心系统 · 我负责的</option>
            <option value="adjacent">上下游系统</option>
            <option value="outer">外围系统</option>
          </select>
        </div>
        <label for="gnKey">标识（文件名，创建后不建议修改）</label><input id="gnKey" name="key" maxlength="40" required value="${this.suggestKey()}">
        <div class="gp-actions">
          <button type="submit" class="btn btn-primary btn-sm">创建节点</button>
          <button type="button" class="btn btn-secondary btn-sm" data-act="close">取消</button>
        </div>
      </form>
      <p class="gp-tip">节点文档会按知识图谱的约定带上「职责 / 上下游与消息 / 典型故障 / 待搞清的问题 / 我的笔记」五段。</p>`;
  },

  panelHead(title) {
    return `<div class="gp-head"><button type="button" class="gp-x" data-act="close" aria-label="关闭">${Icon('x', 15)}</button><b>${esc(title)}</b></div>`;
  }
};
