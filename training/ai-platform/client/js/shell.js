// ========== 全局外壳：主题 + 站内搜索 ==========

const Shell = {
  THEME_KEY: 'eap-brain-theme',
  index: null,
  items: [],
  sel: 0,

  // ---------- 主题 ----------
  currentTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  },
  initTheme() {
    const forced = new URLSearchParams(location.search).get('theme');
    const saved = forced || localStorage.getItem(this.THEME_KEY);
    if (saved === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
    this.updateThemeBtn();
  },
  updateThemeBtn() {
    const btn = document.getElementById('themeToggle');
    if (btn) btn.textContent = this.currentTheme() === 'dark' ? '☀️' : '🌙';
  },
  toggleTheme() {
    const next = this.currentTheme() === 'dark' ? 'light' : 'dark';
    if (next === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
    else document.documentElement.removeAttribute('data-theme');
    localStorage.setItem(this.THEME_KEY, next);
    this.updateThemeBtn();
    const th = this.currentTheme();
    document.querySelectorAll('iframe[data-visual]').forEach(f => {
      f.src = f.dataset.visual + '?theme=' + th + '&embed=1';
    });
  },

  // ---------- 搜索索引 ----------
  async buildIndex() {
    const u = Auth.get();
    const [nodes, cases, tasks, resources, notes] = await Promise.all([
      API.kgNodes().catch(() => []),
      API.kgCases().catch(() => []),
      API.listTasks().catch(() => []),
      API.listResources().catch(() => []),
      u ? API.listNotes(u.id).catch(() => []) : []
    ]);
    const scopeLabel = { core: '我负责', adjacent: '上下游', outer: '外围' };
    const items = [];
    nodes.forEach(n => items.push({
      g: '知识节点', t: n.name, s: n.summary || '', tag: scopeLabel[n.scope] || '',
      h: '#/kb?node=' + n.key
    }));
    cases.forEach(c => items.push({
      g: '故障案例', t: c.title, s: [c.system, c.date].filter(Boolean).join(' · '), tag: c.severity || '',
      h: '#/kb?case=' + encodeURIComponent(c.file)
    }));
    tasks.forEach(t => items.push({
      g: '实战任务', t: t.title, s: t.objective || '', tag: t.phase + ' · W' + t.week,
      h: '#/path?task=' + t.id
    }));
    resources.forEach(r => items.push({
      g: '资源', t: r.title, s: r.description || '', tag: r.category || '',
      h: '#/res', ext: r.url || ''
    }));
    notes.forEach(n => items.push({
      g: '笔记', t: n.title, s: (n.content || '').slice(0, 60), tag: n.tags || '',
      h: '#/me?tab=notes&note=' + n.id
    }));
    this.index = items;
    return items;
  },

  search(q) {
    if (!this.index) return [];
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    return this.index
      .filter(it => {
        const hay = (it.t + ' ' + it.s + ' ' + it.tag + ' ' + it.g).toLowerCase();
        return words.every(w => hay.includes(w));
      })
      .slice(0, 24);
  },

  // ---------- 搜索交互 ----------
  async openSearch(prefill) {
    const modal = document.getElementById('searchModal');
    const input = document.getElementById('searchInput');
    modal.classList.remove('hidden');
    input.value = prefill || '';
    input.focus();
    if (!this.index) {
      this.renderHint('正在建立索引…');
      try { await this.buildIndex(); } catch (e) { this.renderHint('索引建立失败：' + e.message); return; }
    }
    this.renderResults(input.value);
  },
  closeSearch() {
    document.getElementById('searchModal').classList.add('hidden');
  },
  renderHint(text) {
    document.getElementById('searchResults').innerHTML = `<div class="search-hint">${esc(text)}</div>`;
    this.items = [];
  },
  renderResults(q) {
    if (!this.index) { this.renderHint('正在建立索引…'); return; }
    if (!q.trim()) { this.renderHint('输入关键词，例如：配方下载 / HSMS / S2F41 / RAG'); return; }
    const hits = this.search(q);
    this.items = hits;
    this.sel = 0;
    if (!hits.length) { this.renderHint('没有找到「' + q + '」相关内容'); return; }
    const groups = {};
    hits.forEach((it, i) => { (groups[it.g] = groups[it.g] || []).push({ it, i }); });
    document.getElementById('searchResults').innerHTML = Object.keys(groups).map(g => `
      <div class="search-group">${esc(g)}</div>
      ${groups[g].map(({ it, i }) => `
        <div class="search-item${i === this.sel ? ' sel' : ''}" data-si="${i}">
          <div>
            <div class="si-title">${esc(it.t)}</div>
            ${it.s ? `<small>${esc(it.s)}</small>` : ''}
          </div>
          ${it.tag ? `<span class="si-tag">${esc(it.tag)}</span>` : ''}
        </div>`).join('')}
    `).join('');
  },
  moveSel(delta) {
    if (!this.items.length) return;
    this.sel = (this.sel + delta + this.items.length) % this.items.length;
    document.querySelectorAll('#searchResults .search-item').forEach(el => {
      el.classList.toggle('sel', +el.dataset.si === this.sel);
    });
    const cur = document.querySelector('#searchResults .search-item.sel');
    if (cur) cur.scrollIntoView({ block: 'nearest' });
  },
  open(i) {
    const it = this.items[i];
    if (!it) return;
    this.closeSearch();
    if (it.ext) { window.open(it.ext, '_blank', 'noopener'); return; }
    location.hash = it.h;
  },

  init() {
    this.initTheme();
    document.getElementById('themeToggle').onclick = () => this.toggleTheme();
    document.getElementById('searchBtn').onclick = () => this.openSearch();

    const modal = document.getElementById('searchModal');
    const input = document.getElementById('searchInput');
    modal.addEventListener('click', e => { if (e.target === modal) this.closeSearch(); });
    input.addEventListener('input', () => this.renderResults(input.value));
    document.getElementById('searchResults').addEventListener('click', e => {
      const el = e.target.closest('[data-si]');
      if (el) this.open(+el.dataset.si);
    });

    document.addEventListener('keydown', e => {
      const isK = (e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey);
      if (isK) { e.preventDefault(); this.openSearch(); return; }
      if (modal.classList.contains('hidden')) return;
      if (e.key === 'Escape') { this.closeSearch(); return; }
      if (e.key === 'ArrowDown') { e.preventDefault(); this.moveSel(1); }
      if (e.key === 'ArrowUp') { e.preventDefault(); this.moveSel(-1); }
      if (e.key === 'Enter') { e.preventDefault(); this.open(this.sel); }
    });

    document.body.addEventListener('click', e => {
      const hot = e.target.closest('[data-hot]');
      if (hot) { this.openSearch(hot.dataset.hot); return; }
      const trigger = e.target.closest('[data-open-search]');
      if (trigger) this.openSearch();
    });
  }
};
