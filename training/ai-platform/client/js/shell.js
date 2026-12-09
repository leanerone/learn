// ========== 全局外壳：主题 + 命令面板搜索 + 移动端抽屉 + 滚动细节 + 个人资料 ==========

const Shell = {
  THEME_KEY: 'eap-brain-theme',
  RECENT_KEY: 'eap-brain-recent',
  GROUP_ORDER: ['实战任务', '知识节点', '故障案例', '课程', '资源', '笔记'],
  HOT: ['配方下载', 'HSMS', 'S2F41', 'RCMS', 'RAG', 'MCP'],
  index: null,
  items: [],
  sel: 0,
  io: null,
  tocLinks: [],
  reading: false,
  avatar: '🦊',

  init() {
    this.initTheme();
    document.getElementById('themeToggle').onclick = () => this.toggleTheme();
    document.getElementById('searchBtn').onclick = () => this.openSearch();
    document.getElementById('searchIcon').innerHTML = Icon('search', 16);
    document.getElementById('paletteIcon').innerHTML = Icon('search', 18);
    document.getElementById('menuBtn').innerHTML = Icon('menu', 18);
    document.getElementById('skipLink').onclick = () => document.getElementById('app').focus();

    // 移动端抽屉
    const drawer = document.getElementById('drawer');
    document.getElementById('menuBtn').onclick = () => this.toggleDrawer();
    drawer.addEventListener('click', e => { if (e.target.closest('[data-drawer-close]')) this.closeDrawer(); });

    // 搜索面板
    const modal = document.getElementById('searchModal');
    const input = document.getElementById('searchInput');
    modal.addEventListener('click', e => { if (e.target === modal) this.closeSearch(); });
    input.addEventListener('input', () => this.renderResults(input.value));
    document.getElementById('searchResults').addEventListener('click', e => {
      const el = e.target.closest('[data-si]');
      if (el) { this.open(+el.dataset.si); return; }
      const hot = e.target.closest('[data-hot]');
      if (hot) { input.value = hot.dataset.hot; input.focus(); this.renderResults(input.value); }
    });
    document.addEventListener('keydown', e => this.onKey(e));

    // 个人资料弹窗
    const profile = document.getElementById('profileModal');
    profile.addEventListener('click', e => {
      if (e.target === profile || e.target.closest('[data-modal-close]')) { this.closeProfile(); return; }
      const av = e.target.closest('[data-avatar]');
      if (av) { this.avatar = av.dataset.avatar; this.renderAvatars(); return; }
      const pick = e.target.closest('[data-profile-id]');
      if (pick) { this.switchProfile(pick.dataset.profileId); return; }
      if (e.target.closest('#profileSave')) this.saveProfile();
      if (e.target.closest('#profileNew')) this.newProfile();
    });
    document.getElementById('userBadge').onclick = () => this.openProfile();
    document.getElementById('profileName').addEventListener('keydown', e => { if (e.key === 'Enter') this.saveProfile(); });

    // 滚动：页头阴影、阅读进度条、目录高亮、入场动画
    window.addEventListener('scroll', () => this.onScroll(), { passive: true });
    if ('IntersectionObserver' in window) {
      this.io = new IntersectionObserver(entries => entries.forEach(en => {
        if (en.isIntersecting) { en.target.classList.add('in'); this.io.unobserve(en.target); }
      }), { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });
    }
  },

  // ---------- 主题（默认浅色,手动切换后记住） ----------
  currentTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  },
  initTheme() {
    this.updateThemeBtn();
  },
  updateThemeBtn() {
    document.getElementById('themeToggle').innerHTML = Icon(this.currentTheme() === 'dark' ? 'sun' : 'moon', 17);
  },
  toggleTheme() {
    const next = this.currentTheme() === 'dark' ? 'light' : 'dark';
    if (next === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
    else document.documentElement.removeAttribute('data-theme');
    localStorage.setItem(this.THEME_KEY, next);
    this.updateThemeBtn();
  },

  // ---------- 移动端抽屉 ----------
  toggleDrawer(force) {
    const d = document.getElementById('drawer');
    const open = force !== undefined ? force : d.hidden;
    d.hidden = !open;
    document.getElementById('menuBtn').setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
  },
  closeDrawer() { this.toggleDrawer(false); },

  // ---------- 滚动细节 ----------
  afterRender(app, opts = {}) {
    app.querySelectorAll('.reveal').forEach(el => (this.io ? this.io.observe(el) : el.classList.add('in')));
    this.tocLinks = [...app.querySelectorAll('.doc-toc a[data-scroll]')];
    // 文档页侧栏：窄屏下默认收起（样式控制显隐），点按钮展开
    const side = app.querySelector('.doc-side');
    if (side) {
      const btn = document.createElement('button');
      btn.className = 'btn btn-secondary btn-sm doc-nav-toggle';
      btn.setAttribute('aria-expanded', 'false');
      btn.innerHTML = `${Icon('list', 15)}<span>${esc(side.getAttribute('aria-label') || '目录')}</span>${Icon('chevron-down', 14)}`;
      btn.onclick = () => {
        const open = side.classList.toggle('open');
        btn.setAttribute('aria-expanded', String(open));
      };
      side.parentNode.insertBefore(btn, side);
    }
    this.reading = !!opts.reading;
    document.getElementById('readingProgress').classList.toggle('on', this.reading);
    this.onScroll();
  },
  onScroll() {
    const y = window.scrollY;
    document.querySelector('.topbar').classList.toggle('is-scrolled', y > 8);
    if (this.reading) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      document.getElementById('readingProgress').style.width = (max > 0 ? Math.min(100, y / max * 100) : 0) + '%';
    }
    // 目录高亮：最后一个已经滚过页头的标题
    if (!this.tocLinks.length) return;
    let current = this.tocLinks[0];
    this.tocLinks.forEach(a => {
      const el = document.getElementById(a.dataset.scroll);
      if (el && el.getBoundingClientRect().top <= 80) current = a;
    });
    if (window.innerHeight + y >= document.documentElement.scrollHeight - 4) current = this.tocLinks[this.tocLinks.length - 1];
    this.tocLinks.forEach(a => a.classList.toggle('active', a === current));
    // 学习路线页：左侧里程碑导航高亮到当前滚到的阶段
    const rail = document.querySelectorAll('.path-rail a[data-ms]');
    if (rail.length) {
      let cur = rail[0];
      rail.forEach(a => {
        const el = document.getElementById('ms-' + a.dataset.ms);
        if (el && el.getBoundingClientRect().top <= 160) cur = a;
      });
      rail.forEach(a => a.classList.toggle('active', a === cur));
    }
  },

  // ---------- 搜索索引 ----------
  async buildIndex() {
    const u = Auth.get();
    const [nodes, cases, tasks, docs, resources, notes] = await Promise.all([
      API.kgNodes().catch(() => []), API.kgCases().catch(() => []), API.listTasks().catch(() => []),
      API.listDocs().catch(() => []), API.listResources().catch(() => []),
      u ? API.listNotes(u.id).catch(() => []) : []
    ]);
    const scope = { core: '核心系统', adjacent: '上下游', outer: '外围' };
    const items = [];
    tasks.forEach(t => items.push({ g: '实战任务', icon: 'check-circle', t: t.title, s: t.objective || '', tag: t.phase + ' · ' + t.category, h: '#/path?task=' + t.id }));
    nodes.forEach(n => items.push({ g: '知识节点', icon: n.type === 'protocol' ? 'radio-tower' : 'server', t: n.name, s: n.summary || '', tag: scope[n.scope] || '', h: '#/kb?node=' + n.key }));
    cases.forEach(c => items.push({ g: '故障案例', icon: 'alert-triangle', t: c.title, s: [c.system, c.date].filter(Boolean).join(' · '), tag: c.severity || '', h: '#/kb?case=' + encodeURIComponent(c.file) }));
    docs.forEach(d => items.push({ g: '课程', icon: 'graduation-cap', t: d.title, s: d.desc || '', tag: d.minutes + ' 分钟', h: '#/course?doc=' + encodeURIComponent(d.file) }));
    resources.forEach(r => items.push({ g: '资源', icon: 'tag', t: r.title, s: r.description || '', tag: r.category || '', h: '#/res?cat=' + encodeURIComponent(r.category) + '&q=' + encodeURIComponent(r.title) }));
    notes.forEach(n => items.push({ g: '笔记', icon: 'notebook', t: n.title, s: (n.content || '').slice(0, 60), tag: n.tags || '', h: '#/me?tab=notes&note=' + n.id }));
    this.index = items;
    return items;
  },

  // 多个关键词都要命中;标题命中最靠前,其次标签、正文,最后是按顺序出现的模糊匹配
  rank(it, q) {
    const title = (it.t || '').toLowerCase(), sub = (it.s || '').toLowerCase(), tag = (it.tag || '').toLowerCase();
    let score = 0;
    for (const w of q.split(/\s+/).filter(Boolean)) {
      let s = 0;
      if (title.includes(w)) s = 40 + (title.startsWith(w) ? 20 : 0);
      else if (tag.includes(w)) s = 20;
      else if (sub.includes(w)) s = 10;
      else if ([title, sub, tag].some(x => this.fuzzy(x, w))) s = 5;
      if (!s) return null;
      score += s;
    }
    return score;
  },
  fuzzy(text, q) {
    let i = 0;
    for (const ch of text) { if (ch === q[i]) i++; if (i === q.length) return true; }
    return !q.length;
  },
  search(q) {
    if (!this.index) return [];
    const query = q.trim().toLowerCase();
    if (!query) return [];
    return this.index.map(it => ({ it, r: this.rank(it, query) })).filter(x => x.r !== null)
      .sort((a, b) => b.r - a.r).slice(0, 24).map(x => ({ ...x.it, _r: x.r }));
  },
  hl(text, q) {
    const lower = text.toLowerCase();
    const w = q.trim().toLowerCase().split(/\s+/).find(x => x && lower.includes(x));
    if (!w) return esc(text);
    const at = lower.indexOf(w);
    return esc(text.slice(0, at)) + '<mark>' + esc(text.slice(at, at + w.length)) + '</mark>' + esc(text.slice(at + w.length));
  },
  recent() {
    try { return JSON.parse(localStorage.getItem(this.RECENT_KEY) || '[]'); } catch (e) { return []; }
  },

  // ---------- 搜索交互 ----------
  async openSearch(prefill) {
    const modal = document.getElementById('searchModal');
    const input = document.getElementById('searchInput');
    this.lastFocus = document.activeElement;
    modal.hidden = false;
    input.value = prefill || '';
    input.focus();
    this.items = [];
    this.renderResults(input.value);
    if (!this.index) {
      try { await this.buildIndex(); } catch (e) { this.renderHint('索引建立失败：' + e.message); return; }
      if (!modal.hidden) this.renderResults(input.value);
    }
  },
  closeSearch() {
    document.getElementById('searchModal').hidden = true;
    this.items = [];
    if (this.lastFocus && this.lastFocus.focus) this.lastFocus.focus();
  },
  renderHint(html) {
    document.getElementById('searchResults').innerHTML = `<div class="palette-hint">${html}</div>`;
  },
  renderResults(q) {
    if (!this.index) { this.renderHint('正在建立索引…'); return; }
    if (!q.trim()) {
      const recent = this.recent();
      this.renderHint(`输入关键词，搜索任务、知识节点、案例、课程和资源
        <div class="hot"><span>试试：</span>${this.HOT.map(w => `<button data-hot="${w}">${w}</button>`).join('')}</div>
        ${recent.length ? `<div class="hot" style="margin-top:4px"><span>最近：</span>${recent.map(w => `<button data-hot="${esc(w)}">${esc(w)}</button>`).join('')}</div>` : ''}`);
      this.items = [];
      return;
    }
    const hits = this.search(q);
    this.items = hits;
    this.sel = 0;
    if (!hits.length) { this.renderHint(`没有找到与「${esc(q)}」相关的内容，换个说法试试`); return; }
    const groups = {};
    hits.forEach((it, i) => (groups[it.g] = groups[it.g] || []).push({ it, i }));
    // 分组按组内最相关的一条排序,让最匹配的内容排在最前
    const best = g => Math.max(...groups[g].map(x => x.it._r));
    const order = Object.keys(groups).sort((a, b) => best(b) - best(a) || this.GROUP_ORDER.indexOf(a) - this.GROUP_ORDER.indexOf(b));
    document.getElementById('searchResults').innerHTML = order.map(g => `
      <div class="palette-group">${g}</div>
      ${groups[g].map(({ it, i }) => `
        <div class="palette-item${i === this.sel ? ' sel' : ''}" data-si="${i}" role="option" aria-selected="${i === this.sel}">
          <span class="pi-icon">${Icon(it.icon, 16)}</span>
          <div class="pi-text">
            <div class="pi-title">${this.hl(it.t, q)}</div>
            ${it.s ? `<div class="pi-sub">${this.hl(it.s, q)}</div>` : ''}
          </div>
          ${it.tag ? `<span class="tag">${esc(it.tag)}</span>` : ''}
        </div>`).join('')}`).join('');
  },
  moveSel(delta) {
    if (!this.items.length) return;
    this.sel = (this.sel + delta + this.items.length) % this.items.length;
    document.querySelectorAll('#searchResults .palette-item').forEach(el => {
      const on = +el.dataset.si === this.sel;
      el.classList.toggle('sel', on);
      el.setAttribute('aria-selected', String(on));
    });
    const cur = document.querySelector('#searchResults .palette-item.sel');
    if (cur) cur.scrollIntoView({ block: 'nearest' });
  },
  open(i) {
    const it = this.items[i];
    if (!it) return;
    const q = document.getElementById('searchInput').value.trim();
    if (q) localStorage.setItem(this.RECENT_KEY, JSON.stringify([q, ...this.recent().filter(x => x !== q)].slice(0, 5)));
    this.closeSearch();
    App.go(it.h);
  },
  onKey(e) {
    const modal = document.getElementById('searchModal');
    const isK = (e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey);
    if (isK) { e.preventDefault(); if (modal.hidden) this.openSearch(); else this.closeSearch(); return; }
    if (!modal.hidden) {
      if (e.key === 'Escape') { e.preventDefault(); this.closeSearch(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); this.moveSel(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); this.moveSel(-1); }
      else if (e.key === 'Enter') { e.preventDefault(); this.open(this.sel); }
      return;
    }
    if (e.key === 'Escape') { this.closeDrawer(); this.closeProfile(); }
  },

  // ---------- 个人资料 ----------
  async openProfile() {
    const u = Auth.get();
    if (!u) return toast('档案还没建好，请刷新页面重试', 'error');
    this.avatar = u.avatar || '🦊';
    document.getElementById('profileName').value = u.display_name || u.username;
    this.renderAvatars();
    // 同一台电脑上的其他档案
    let others = [];
    try { others = (await API.listUsers()).filter(x => x.id !== u.id); } catch (e) {}
    document.getElementById('otherProfiles').innerHTML = others.length ? `
      <label>其他档案</label>
      <div class="profile-list">${others.map(x => `
        <button class="profile-pick" data-profile-id="${x.id}" title="切换到 ${esc(x.display_name)}">
          <span class="pa">${esc(x.avatar || '🦊')}</span><span class="pn">${esc(x.display_name)}</span>
        </button>`).join('')}</div>` : '';
    document.getElementById('profileModal').hidden = false;
    document.getElementById('profileName').focus();
  },
  closeProfile() { document.getElementById('profileModal').hidden = true; },
  renderAvatars() {
    document.getElementById('profileAvatar').innerHTML = AVATARS.map(a =>
      `<button type="button" class="${a === this.avatar ? 'sel' : ''}" data-avatar="${a}" aria-label="头像 ${a}" aria-pressed="${a === this.avatar}">${a}</button>`).join('');
  },
  async saveProfile() {
    const u = Auth.get();
    const name = document.getElementById('profileName').value.trim();
    if (!name) return toast('请输入昵称', 'error');
    try {
      const fresh = await API.updateUser(u.id, { display_name: name, avatar: this.avatar });
      Auth.set(fresh);
      App.updateBadge(fresh);
      this.closeProfile();
      toast('资料已保存');
      App.render(true);
    } catch (e) { toast('保存失败：' + e.message, 'error'); }
  },
  async switchProfile(id) {
    try {
      const u = (await API.listUsers()).find(x => x.id === +id);
      if (!u) return;
      Auth.set(u);
      App.updateBadge(u);
      this.closeProfile();
      toast(`已切换到 ${u.display_name} 的档案`);
      location.hash = '#/home';
      App.render();
    } catch (e) { toast('切换失败：' + e.message, 'error'); }
  },
  async newProfile() {
    const username = 'u' + Date.now();
    try {
      const r = await API.createUser({ username, display_name: '新档案', avatar: '🦊' });
      const u = { id: r.id, username, display_name: '新档案', avatar: '🦊' };
      Auth.set(u);
      App.updateBadge(u);
      await this.openProfile();
      location.hash = '#/home';
      App.render();
    } catch (e) { toast('新建失败：' + e.message, 'error'); }
  }
};
