// ========== 知识库（文档站形态）+ 课程（归档讲义阅读器） ==========

const SEVERITY = {
  high: { label: '严重', cls: 'tag-danger' },
  medium: { label: '中等', cls: 'tag-warn' },
  low: { label: '轻微', cls: 'tag-ok' }
};

const KB = {
  // 知识节点的分组（节点定义见 knowledge-graph/nodes/*.md 的 frontmatter）
  GROUPS: [
    { key: 'core', label: '核心系统', match: n => n.scope === 'core' && n.type !== 'protocol' },
    { key: 'protocol', label: '协议基础', match: n => n.type === 'protocol' },
    { key: 'adjacent', label: '上下游系统', match: n => n.scope === 'adjacent' && n.type !== 'protocol' },
    { key: 'outer', label: '外围系统', match: n => n.scope === 'outer' && n.type !== 'protocol' }
  ],
  CLOSED_KEY: 'eap-kb-closed',

  closed() {
    try { return JSON.parse(localStorage.getItem(this.CLOSED_KEY) || '[]'); } catch (e) { return []; }
  },
  toggleGroup(key) {
    const c = this.closed();
    const nowClosed = !c.includes(key);
    localStorage.setItem(this.CLOSED_KEY, JSON.stringify(nowClosed ? [...c, key] : c.filter(x => x !== key)));
    const head = document.querySelector(`[data-toc-group="${key}"]`);
    if (!head) return;
    head.classList.toggle('closed', nowClosed);
    head.setAttribute('aria-expanded', String(!nowClosed));
    if (head.nextElementSibling) head.nextElementSibling.hidden = nowClosed;
  },

  missing(msg, back, label) {
    return `<div class="container page"><div class="empty"><span class="icon-tile">${Icon('file-question', 22)}</span><b>${esc(msg)}</b><p>内容可能已经被移动或删除。</p><a class="btn btn-secondary btn-sm" href="${back}" style="margin-top:8px">${label}</a></div></div>`;
  },

  // ---------- 侧栏 / 版式 ----------
  sidebar(nodes, cases, active) {
    const closed = this.closed();
    const head = (key, text) => {
      const isClosed = closed.includes(key);
      return `<div class="grp${isClosed ? ' closed' : ''}" data-toc-group="${key}" role="button" tabindex="0" aria-expanded="${!isClosed}"><span>${text}</span>${Icon('chevron-down', 14)}</div>
        <div class="grp-body"${isClosed ? ' hidden' : ''}>`;
    };
    return `<nav class="doc-side" aria-label="知识库目录">
      <a href="#/kb" class="${active === 'overview' ? 'active' : ''}">${Icon('layout-grid', 15)}<span>知识库总览</span></a>
      <a href="#/kb?view=graph" class="${active === 'graph' ? 'active' : ''}">${Icon('git-branch', 15)}<span>知识图谱</span><span class="st">可编辑</span></a>
      ${this.GROUPS.map(g => {
        const items = nodes.filter(g.match);
        if (!items.length) return '';
        return head(g.key, `${g.label} · ${items.length}`) +
          items.map(n => `<a href="#/kb?node=${n.key}" class="${active === n.key ? 'active' : ''}"><span>${esc(n.name)}</span><span class="st">${(STATUS[n.status] || {}).label || ''}</span></a>`).join('') +
          '</div>';
      }).join('')}
      ${head('cases', `排障案例 · ${cases.length}`)}
        <a href="#/kb?view=cases" class="${active === 'cases' ? 'active' : ''}"><span>全部案例</span><span class="st">${cases.length}</span></a>
        ${cases.map(c => `<a href="#/kb?case=${encodeURIComponent(c.file)}" class="${active === c.file ? 'active' : ''}"><span>${esc(c.title)}</span></a>`).join('')}
      </div>
    </nav>`;
  },

  tocOf(toc) {
    if (!toc || !toc.length) return '';
    return `<aside class="doc-toc" aria-label="本页目录"><div class="tt">本页目录</div>
      ${toc.map(t => `<a href="#${t.id}" data-scroll="${t.id}" class="${t.lvl >= 3 ? 'l3' : ''}">${esc(t.text)}</a>`).join('')}</aside>`;
  },

  layout(nodes, cases, active, main, toc) {
    return `<div class="container"><div class="doc${toc && toc.length ? ' has-toc' : ''}">
      ${this.sidebar(nodes, cases, active)}
      <article class="doc-body">${main}</article>
      ${this.tocOf(toc)}
    </div></div>`;
  },

  // ---------- 路由分发 ----------
  async index() {
    const key = qs().get('node');
    const { nodes, cases } = await this.data();
    if (key) return this.nodeView(nodes, cases, key, qs().get('edit') === '1');
    if (qs().get('newcase') !== null) return this.caseForm(nodes, cases, null);
    if (qs().get('case')) return this.caseView(nodes, cases, qs().get('case'), qs().get('edit') === '1');
    if (qs().get('view') === 'cases') return this.caseList(nodes, cases);
    if (qs().get('view') === 'graph') return this.graphEditor(nodes, cases);
    return this.overview(nodes, cases, qs().get('group'));
  },

  async data() {
    const [nodes, cases] = await Promise.all([API.kgNodes(), API.kgCases()]);
    return { nodes, cases };
  },

  flat(nodes) {
    const out = [];
    this.GROUPS.forEach(g => out.push(...nodes.filter(g.match)));
    return out;
  },

  // 正文里指向仓库内其他文件的链接 → 站内路由
  nodeLink(nodes) {
    return url => {
      const name = url.split('/').pop();
      if (/^[\w-]+\.md$/.test(name) && nodes.some(n => n.key === name.replace(/\.md$/, ''))) return '#/kb?node=' + name.replace(/\.md$/, '');
      if (/^cases\/[\w\-.]+\.md$/.test(url)) return '#/kb?case=' + encodeURIComponent(name);
      return null;
    };
  },
  courseLink(url) {
    const name = url.split('/').pop();
    if (/\.md$/i.test(name)) return '#/course?doc=' + encodeURIComponent(name);
    if (/\.html?$/i.test(name)) {
      if (name === 'ai-tools-tutorial.html') return '/courses/ai-tools-tutorial';
      return '/archive/' + name;
    }
    return null;
  },

  // ---------- 总览 ----------
  async overview(nodes, cases, group) {
    document.title = '知识库 · EAP 业务大脑';
    const graph = await API.kgGraph();
    const allQs = [];
    nodes.forEach(n => (n.questions || []).forEach(q => allQs.push({ n, q })));
    const groups = group ? this.GROUPS.filter(g => g.key === group) : this.GROUPS;

    const main = `
      <nav class="breadcrumb" aria-label="面包屑"><a href="#/home">首页</a><span class="sep">/</span><span>知识库</span></nav>
      <div class="doc-head">
        <span class="icon-tile lg cyan">${Icon('network', 26)}</span>
        <div style="min-width:0">
          <div class="doc-meta"><span class="tag">${nodes.length} 个节点</span><span class="tag">${allQs.length} 个待搞清的问题</span></div>
          <h1>业务知识图谱</h1>
          <p class="doc-subtitle">每个节点回答三个问题：它为什么存在、消息是什么含义、坏了怎么查。从你负责的系统向外辐射，写完就是你的排障手册。</p>
        </div>
        <div class="doc-actions"><a class="btn btn-secondary btn-sm" href="#/kb?view=cases">${Icon('alert-triangle', 14)} 排障案例${cases.length ? ' · ' + cases.length : ''}</a></div>
      </div>
      ${groups.map(g => {
        const items = nodes.filter(g.match);
        if (!items.length) return '';
        return `<section class="kb-group" id="g-${g.key}">
          <h2 class="kb-title">${esc(g.label)}<span>${items.length}</span></h2>
          <div class="kb-grid">${items.map(n => `
            <a class="kb-card" href="#/kb?node=${n.key}">
              <div class="kh">
                <span class="icon-tile${n.type === 'protocol' ? ' cyan' : ''}">${Icon(n.type === 'protocol' ? 'radio-tower' : 'server', 19)}</span>
                <div class="kt"><h3>${esc(n.name)}</h3>
                  <div class="doc-meta" style="margin:0">
                    <span class="tag ${(STATUS[n.status] || {}).cls || ''} dot">${(STATUS[n.status] || {}).label || esc(n.status)}</span>
                    <span class="tag">${n.type === 'protocol' ? '协议' : '系统'}</span>
                  </div>
                </div>
              </div>
              <p>${esc(n.summary || '还没有写职责，先把第一段补上。')}</p>
              <div class="kq${n.questions && n.questions.length ? '' : ' ok'}">${Icon(n.questions && n.questions.length ? 'help-circle' : 'check', 13)}${n.questions && n.questions.length ? `${n.questions.length} 个待搞清的问题` : '没有待搞清的问题'}</div>
            </a>`).join('')}</div>
        </section>`;
      }).join('') || '<div class="empty"><b>这个分组下还没有节点</b><p>在 knowledge-graph/nodes/ 里新建一个 md 文件就会出现在这里。</p></div>'}

      <section class="kb-group" id="open-q">
        <h2 class="kb-title">待搞清的问题<span>${allQs.length}</span></h2>
        <div class="qlist">${allQs.map(x => `
          <a class="qitem" href="#/kb?node=${x.n.key}"><span class="qn">${esc(x.n.name.replace(/（.*$/, ''))}</span><span class="qt">${esc(x.q)}</span>${Icon('chevron-right', 15)}</a>`).join('')
          || '<div class="empty"><b>所有节点都没有待搞清的问题了</b></div>'}</div>
      </section>

      ${group ? '' : `<section class="kb-group" id="g-graph">
        <h2 class="kb-title">知识图谱<span>可交互</span>
          <a class="more" href="#/kb?view=graph" style="margin-left:auto">${Icon('pen', 14)} 编辑图谱</a></h2>
        ${graphEmbed('kb-graph', graph, nodes)}
      </section>`}`;

    const toc = [
      ...groups.map(g => ({ id: 'g-' + g.key, text: g.label, lvl: 2 })),
      { id: 'open-q', text: '待搞清的问题', lvl: 2 },
      ...(group ? [] : [{ id: 'g-graph', text: '知识图谱', lvl: 2 }])
    ];
    return this.layout(nodes, cases, 'overview', main, toc).replace('<article class="doc-body">', '<article class="doc-body wide">');
  },

  // ---------- 图谱编辑器：自动布局 + 拖动 + 增删改关系，保存后写回 edges.json ----------
  async graphEditor(nodes, cases) {
    document.title = '知识图谱 · 知识库';
    const graph = await API.kgGraph();
    Graph.stage('kg-editor', { ...Graph.fromKg(nodes, graph), editor: true, select: Graph.keepSelect });
    Graph.keepSelect = null;
    const main = `
      <nav class="breadcrumb" aria-label="面包屑"><a href="#/home">首页</a><span class="sep">/</span><a href="#/kb">知识库</a><span class="sep">/</span><span>知识图谱</span></nav>
      <div class="doc-head">
        <span class="icon-tile lg cyan">${Icon('git-branch', 26)}</span>
        <div style="min-width:0">
          <div class="doc-meta"><span class="tag">${nodes.length + (graph.external || []).length} 个节点</span><span class="tag">${(graph.edges || []).length} 条关系</span></div>
          <h1>知识图谱</h1>
          <p class="doc-subtitle">由 <code>knowledge-graph/</code> 自动整理成逻辑图和思维导图。可以拖动节点、切换中心、直接连线；关系和布局保存后写回 <code>edges.json</code>。</p>
        </div>
        <div class="doc-actions"><a class="btn btn-secondary btn-sm" href="#/kb?view=cases">${Icon('alert-triangle', 14)} 排障案例${cases.length ? ' · ' + cases.length : ''}</a></div>
      </div>
      <div class="graph-editor"><div data-graph="kg-editor"></div></div>`;
    return this.layout(nodes, cases, 'graph', main, []).replace('<article class="doc-body">', '<article class="doc-body wide">');
  },

  // ---------- 节点文档 ----------
  async nodeView(nodes, cases, key, editing) {
    let n;
    try { n = await API.kgNode(key); } catch (e) { return this.missing('没有找到这个知识节点', '#/kb', '返回知识库'); }
    if (editing) return this.nodeForm(nodes, cases, n);
    document.title = (n.name || key) + ' · 知识库';

    this._key = key;
    this._raw = n.content || '';
    this._status = n.status;
    const { html, toc, title } = MD.render(n.content, { todos: true, link: this.nodeLink(nodes) });
    const graph = await API.kgGraph().catch(() => ({}));
    // 机台这类没有文档的外部节点也列出来，和图谱里保持一致
    const byKey = Object.fromEntries(nodes.map(x => [x.key, x]));
    (graph.external || []).forEach(x => { byKey[x.id] = { key: x.id, name: x.name || x.id, external: true }; });
    const inc = [], out = [];
    (graph.edges || []).forEach(e => {
      if (e.from === key && byKey[e.to]) out.push({ n: byKey[e.to], label: e.label || e.relation || '' });
      if (e.to === key && byKey[e.from]) inc.push({ n: byKey[e.from], label: e.label || e.relation || '' });
    });
    const myCases = cases.filter(c => c.system === key);
    const flat = this.flat(nodes);
    const idx = flat.findIndex(x => x.key === key);
    const prev = flat[idx - 1], next = flat[idx + 1];
    const g = this.GROUPS.find(x => x.match(n)) || { label: '知识节点' };
    const st = STATUS[n.status] || { label: n.status, cls: '' };
    const rel = (list, label) => list.length ? `<div class="dir">${label}</div><div class="related">${list.map(r => r.n.external
      ? `<a class="is-external">${Icon('box', 15)}<span>${esc(r.n.name)}</span><small>${esc(r.label)}</small></a>`
      : `<a href="#/kb?node=${r.n.key}">${Icon('arrow-right', 15)}<span>${esc(r.n.name)}</span><small>${esc(r.label)}</small></a>`).join('')}</div>` : '';

    const main = `
      <nav class="breadcrumb" aria-label="面包屑"><a href="#/home">首页</a><span class="sep">/</span><a href="#/kb">知识库</a><span class="sep">/</span><span>${esc(g.label)}</span></nav>
      <div class="doc-head">
        <span class="icon-tile lg${n.type === 'protocol' ? ' cyan' : ''}">${Icon(n.type === 'protocol' ? 'radio-tower' : 'server', 26)}</span>
        <div style="min-width:0">
          <div class="doc-meta"><span class="tag tag-brand">${esc(g.label)}</span><span class="tag ${st.cls} dot">${esc(st.label)}</span><span class="tag">${esc(n.type || 'system')}</span></div>
          <h1>${esc(n.name || key)}</h1>
          ${title && title !== n.name ? `<p class="doc-subtitle">${esc(title)}</p>` : ''}
        </div>
        <div class="doc-actions">
          <a class="btn btn-secondary btn-sm" href="#/kb?node=${esc(key)}&edit=1">${Icon('pen', 14)} 编辑节点</a>
          <a class="btn btn-secondary btn-sm" href="#/kb?newcase=1&system=${esc(key)}">${Icon('plus', 14)} 记一个案例</a>
        </div>
      </div>
      <div class="md">
        <div id="kbBody">${html}</div>

        ${(inc.length || out.length) ? `<h2 id="rel">相关系统</h2>${rel(inc, '上游 · 数据从这里来')}${rel(out, '下游 · 数据流向这里')}` : ''}

        <h2 id="cases">关联案例（${myCases.length}）</h2>
        ${myCases.length ? `<div class="cases">${myCases.map(c => `
          <a class="case-card" href="#/kb?case=${encodeURIComponent(c.file)}">
            <h4>${esc(c.title)}</h4>
            <div class="cm"><span>${esc(c.date || '')}</span><span class="tag ${(SEVERITY[c.severity] || {}).cls || ''}">${esc((SEVERITY[c.severity] || {}).label || c.severity)}</span></div>
          </a>`).join('')}</div>`
          : `<div class="empty"><span class="icon-tile">${Icon('alert-triangle', 22)}</span><b>这个系统还没有案例</b><p>处理完一个真实工单，脱敏后记进来：现象 → 时间线 → 排查 → 根因 → 对策。</p><a class="btn btn-secondary btn-sm" href="#/kb?newcase=1&system=${esc(key)}" style="margin-top:8px">${Icon('plus', 14)} 记一个案例</a></div>`}
      </div>

      <div class="doc-pager">
        ${prev ? `<a href="#/kb?node=${prev.key}"><small>${Icon('arrow-left', 13)}上一个</small><b>${esc(prev.name)}</b></a>` : '<span></span>'}
        ${next ? `<a class="next" href="#/kb?node=${next.key}"><small>下一个${Icon('arrow-right', 13)}</small><b>${esc(next.name)}</b></a>` : '<span></span>'}
      </div>`;

    const tocAll = [...toc.filter(t => t.lvl === 2), ...(inc.length || out.length ? [{ id: 'rel', text: '相关系统', lvl: 2 }] : []), { id: 'cases', text: '关联案例', lvl: 2 }];
    return this.layout(nodes, cases, key, main, tocAll);
  },

  nodeForm(nodes, cases, n) {
    const main = `
      <nav class="breadcrumb" aria-label="面包屑"><a href="#/home">首页</a><span class="sep">/</span><a href="#/kb">知识库</a><span class="sep">/</span><span>${esc(n.name || n.key)}</span></nav>
      <h1>编辑：${esc(n.name || n.key)}</h1>
      <p class="doc-subtitle">保存后直接写入 <code>knowledge-graph/nodes/${esc(n.file)}</code>，知识图谱会随之更新。</p>
      <div class="card block">
        <label for="kgStatus">节点状态</label>
        <select id="kgStatus" style="max-width:240px">${Object.keys(STATUS).map(s => `<option value="${s}"${n.status === s ? ' selected' : ''}>${STATUS[s].label}</option>`).join('')}</select>
        <label for="kgContent">正文（Markdown；待搞清的问题用 <code>- [ ]</code> 逐条列出）</label>
        <textarea id="kgContent" class="mono" rows="22" spellcheck="false">${esc(n.content)}</textarea>
        <div class="doc-actions" style="margin:16px 0 0">
          <button class="btn btn-primary" data-kg-save="${esc(n.key)}">保存节点</button>
          <a class="btn btn-secondary" href="#/kb?node=${esc(n.key)}">取消</a>
        </div>
      </div>`;
    return this.layout(nodes, cases, n.key, main, []);
  },

  async saveNode(key) {
    const content = document.getElementById('kgContent').value;
    const status = document.getElementById('kgStatus').value;
    try {
      await API.kgSaveNode(key, { content, meta: { status } });
      toast('已写入 knowledge-graph/nodes/' + key + '.md');
      // 地址没变（例如从编辑页回到同一节点）时手动重绘
      if (location.hash === '#/kb?node=' + key) App.render();
      else location.hash = '#/kb?node=' + key;
    } catch (e) { toast('保存失败：' + e.message, 'error'); }
  },

  // 勾选「待搞清的问题」→ 回写 md
  async toggleTodo(line, checked) {
    const key = this._key;
    if (!key) return;
    const lines = String(this._raw || '').split(/\r?\n/);
    if (!lines[line]) return;
    lines[line] = lines[line].replace(/^(\s*- \[)[ xX](\])/, `$1${checked ? 'x' : ' '}$2`);
    const content = lines.join('\n');
    const box = document.querySelector(`[data-todo-line="${line}"]`);
    box.disabled = true;
    try {
      await API.kgSaveNode(key, { content, meta: { status: this._status } });
      this._raw = content;
      const li = box.closest('li');
      if (li) li.classList.toggle('done', checked);
      toast(checked ? '已标记为搞清' : '已恢复为待搞清');
    } catch (e) {
      toast('更新失败：' + e.message, 'error');
      box.checked = !checked;
    }
    box.disabled = false;
  },

  // ---------- 案例 ----------
  caseMeta(c, nodes) {
    const sys = nodes.find(n => n.key === c.system);
    return `${sys ? `<a class="tag tag-brand" href="#/kb?node=${sys.key}">${Icon('server', 12)}${esc(sys.name.replace(/（.*$/, ''))}</a>` : ''}
      <span class="tag ${(SEVERITY[c.severity] || {}).cls || ''}">${esc((SEVERITY[c.severity] || {}).label || c.severity || '未评级')}</span>
      <span class="tag">${esc(c.date || '')}</span>`;
  },

  caseList(nodes, cases) {
    document.title = '排障案例 · 知识库';
    const main = `
      <nav class="breadcrumb" aria-label="面包屑"><a href="#/home">首页</a><span class="sep">/</span><a href="#/kb">知识库</a><span class="sep">/</span><span>排障案例</span></nav>
      <div class="doc-head">
        <span class="icon-tile lg danger">${Icon('alert-triangle', 26)}</span>
        <div style="min-width:0"><h1>排障案例</h1>
          <p class="doc-subtitle">真实工单脱敏后的复盘：现象、时间线、排查过程、根因、对策。机台号一律用 EQP-XXX，工艺参数一律删除。</p></div>
        <div class="doc-actions"><a class="btn btn-primary btn-sm" href="#/kb?newcase=1">${Icon('plus', 14)} 记一个案例</a></div>
      </div>
      ${cases.length ? `<div class="cases one">${cases.map(c => `
        <a class="case-card row" href="#/kb?case=${encodeURIComponent(c.file)}">
          <div><h4>${esc(c.title)}</h4><div class="cm">${this.caseMeta(c, nodes)}</div></div>${Icon('chevron-right', 16)}
        </a>`).join('')}</div>`
        : `<div class="empty"><span class="icon-tile danger">${Icon('alert-triangle', 22)}</span><b>还没有案例</b><p>处理完一个真实工单，把现象、时间线、排查过程、根因、对策写下来，这是排障工作台的燃料。</p><a class="btn btn-primary btn-sm" href="#/kb?newcase=1" style="margin-top:8px">${Icon('plus', 14)} 记第一个案例</a></div>`}`;
    return this.layout(nodes, cases, 'cases', main, []);
  },

  async caseView(nodes, cases, file, editing) {
    let c;
    try { c = await API.kgCase(file); } catch (e) { return this.missing('没有找到这个案例', '#/kb?view=cases', '返回案例列表'); }
    if (editing) return this.caseForm(nodes, cases, c);
    document.title = (c.title || file) + ' · 排障案例';
    const { html, toc } = MD.render(c.content, { link: this.nodeLink(nodes) });
    const main = `
      <nav class="breadcrumb" aria-label="面包屑"><a href="#/home">首页</a><span class="sep">/</span><a href="#/kb">知识库</a><span class="sep">/</span><a href="#/kb?view=cases">排障案例</a></nav>
      <div class="doc-head">
        <span class="icon-tile lg danger">${Icon('alert-triangle', 26)}</span>
        <div style="min-width:0"><div class="doc-meta">${this.caseMeta(c, nodes)}</div><h1>${esc(c.title || file)}</h1></div>
        <div class="doc-actions">
          <a class="btn btn-secondary btn-sm" href="#/kb?case=${encodeURIComponent(file)}&edit=1">${Icon('pen', 14)} 编辑案例</a>
        </div>
      </div>
      <div class="md">${html || '<p>这个案例还没有正文。</p>'}</div>
      <div class="doc-pager">
        <a href="#/kb?view=cases"><small>${Icon('arrow-left', 13)}返回</small><b>全部案例</b></a><span></span>
      </div>`;
    return this.layout(nodes, cases, file, main, toc);
  },

  caseForm(nodes, cases, c) {
    const isNew = !c;
    const today = new Date().toISOString().slice(0, 10);
    const preSystem = qs().get('system') || '';
    document.title = (isNew ? '记一个案例' : '编辑案例') + ' · 知识库';
    const main = `
      <nav class="breadcrumb" aria-label="面包屑"><a href="#/home">首页</a><span class="sep">/</span><a href="#/kb">知识库</a><span class="sep">/</span><a href="#/kb?view=cases">排障案例</a></nav>
      <h1>${isNew ? '记一个故障案例' : '编辑案例'}</h1>
      <p class="doc-subtitle">只放脱敏数据：机台号用 EQP-XXX，工艺参数一律删除。</p>
      <div class="card block">
        <div class="form-grid">
          <div><label for="caseTitle">标题</label><input id="caseTitle" maxlength="80" value="${esc(c ? c.title : '')}" placeholder="例：配方下载偶发失败"></div>
          <div><label for="caseSystem">主责系统</label>
            <select id="caseSystem"><option value="">未指定</option>
              ${nodes.map(n => `<option value="${n.key}"${(c ? c.system : preSystem) === n.key ? ' selected' : ''}>${esc(n.name)}</option>`).join('')}</select></div>
          <div><label for="caseSeverity">严重度</label>
            <select id="caseSeverity">${Object.keys(SEVERITY).map(s => `<option value="${s}"${(c ? c.severity : 'medium') === s ? ' selected' : ''}>${SEVERITY[s].label}</option>`).join('')}</select></div>
        </div>
        <label for="caseContent">正文（Markdown）</label>
        <textarea id="caseContent" class="mono" rows="16" spellcheck="false">${esc(c ? c.content : '## 现象\n\n## 时间线\n\n## 排查过程\n\n## 根因\n\n## 对策与预防\n\n## 关联知识\n')}</textarea>
        <div class="doc-actions" style="margin:16px 0 0">
          <button class="btn btn-primary" data-case-save="${c ? esc(c.file) : ''}" data-case-date="${today}">保存案例</button>
          <a class="btn btn-secondary" href="#/kb?view=cases">取消</a>
        </div>
      </div>`;
    return this.layout(nodes, cases, 'cases', main, []);
  },

  async saveCase(oldFile, today) {
    const title = document.getElementById('caseTitle').value.trim();
    const system = document.getElementById('caseSystem').value;
    const severity = document.getElementById('caseSeverity').value;
    const content = document.getElementById('caseContent').value;
    if (!title) return toast('请输入标题', 'error');
    const file = oldFile || (today + '-' + title.replace(/[^\w\u4e00-\u9fa5-]+/g, '-').slice(0, 40) + '.md');
    try {
      await API.kgSaveCase(file, { content, meta: { title, system, severity, date: today } });
      toast('案例已保存');
      location.hash = '#/kb?case=' + encodeURIComponent(file);
    } catch (e) { toast('保存失败：' + e.message, 'error'); }
  },

  // ---------- 课程 ----------
  async course() {
    const file = qs().get('doc');
    if (file) return this.courseReader(file);
    document.title = '课程 · EAP 业务大脑';
    const [docs, slides] = await Promise.all([API.listDocs(), API.listSlides().catch(() => [])]);
    const groups = {};
    docs.forEach(d => (groups[d.group] = groups[d.group] || []).push(d));
    const level = { '入门': 'tag-ok', '进阶': 'tag-violet', '参考': '' };
    const slideCard = s => `
      <a class="course-card" href="${esc(s.url)}" target="_blank" rel="noopener">
        <div class="cc-top"><span class="icon-tile violet">${Icon('play', 19)}</span><span class="tag">课件</span></div>
        <h3>${esc(s.title)}</h3><p>${esc(s.desc)}</p>
        <div class="cc-meta"><span class="meta">${Icon('clock', 13)}约 ${s.minutes} 分钟</span><span class="go">新窗口打开 ${Icon('external-link', 13)}</span></div>
      </a>`;
    return `<div class="container page page-enter">
      <div class="page-head">
        <h1><span class="icon-tile lg ok">${Icon('graduation-cap', 26)}</span>课程</h1>
        <p>用 EAP 工程师熟悉的语境讲 AI：先弄明白「AI 是什么」，再到 Skill、Agent、MCP，最后回到产线上怎么用。</p>
      </div>
      ${Object.keys(groups).map(g => `
        <section class="course-group">
          <div class="section-head"><h2>${esc(g)}</h2><span class="doc-subtitle">${g === 'AI 入门' ? '建议按顺序阅读' : '了解行业全貌，选读'}</span></div>
          <div class="course-grid">${groups[g].map((d, i) => `
            <a class="course-card" href="#/course?doc=${encodeURIComponent(d.file)}">
              <div class="cc-top"><span class="icon-tile ok">${Icon('book-open', 19)}</span><span class="tag ${level[d.level] || ''}">${esc(d.level || '')}</span></div>
              <h3><span class="cc-no">${pad2(i + 1)}</span>${esc(d.title)}</h3>
              <p>${esc(d.desc)}</p>
              <div class="cc-meta">
                <span class="meta">${Icon('clock', 13)}约 ${d.minutes} 分钟</span><span class="meta">${Icon('list', 13)}${d.chapters} 个小节</span>
                <span class="go">开始阅读 ${Icon('arrow-right', 13)}</span>
              </div>
            </a>`).join('')}</div>
        </section>`).join('')}
      <section class="course-group">
        <div class="section-head"><h2>课件与分享</h2><span class="doc-subtitle">在新窗口打开</span></div>
        <div class="course-grid">${slides.map(slideCard).join('')}</div>
      </section>
    </div>`;
  },

  async courseReader(file) {
    let doc;
    try { doc = await API.getDoc(file); } catch (e) { return this.missing('没有找到这篇讲义', '#/course', '返回课程'); }
    document.title = doc.title + ' · 课程';
    const docs = await API.listDocs();
    const { html, toc } = MD.render(doc.content, { link: this.courseLink });
    const idx = docs.findIndex(d => d.file === file);
    const prev = docs[idx - 1], next = docs[idx + 1];
    const groups = {};
    docs.forEach(d => (groups[d.group] = groups[d.group] || []).push(d));

    const side = `<nav class="doc-side" aria-label="课程目录">
      <a href="#/course">${Icon('graduation-cap', 15)}<span>全部课程</span></a>
      ${Object.keys(groups).map(g => `<div class="sec">${esc(g)}</div>
        ${groups[g].map(d => `<a href="#/course?doc=${encodeURIComponent(d.file)}" class="${d.file === file ? 'active' : ''}"><span>${esc(d.title)}</span><span class="st">${d.minutes} 分钟</span></a>`).join('')}`).join('')}
    </nav>`;
    const main = `
      <nav class="breadcrumb" aria-label="面包屑"><a href="#/home">首页</a><span class="sep">/</span><a href="#/course">课程</a><span class="sep">/</span><span>${esc(doc.group)}</span></nav>
      <div class="doc-meta"><span class="tag tag-brand">${esc(doc.group)}</span><span class="tag">${esc(doc.level || '')}</span><span class="tag">${Icon('clock', 12)}约 ${doc.minutes} 分钟</span><span class="tag">${doc.chapters} 个小节</span></div>
      <h1>${esc(doc.title)}</h1>
      <p class="doc-subtitle">${esc(doc.desc)}</p>
      <div class="md">${html}</div>
      <div class="doc-pager">
        ${prev ? `<a href="#/course?doc=${encodeURIComponent(prev.file)}"><small>${Icon('arrow-left', 13)}上一篇</small><b>${esc(prev.title)}</b></a>` : '<span></span>'}
        ${next ? `<a class="next" href="#/course?doc=${encodeURIComponent(next.file)}"><small>下一篇${Icon('arrow-right', 13)}</small><b>${esc(next.title)}</b></a>` : '<span></span>'}
      </div>`;
    return `<div class="container"><div class="doc${toc.length ? ' has-toc' : ''}">${side}<article class="doc-body">${main}</article>${this.tocOf(toc)}</div></div>`;
  }
};
