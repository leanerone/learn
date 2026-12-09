// ========== 知识库：文档站形态（侧栏树 / 760px 正文 / 页内目录 / 上下篇） ==========

const KB = {
  GROUPS: [
    { key: 'core', label: '我负责的核心系统', icon: '🎯' },
    { key: 'adjacent', label: '上下游系统', icon: '🔗' },
    { key: 'outer', label: '外围系统', icon: '🌐' }
  ],
  STATUS_LABEL: { draft: '骨架', learning: '在学', mastered: '已吃透' },
  STATUS_CLASS: { draft: '', learning: 'blue', mastered: 'green' },

  qs() { return new URLSearchParams(location.hash.split('?')[1] || ''); },

  // ---------- markdown 渲染（带行号，供待办勾选回写） ----------
  md(src) {
    const lines = String(src || '').split(/\r?\n/);
    let html = '', inList = false, inCode = false;
    const toc = [];
    const closeList = () => { if (inList) { html += '</ul>'; inList = false; } };
    lines.forEach((raw, i) => {
      if (raw.trim().startsWith('```')) {
        closeList();
        html += inCode ? '</code></pre>' : '<pre><code>';
        inCode = !inCode;
        return;
      }
      if (inCode) { html += esc(raw) + '\n'; return; }
      const todo = raw.match(/^\s*- \[( |x|X)\] (.*)$/);
      if (todo) {
        if (!inList) { html += '<ul class="todo-list">'; inList = true; }
        const checked = todo[1].toLowerCase() === 'x';
        html += `<li class="todo-item${checked ? ' done' : ''}"><label>` +
          `<input type="checkbox" data-todo-line="${i}"${checked ? ' checked' : ''}>` +
          `<span>${this.inline(esc(todo[2]))}</span></label></li>`;
        return;
      }
      const li = raw.match(/^\s*[-*] (.*)$/);
      if (li) {
        if (!inList) { html += '<ul>'; inList = true; }
        html += `<li>${this.inline(esc(li[1]))}</li>`;
        return;
      }
      const h = raw.match(/^(#{1,4})\s+(.*)$/);
      if (h) {
        closeList();
        const lvl = h[1].length;
        const text = this.inline(esc(h[2]));
        if (lvl === 1) { html += `<p class="doc-subtitle">${text}</p>`; return; }
        const id = 'sec-' + toc.length;
        toc.push({ id, text: h[2].replace(/\*\*/g, '').replace(/`/g, ''), lvl });
        html += `<h${lvl} id="${id}">${text}</h${lvl}>`;
        return;
      }
      if (!raw.trim()) { closeList(); return; }
      closeList();
      html += `<p>${this.inline(esc(raw))}</p>`;
    });
    closeList();
    if (inCode) html += '</code></pre>';
    return { html, toc };
  },
  inline(s) {
    return s
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/`(.+?)`/g, '<code>$1</code>')
      .replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  },

  // ---------- 侧栏 ----------
  flat(nodes) {
    const out = [];
    this.GROUPS.forEach(g => nodes.filter(n => n.scope === g.key).forEach(n => out.push(n)));
    return out;
  },
  sidebar(nodes, cases, active) {
    return `
      <nav class="doc-side">
        <a href="#/kb" class="${active === 'overview' ? 'active' : ''}">📚 知识库总览</a>
        ${this.GROUPS.map(g => {
          const items = nodes.filter(n => n.scope === g.key);
          if (!items.length) return '';
          return `<div class="grp">${g.icon} ${g.label}</div>` +
            items.map(n => `
              <a href="#/kb?node=${n.key}" class="${active === n.key ? 'active' : ''}">
                <span>${esc(n.name)}</span>
                <span class="st">${this.STATUS_LABEL[n.status] || ''}</span>
              </a>`).join('');
        }).join('')}
        <div class="grp">🚨 排障案例</div>
        <a href="#/kb?view=cases" class="${active === 'cases' ? 'active' : ''}">全部案例（${cases.length}）</a>
        ${cases.slice(0, 8).map(c => `
          <a href="#/kb?case=${encodeURIComponent(c.file)}" class="${active === c.file ? 'active' : ''}">
            <span>${esc(c.title)}</span>
          </a>`).join('')}
      </nav>`;
  },
  layout(nodes, cases, active, main, toc) {
    return `
      <div class="doc">
        ${this.sidebar(nodes, cases, active)}
        <article class="doc-body">${main}</article>
        <aside class="doc-toc">
          ${toc && toc.length ? `<div class="tt">本页目录</div>` + toc.map(t =>
            `<a href="#${t.id}" class="${t.lvl >= 3 ? 'l3' : ''}" data-toc="${t.id}">${esc(t.text)}</a>`).join('') : ''}
        </aside>
      </div>`;
  },

  // ---------- 路由分发 ----------
  async index() {
    const qs = this.qs();
    const [nodes, cases] = await Promise.all([API.kgNodes(), API.kgCases()]);
    if (qs.get('node')) return this.nodeView(nodes, cases, qs.get('node'), qs.get('edit') === '1');
    if (qs.get('newcase')) return this.caseForm(nodes, cases, null);
    if (qs.get('case')) return this.caseView(nodes, cases, qs.get('case'), qs.get('edit') === '1');
    if (qs.get('view') === 'cases') return this.caseList(nodes, cases);
    return this.overview(nodes, cases, qs.get('group'));
  },

  // ---------- 总览 ----------
  async overview(nodes, cases, group) {
    const visuals = await API.visuals();
    const allQs = [];
    nodes.forEach(n => (n.questions || []).forEach(q => allQs.push({ n, q })));
    const groups = group ? this.GROUPS.filter(g => g.key === group) : this.GROUPS;

    const cards = `
      <div class="chapters" style="grid-template-columns:repeat(2,1fr);margin:18px 0 8px">
        ${this.GROUPS.map(g => `
          <div class="chapter-card" data-hash="#/kb?group=${g.key}">
            <div class="ic">${g.icon}</div>
            <h3>${g.label}</h3>
            <p>${nodes.filter(n => n.scope === g.key).map(n => esc(n.name)).join(' · ') || '暂无'}</p>
            <div class="cnt">${nodes.filter(n => n.scope === g.key).length} 个节点 →</div>
          </div>`).join('')}
      </div>`;

    const nodeCards = groups.map(g => {
      const items = nodes.filter(n => n.scope === g.key);
      if (!items.length) return '';
      return `
        <h2 id="g-${g.key}">${g.icon} ${g.label}</h2>
        <div class="tools" style="grid-template-columns:repeat(2,1fr)">
          ${items.map(n => `
            <a class="tool-card" href="#/kb?node=${n.key}">
              <div class="th"><span class="ic">${n.type === 'protocol' ? '📡' : '🖥️'}</span><b>${esc(n.name)}</b></div>
              <p>${esc(n.summary || '还没有写职责，先把第一段补上。')}</p>
              <div class="tf">
                <span class="tag ${this.STATUS_CLASS[n.status] || ''}">${this.STATUS_LABEL[n.status] || n.status}</span>
                ${n.questions && n.questions.length ? `<span class="tag orange">${n.questions.length} 个待搞清</span>` : ''}
                <span style="margin-left:auto;font-size:12.5px;color:var(--acc)">阅读 →</span>
              </div>
            </a>`).join('')}
        </div>`;
    }).join('');

    const main = `
      <h1>知识库</h1>
      <p class="doc-subtitle">从你负责的系统向外辐射。每个节点回答三个问题：它为什么存在 / 消息什么含义 / 坏了怎么查。写完就是你的排障手册。</p>
      ${cards}
      ${nodeCards}
      <h2 id="open-q">待搞清的问题（${allQs.length}）</h2>
      <div class="qlist">
        ${allQs.map(x => `
          <a class="qitem" href="#/kb?node=${x.n.key}">
            <span class="qn">${esc(x.n.name)}</span>
            <div class="qt">${esc(x.q)}</div>
          </a>`).join('') || '<div class="empty">所有节点都没有待搞清的问题了。</div>'}
      </div>
      ${visuals.includes('system-map.html') ? `
        <h2 id="map">全厂系统地图</h2>
        <iframe class="visual-frame" data-visual="/visuals/system-map.html"
          src="/visuals/system-map.html?theme=${Shell.currentTheme()}&embed=1" style="height:560px" title="全厂系统地图"></iframe>` : ''}`;

    const toc = [
      ...this.GROUPS.map(g => ({ id: 'g-' + g.key, text: g.label, lvl: 2 })),
      { id: 'open-q', text: '待搞清的问题', lvl: 2 },
      { id: 'map', text: '全厂系统地图', lvl: 2 }
    ];
    return this.layout(nodes, cases, group ? 'overview' : 'overview', main, toc);
  },

  // ---------- 节点文档 ----------
  async nodeView(nodes, cases, key, editing) {
    const n = await API.kgNode(key);
    const flat = this.flat(nodes);
    const idx = flat.findIndex(x => x.key === key);
    const prev = flat[idx - 1], next = flat[idx + 1];

    if (editing) {
      const main = `
        <h1>编辑：${esc(n.name || key)}</h1>
        <p class="doc-subtitle">保存后直接写入 <code>knowledge-graph/nodes/${esc(n.file)}</code>，系统地图会自动重生成。</p>
        <label>状态</label>
        <select id="kgStatus" style="max-width:200px">
          ${['draft', 'learning', 'mastered'].map(s =>
            `<option value="${s}" ${n.status === s ? 'selected' : ''}>${this.STATUS_LABEL[s]}</option>`).join('')}
        </select>
        <label style="margin-top:14px">正文（Markdown）</label>
        <textarea id="kgContent" style="min-height:460px;font-family:'Cascadia Code',Consolas,monospace;font-size:13.5px">${esc(n.content)}</textarea>
        <div style="display:flex;gap:10px;margin-top:14px">
          <button class="btn btn-primary" data-kg-save="${key}">保存</button>
          <button class="btn btn-ghost" data-hash="#/kb?node=${key}">取消</button>
        </div>`;
      return this.layout(nodes, cases, key, main, []);
    }

    this._key = key;
    this._raw = n.content || '';
    this._status = n.status;
    const { html, toc } = this.md(n.content);
    const edges = await API.kgEdges().catch(() => []);
    const byKey = Object.fromEntries(nodes.map(x => [x.key, x]));
    const out = [], inc = [];
    edges.forEach(e => {
      if (e.from === key && byKey[e.to]) out.push({ n: byKey[e.to], label: e.label || e.relation || '' });
      if (e.to === key && byKey[e.from]) inc.push({ n: byKey[e.from], label: e.label || e.relation || '' });
    });
    const myCases = cases.filter(c => c.system === key);

    const main = `
      <div class="doc-meta">
        <span class="tag">${(this.GROUPS.find(g => g.key === n.scope) || {}).label || n.scope}</span>
        <span class="tag">${esc(n.type || '')}</span>
        <span class="tag ${this.STATUS_CLASS[n.status] || ''}">${this.STATUS_LABEL[n.status] || n.status}</span>
        <span class="tag">${esc(n.file)}</span>
      </div>
      <h1>${esc(n.name || key)}</h1>
      ${n.summary ? `<p class="doc-subtitle">${esc(n.summary)}</p>` : ''}
      <div id="kbBody">${html}</div>

      ${(out.length || inc.length) ? `
        <h2 id="rel">相关系统</h2>
        <div class="related">
          ${inc.map(r => `<a href="#/kb?node=${r.n.key}">← ${esc(r.n.name)}<small>${esc(r.label)}</small></a>`).join('')}
          ${out.map(r => `<a href="#/kb?node=${r.n.key}">→ ${esc(r.n.name)}<small>${esc(r.label)}</small></a>`).join('')}
        </div>` : ''}

      <h2 id="cases">关联案例（${myCases.length}）</h2>
      ${myCases.length ? `
        <div class="cases">
          ${myCases.map(c => `
            <div class="case-card" data-hash="#/kb?case=${encodeURIComponent(c.file)}">
              <h4>${esc(c.title)}</h4>
              <div class="cm"><span>${esc(c.date || '')}</span><span class="tag ${c.severity === 'high' ? 'red' : c.severity === 'low' ? 'green' : 'orange'}">${esc(c.severity || '')}</span></div>
            </div>`).join('')}
        </div>` : `<div class="empty">这个系统还没有案例。处理完一个真实工单，脱敏后记进来。</div>`}

      <div style="display:flex;gap:10px;margin-top:28px">
        <button class="btn btn-primary" data-hash="#/kb?node=${key}&edit=1">编辑节点</button>
        <button class="btn btn-ghost" data-hash="#/kb?newcase=1">+ 记一个案例</button>
      </div>

      <div class="doc-pager">
        ${prev ? `<a href="#/kb?node=${prev.key}"><small>← 上一个</small>${esc(prev.name)}</a>` : '<span></span>'}
        ${next ? `<a class="next" href="#/kb?node=${next.key}"><small>下一个 →</small>${esc(next.name)}</a>` : '<span></span>'}
      </div>`;

    const tocAll = [...toc, ...(out.length || inc.length ? [{ id: 'rel', text: '相关系统', lvl: 2 }] : []), { id: 'cases', text: '关联案例', lvl: 2 }];
    return this.layout(nodes, cases, key, main, tocAll);
  },

  async saveNode(key) {
    const content = document.getElementById('kgContent').value;
    const status = document.getElementById('kgStatus').value;
    try {
      await API.kgSaveNode(key, { content, meta: { status } });
      toast('✓ 已写入 knowledge-graph/nodes/' + key + '.md');
      location.hash = '#/kb?node=' + key;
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
    try {
      await API.kgSaveNode(key, { content, meta: { status: this._status } });
      this._raw = content;
      const li = document.querySelector(`[data-todo-line="${line}"]`)?.closest('li');
      if (li) li.classList.toggle('done', checked);
      toast(checked ? '✓ 已标记为搞清' : '已恢复为待搞清');
    } catch (e) {
      toast('更新失败：' + e.message, 'error');
      App.render();
    }
  },

  // ---------- 案例 ----------
  caseList(nodes, cases) {
    const main = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
        <h1>排障案例</h1>
        <button class="btn btn-primary" data-hash="#/kb?newcase=1">+ 记一个案例</button>
      </div>
      <p class="doc-subtitle">真实工单脱敏后的复盘：现象 / 时间线 / 排查过程 / 根因 / 对策。机台号一律用 EQP-XXX，工艺参数一律删除。</p>
      ${cases.length ? `
        <div class="cases">
          ${cases.map(c => `
            <div class="case-card" data-hash="#/kb?case=${encodeURIComponent(c.file)}">
              <h4>${esc(c.title)}</h4>
              <div class="cm">
                <span>${esc(c.date || '')}</span>
                ${c.system ? `<span class="tag blue">${esc(c.system)}</span>` : ''}
                <span class="tag ${c.severity === 'high' ? 'red' : c.severity === 'low' ? 'green' : 'orange'}">${esc(c.severity || '')}</span>
              </div>
            </div>`).join('')}
        </div>` : `
        <div class="empty">还没有案例。<br><br>处理完一个真实工单，把现象、时间线、排查过程、根因、对策写下来——这是排障工作台的燃料。</div>`}`;
    return this.layout(nodes, cases, 'cases', main, []);
  },

  async caseView(nodes, cases, file, editing) {
    if (editing) return this.caseForm(nodes, cases, await API.kgCase(file));
    const c = await API.kgCase(file);
    const { html, toc } = this.md(c.content);
    const main = `
      <div class="doc-meta">
        ${c.system ? `<a class="tag blue" href="#/kb?node=${esc(c.system)}">${esc(c.system)}</a>` : ''}
        <span class="tag ${c.severity === 'high' ? 'red' : c.severity === 'low' ? 'green' : 'orange'}">${esc(c.severity || '')}</span>
        <span class="tag">${esc(c.date || '')}</span>
      </div>
      <h1>${esc(c.title || file)}</h1>
      <div>${html}</div>
      <div style="display:flex;gap:10px;margin-top:28px">
        <button class="btn btn-primary" data-hash="#/kb?case=${encodeURIComponent(file)}&edit=1">编辑案例</button>
        <button class="btn btn-ghost" data-hash="#/kb?view=cases">← 全部案例</button>
      </div>`;
    return this.layout(nodes, cases, file, main, toc);
  },

  caseForm(nodes, cases, c) {
    const isNew = !c;
    const today = new Date().toISOString().slice(0, 10);
    const main = `
      <h1>${isNew ? '记一个故障案例' : '编辑案例'}</h1>
      <p class="doc-subtitle">只放脱敏数据：机台号用 EQP-XXX，工艺参数一律删除。</p>
      <div class="grid grid-3">
        <div><label>标题</label><input id="caseTitle" value="${esc(c?.title || '')}" placeholder="例：配方下载偶发失败"></div>
        <div><label>主责系统</label>
          <select id="caseSystem">
            <option value="">未指定</option>
            ${nodes.map(n => `<option value="${n.key}" ${c?.system === n.key ? 'selected' : ''}>${esc(n.name)}</option>`).join('')}
          </select></div>
        <div><label>严重度</label>
          <select id="caseSeverity">
            ${['low', 'medium', 'high'].map(s => `<option ${c?.severity === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select></div>
      </div>
      <label style="margin-top:14px">正文（Markdown）</label>
      <textarea id="caseContent" style="min-height:380px;font-family:'Cascadia Code',Consolas,monospace;font-size:13.5px">${esc(c?.content || '## 现象\n\n## 时间线\n\n## 排查过程\n\n## 根因\n\n## 对策与预防\n\n## 关联知识\n')}</textarea>
      <div style="display:flex;gap:10px;margin-top:14px">
        <button class="btn btn-primary" data-case-save="${isNew ? '' : esc(c.file)}" data-case-date="${today}">保存案例</button>
        <button class="btn btn-ghost" data-hash="#/kb?view=cases">取消</button>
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
      toast('✓ 案例已保存');
      location.hash = '#/kb?case=' + encodeURIComponent(file);
    } catch (e) { toast('保存失败：' + e.message, 'error'); }
  }
};
