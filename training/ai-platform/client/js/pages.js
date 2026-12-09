// ========== 门户 / 路线 / 资源 / 我的 ==========

const MS_DESC = {
  'M1': '捡回 SECS/GEM + 拆掉低代码黑盒',
  'M2': '全厂数据流 + RAG 评测',
  'M3': '纵深 RCMS + Agent 排障',
  'M4-6': '辐射外围 + 生产级 + 影响力'
};

const Pages = {
  qs() {
    return new URLSearchParams(location.hash.split('?')[1] || '');
  },

  taskCard(t, done) {
    const diff = { easy: 'green', medium: 'orange', hard: 'pink' }[t.difficulty] || '';
    return `
      <div class="task-card" data-goto-task="${t.id}">
        <div class="no"><b>#${t.day}</b> 第 ${t.week} 周 · ${esc(t.category)}</div>
        <h4>${esc(t.title)}</h4>
        <p>${esc(t.objective)}</p>
        <div class="tf">
          <span class="tag">⏱ ${t.estimated_min} 分钟</span>
          ${t.difficulty ? `<span class="tag ${diff}">${esc(t.difficulty)}</span>` : ''}
          ${done ? '<span class="tag green">✓ 已完成</span>' : ''}
        </div>
      </div>`;
  },

  // ---------- 首页（门户） ----------
  async home() {
    const u = Auth.get();
    if (!u) return '';
    const [prog, tasks, checks, nodes, cases, score, visuals] = await Promise.all([
      API.progress(u.id), API.listTasks(), API.listChecks(u.id),
      API.kgNodes(), API.kgCases(), API.quizScore(u.id), API.visuals()
    ]);
    const done = new Set(checks.map(c => c.task_id));
    const next = tasks.find(t => !done.has(t.id));
    const core = nodes.filter(n => n.scope === 'core');
    const openQs = [];
    core.forEach(n => (n.questions || []).forEach(q => openQs.push({ node: n, q })));

    const week1 = tasks.filter(t => t.week === 1);
    const month = tasks.filter(t => t.week >= 2 && t.week <= 4);
    const deep = tasks.filter(t => t.week >= 5);
    const pathCard = (badge, title, desc, list) => `
      <div class="path-card">
        <div class="ph"><span class="badge">${badge}</span><h3>${title}</h3></div>
        <p>${desc}</p>
        <ol>
          ${list.slice(0, 5).map(t => `<li><a href="#/path?task=${t.id}"><i>#${t.day}</i><span>${esc(t.title)}</span></a></li>`).join('')}
        </ol>
        <div class="pf"><span>共 ${list.length} 个任务</span><span>已完成 ${list.filter(t => done.has(t.id)).length}</span></div>
      </div>`;

    const chapters = [
      { ic: '🎯', title: '我负责的核心系统', desc: 'RCMS / ET EAP EC / AutomationUI / HSMS / SECS-GEM——你每天在维护的东西，先写清楚。', cnt: core.length, h: '#/kb?group=core' },
      { ic: '🔗', title: '上下游系统', desc: 'MES / FDC / APC——出了工单会找到你头上的系统，搞懂它们的边界。', cnt: nodes.filter(n => n.scope === 'adjacent').length, h: '#/kb?group=adjacent' },
      { ic: '🌐', title: '外围系统', desc: 'SPC 等更远的系统，先知道它存在、什么时候会牵到你。', cnt: nodes.filter(n => n.scope === 'outer').length, h: '#/kb?group=outer' },
      { ic: '🚨', title: '排障案例', desc: '真实工单脱敏后的复盘。案例库是排障工作台的燃料。', cnt: cases.length, h: '#/kb?view=cases' }
    ];

    return `
      <section class="hero" style="margin:0 -28px">
        <div class="hero-inner">
          <h1>把 <em>RCMS / ET EAP EC / AutomationUI</em> 彻底搞明白，<br>再向外辐射全厂</h1>
          <p class="lead">半年路线 · ${tasks.length} 个实战任务 · ${nodes.length} 个系统节点 · 每个任务都有过关标准和交付物。知识源就是仓库里的 <code>knowledge-graph/</code>。</p>
          <div class="hero-actions">
            ${next ? `<button class="btn btn-primary" data-goto-task="${next.id}">开始今天 →</button>` : ''}
            <button class="btn btn-ghost" data-goto="path">看学习路线</button>
            <button class="btn btn-ghost" data-goto="kb">逛知识库</button>
          </div>
          <div class="hero-search" data-open-search="1">
            <span>🔍 搜索知识节点、案例、任务、资源…</span><kbd>Ctrl K</kbd>
          </div>
          <div class="hot-words">
            热搜：
            ${['配方下载', 'HSMS 断线', 'S2F41', 'EC 通讯', 'RAG'].map(w => `<button data-hot="${w}">${w}</button>`).join('')}
          </div>
        </div>
      </section>

      <section class="section">
        <div class="section-head"><h2>今天该干什么</h2><span class="more">第 ${prog.currentWeek} 周 · 已完成 ${prog.done}/${prog.total}</span></div>
        ${next ? `
          <div class="today">
            <div class="day"><b>#${next.day}</b><span>第 ${next.week} 周</span></div>
            <div>
              <div><span class="tag purple">${esc(next.phase)}</span> <span class="tag blue">${esc(next.category)}</span> <span class="tag">⏱ ${next.estimated_min} 分钟</span></div>
              <h3>${esc(next.title)}</h3>
              <p class="obj">${esc(next.objective)}</p>
              <div class="verify"><b>过关标准：</b>${esc(next.verification)}</div>
              <div class="actions">
                <button class="btn btn-primary" data-goto-task="${next.id}">开始任务 →</button>
                <button class="btn btn-ghost" data-check-task="${next.id}" data-action="check">✓ 直接打卡</button>
              </div>
            </div>
          </div>` : `<div class="empty">🎉 ${tasks.length} 个任务全部完成，去知识库把节点状态改成「已吃透」吧。</div>`}
      </section>

      <section class="section">
        <div class="section-head"><h2>三条路径</h2><a class="more" href="#/path">全部任务 →</a></div>
        <div class="paths">
          ${pathCard('路径 A', '7 天上手', '先把核心三节点的职责、上下游、已知消息写进知识图谱。', week1)}
          ${pathCard('路径 B', '30 天建系统', '把 SECS/GEM 捡回来，并用 C# 把第一个解析器跑通。', month)}
          ${pathCard('路径 C', '6 个月纵深', '全厂数据流、RCMS 纵深、RCA Agent，一步步做出排障工作台。', deep)}
        </div>
      </section>

      <section class="section">
        <div class="section-head"><h2>知识库</h2><a class="more" href="#/kb">进入知识库 →</a></div>
        <div class="chapters">
          ${chapters.map(c => `
            <div class="chapter-card" data-hash="${c.h}">
              <div class="ic">${c.ic}</div>
              <h3>${c.title}</h3>
              <p>${c.desc}</p>
              <div class="cnt">${c.cnt} 个条目 →</div>
            </div>`).join('')}
        </div>
      </section>

      <section class="section">
        <div class="section-head"><h2>核心系统里还没搞清的问题</h2><a class="more" href="#/kb">共 ${openQs.length} 个 →</a></div>
        <div class="qlist">
          ${openQs.slice(0, 6).map(x => `
            <a class="qitem" href="#/kb?node=${x.node.key}">
              <span class="qn">${esc(x.node.name)}</span>
              <div><div class="qt">${esc(x.q)}</div></div>
            </a>`).join('') || '<div class="empty">核心节点里没有待搞清的问题了，去上下游看看。</div>'}
        </div>
      </section>

      ${visuals.includes('system-map.html') ? `
      <section class="section">
        <div class="section-head">
          <h2>全厂系统地图</h2>
          <a class="more" href="/visuals/system-map.html?theme=${Shell.currentTheme()}" target="_blank" rel="noopener">新窗口打开 ↗</a>
        </div>
        <iframe class="visual-frame" data-visual="/visuals/system-map.html" src="/visuals/system-map.html?theme=${Shell.currentTheme()}&embed=1" style="height:620px" title="全厂系统地图"></iframe>
      </section>` : ''}

      <section class="section">
        <div class="stats">
          <div class="stat"><b>${nodes.length}</b><span>知识节点</span></div>
          <div class="stat"><b>${openQs.length}</b><span>待搞清的问题</span></div>
          <div class="stat"><b>${cases.length}</b><span>故障案例</span></div>
          <div class="stat"><b>${prog.percent}%</b><span>任务进度 · 自检 ${score.accuracy}%</span></div>
        </div>
      </section>`;
  },

  // ---------- 学习路线 ----------
  async path() {
    const u = Auth.get();
    if (!u) return '';
    const taskId = parseInt(this.qs().get('task')) || 0;
    const [tasks, checks] = await Promise.all([API.listTasks(), API.listChecks(u.id)]);
    const done = new Set(checks.map(c => c.task_id));

    if (taskId) return this.taskDetail(tasks, checks, taskId);

    const phases = {};
    tasks.forEach(t => { (phases[t.phase] = phases[t.phase] || []).push(t); });
    return `
      <div class="page-head">
        <h1 class="page-title">学习路线</h1>
        <p class="page-sub">半年 · ${tasks.length} 个任务 · 已完成 ${done.size} · 每个任务都写了过关标准和交付物，做完才打卡。</p>
      </div>
      ${Object.keys(phases).map(ph => {
        const list = phases[ph];
        const d = list.filter(t => done.has(t.id)).length;
        const pct = Math.round(d / list.length * 100);
        return `
          <div class="phase">
            <div class="phase-head">
              <h2>${esc(ph)} · ${MS_DESC[ph] || ''}</h2>
              <div class="progress"><div class="progress-bar" style="width:${pct}%"></div></div>
              <span>${d}/${list.length}</span>
            </div>
            <div class="tasks">${list.map(t => this.taskCard(t, done.has(t.id))).join('')}</div>
          </div>`;
      }).join('')}`;
  },

  taskDetail(tasks, checks, taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return `<div class="empty">任务不存在 <button class="btn btn-ghost btn-sm" data-goto="path">返回路线</button></div>`;
    const done = checks.find(c => c.task_id === task.id);
    const idx = tasks.findIndex(t => t.id === task.id);
    const prev = tasks[idx - 1], next = tasks[idx + 1];
    const diff = { easy: 'green', medium: 'orange', hard: 'pink' }[task.difficulty] || '';
    const siblings = tasks.filter(t => t.phase === task.phase);
    const doneSet = new Set(checks.map(c => c.task_id));
    return `
      <div class="doc" style="grid-template-columns:248px minmax(0,760px);justify-content:center">
        <nav class="doc-side">
          <div class="grp">${esc(task.phase)} · ${siblings.length} 个任务</div>
          ${siblings.map(t => `
            <a href="#/path?task=${t.id}" class="${t.id === task.id ? 'active' : ''}">
              <span>#${t.day} ${esc(t.title)}</span>
              ${doneSet.has(t.id) ? '<span class="st">✓</span>' : ''}
            </a>`).join('')}
          <div class="grp">导航</div>
          <a href="#/path">← 全部任务</a>
        </nav>
        <article class="doc-body">
          <div class="doc-meta">
            <span class="tag purple">${esc(task.phase)} · 第 ${task.week} 周</span>
            <span class="tag blue">${esc(task.category)}</span>
            <span class="tag">⏱ ${task.estimated_min} 分钟</span>
            ${task.difficulty ? `<span class="tag ${diff}">${esc(task.difficulty)}</span>` : ''}
            ${done ? '<span class="tag green">✓ 已打卡</span>' : ''}
          </div>
          <h1>${esc(task.title)}</h1>
          <p class="doc-subtitle">${esc(task.objective)}</p>

          <h2>步骤</h2>
          <ol>${task.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>

          <h2>过关标准</h2>
          <p style="background:var(--green-soft);border-left:3px solid var(--green);padding:12px 16px;border-radius:8px;color:var(--green)">${esc(task.verification)}</p>

          <h2>交付物</h2>
          <p style="background:var(--orange-soft);border-left:3px solid var(--orange);padding:12px 16px;border-radius:8px;color:var(--orange)">${esc(task.deliverable)}</p>

          <h2>${done ? '已打卡' : '完成了？'}</h2>
          <label>心得 / 证据（做了什么 · 产线价值 · 晋升材料一句话）</label>
          <textarea id="reflectText" placeholder="这条心得会沉淀为你的证据库">${esc(done ? done.reflection : '')}</textarea>
          <div style="display:flex;gap:10px;margin-top:14px;flex-wrap:wrap">
            ${done ? `
              <button class="btn btn-primary" data-check-task="${task.id}" data-action="update">更新打卡</button>
              <button class="btn btn-ghost" data-check-task="${task.id}" data-action="uncheck">撤销打卡</button>
            ` : `
              <button class="btn btn-success" data-check-task="${task.id}" data-action="check">✓ 完成打卡</button>
              <button class="btn btn-ghost" data-goto="me?tab=notes">写篇笔记</button>
            `}
          </div>

          <div class="doc-pager">
            ${prev ? `<a href="#/path?task=${prev.id}"><small>← 上一个</small>${esc(prev.title)}</a>` : '<span></span>'}
            ${next ? `<a class="next" href="#/path?task=${next.id}"><small>下一个 →</small>${esc(next.title)}</a>` : '<span></span>'}
          </div>
        </article>
      </div>`;
  },

  // ---------- 资源 ----------
  async res() {
    const all = await API.listResources();
    const cats = {};
    all.forEach(r => { (cats[r.category] = cats[r.category] || []).push(r); });
    const order = ['C# AI', 'EAP 协议', 'MCP', 'AI 工具', '鱼皮开源'].filter(c => cats[c]);
    const icons = { 'C# AI': '🔷', 'EAP 协议': '📡', 'MCP': '🔌', 'AI 工具': '⚡', '鱼皮开源': '🐟' };
    const archives = [
      { title: 'EAP AI 工作流主课', url: '/courses/eap-ai-lecture', desc: '39 页启蒙课件，给新人扫盲用' },
      { title: 'AI 工具实战教程', url: '/courses/ai-tools-tutorial', desc: 'MCP / Skill / Agent 安装配置实操' },
      { title: 'AI 编程工具分享', url: '/courses/ai-coding-share/', desc: '45 分钟专题 + 讲师手册' },
      { title: 'EAP/CIM × AI 调研报告', url: '/archive/eap-cim-ai-report.html', desc: '标准 / 架构 / 厂商生态 / 晶圆厂案例' },
      { title: '入门版职业路线（v1）', url: '/archive/eap-engineer-career-roadmap.html', desc: '已被业务大脑路线取代' },
      { title: 'AI 知识体系 6 层架构', url: '/archive/AI-Knowledge-System.md', desc: '概念速查仍有用' }
    ];

    return `
      <div class="page-head">
        <h1 class="page-title">资源</h1>
        <p class="page-sub">主线 C# AI 栈 + EAP 协议 + 架构参考。入门期资料已归档到页面底部。</p>
      </div>
      <div class="pills" id="resPills">
        <button class="pill active" data-res-cat="">全部<b>${all.length}</b></button>
        ${order.map(c => `<button class="pill" data-res-cat="${esc(c)}">${icons[c] || ''} ${esc(c)}<b>${cats[c].length}</b></button>`).join('')}
      </div>
      <div class="tools" id="resGrid">
        ${all.map(r => `
          <div class="tool-card" data-cat="${esc(r.category)}">
            <div class="th"><span class="ic">${icons[r.category] || '📁'}</span><b>${esc(r.title)}</b></div>
            <p>${esc(r.description || '')}</p>
            <div class="tf">
              ${(r.tags || []).slice(0, 3).map(t => `<span class="tag">${esc(t)}</span>`).join('')}
              ${r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noopener">打开 ↗</a>` : ''}
            </div>
          </div>`).join('')}
      </div>

      <section class="section">
        <div class="section-head"><h2>归档资料</h2><span class="more">入门期内容，给新人扫盲</span></div>
        <div class="archives">
          ${archives.map(a => `
            <div class="archive-card">
              <h4>${esc(a.title)}</h4>
              <p>${esc(a.desc)}</p>
              <a href="${esc(a.url)}" target="_blank" rel="noopener">打开 →</a>
            </div>`).join('')}
        </div>
      </section>`;
  },

  // ---------- 我的 ----------
  async me() {
    const u = Auth.get();
    if (!u) return '';
    const tab = this.qs().get('tab') || 'notes';
    const tabs = [['notes', '笔记'], ['quiz', '自检'], ['stats', '进度']];
    let body = '';
    if (tab === 'quiz') body = await this.quizTab(u);
    else if (tab === 'stats') body = await this.statsTab(u);
    else body = await this.notesTab(u);
    return `
      <div class="page-head">
        <h1 class="page-title">${esc(u.avatar || '🦊')} ${esc(u.display_name || u.username)}</h1>
        <p class="page-sub">笔记、自检和进度都在这里。打卡和笔记只属于你自己。</p>
      </div>
      <div class="tabs">
        ${tabs.map(([k, label]) => `<a class="${k === tab ? 'active' : ''}" href="#/me?tab=${k}">${label}</a>`).join('')}
      </div>
      ${body}`;
  },

  async notesTab(u) {
    const notes = await API.listNotes(u.id);
    const noteId = parseInt(this.qs().get('note')) || 0;
    const editing = notes.find(n => n.id === noteId) || null;
    const tasks = await API.listTasks();
    return `
      <div class="notes-wrap">
        <div>
          ${notes.length ? notes.map(n => {
            const linked = n.related_task_id ? tasks.find(t => t.id == n.related_task_id) : null;
            return `
              <div class="note-card ${editing && editing.id === n.id ? 'active' : ''}" data-hash="#/me?tab=notes&note=${n.id}">
                <div class="note-title">${esc(n.title)}</div>
                <div class="note-meta">
                  <span>📅 ${esc(n.updated_at)}</span>
                  ${linked ? `<span>🔗 ${esc(linked.phase)} #${linked.day}</span>` : ''}
                  ${(n.tags || '').split(',').filter(Boolean).map(t => `<span class="tag">${esc(t.trim())}</span>`).join('')}
                </div>
                <div class="note-content">${esc(n.content)}</div>
              </div>`;
          }).join('') : '<div class="empty">还没有笔记。写第一篇吧——踩的坑、看到的报文、想明白的流程都值得记。</div>'}
        </div>
        <div class="card" style="position:sticky;top:84px">
          <h3>${editing ? '编辑笔记' : '新建笔记'}</h3>
          <div style="margin-top:12px"><label>标题</label>
            <input id="noteTitle" placeholder="例：HSMS 断线重连的真实行为" value="${esc(editing ? editing.title : '')}"></div>
          <div style="margin-top:10px"><label>标签（逗号分隔）</label>
            <input id="noteTags" placeholder="SECS, 排障, 证据" value="${esc(editing ? editing.tags : '')}"></div>
          <div style="margin-top:10px"><label>关联任务</label>
            <select id="noteTask"><option value="">无</option>
              ${tasks.map(t => `<option value="${t.id}" ${editing && editing.related_task_id == t.id ? 'selected' : ''}>${esc(t.phase)} #${t.day} · ${esc(t.title)}</option>`).join('')}
            </select></div>
          <div style="margin-top:10px"><label>内容（支持 Markdown）</label>
            <textarea id="noteContent" style="min-height:200px" placeholder="写下你的心得…">${esc(editing ? editing.content : '')}</textarea></div>
          <div style="display:flex;gap:10px;margin-top:14px;flex-wrap:wrap">
            <button class="btn btn-primary" data-note-action="${editing ? 'update' : 'create'}" data-note-id="${editing ? editing.id : ''}">${editing ? '保存修改' : '保存笔记'}</button>
            ${editing ? `<button class="btn btn-ghost" data-hash="#/me?tab=notes">取消</button>
                          <button class="btn btn-danger" data-note-action="delete" data-note-id="${editing.id}">删除</button>` : ''}
          </div>
        </div>
      </div>`;
  },

  async quizTab(u) {
    const [score, all] = await Promise.all([API.quizScore(u.id), API.listQuiz()]);
    const cat = this.qs().get('cat') || '';
    const cats = [...new Set(all.map(q => q.category))];
    const questions = cat ? all.filter(q => q.category === cat) : all;
    const answered = JSON.parse(localStorage.getItem('quiz-state-' + u.id) || '{}');
    return `
      <div class="stats" style="grid-template-columns:repeat(3,1fr);margin-bottom:22px">
        <div class="stat"><b>${score.total}</b><span>已答题</span></div>
        <div class="stat"><b>${score.right}</b><span>答对</span></div>
        <div class="stat"><b>${score.accuracy}%</b><span>正确率</span></div>
      </div>
      <div class="pills">
        <button class="pill ${cat ? '' : 'active'}" data-hash="#/me?tab=quiz">全部<b>${all.length}</b></button>
        ${cats.map(c => `<button class="pill ${cat === c ? 'active' : ''}" data-hash="#/me?tab=quiz&cat=${encodeURIComponent(c)}">${esc(c)}<b>${all.filter(q => q.category === c).length}</b></button>`).join('')}
      </div>
      ${questions.map((q, idx) => {
        const my = answered[q.id];
        return `
          <div class="quiz-card">
            <div class="quiz-q">
              <span class="qno">${idx + 1}</span>
              <span>${esc(q.question)}</span>
              <span class="tag" style="margin-left:auto;flex-shrink:0">${esc(q.category)}</span>
            </div>
            <div class="quiz-options">
              ${q.options.map((opt, oi) => {
                let cls = '';
                if (my !== undefined) {
                  if (oi === my.right_answer) cls = 'correct';
                  else if (oi === my.selected) cls = 'wrong';
                }
                return `<div class="quiz-option ${cls}" data-quiz-question="${q.id}" data-quiz-choice="${oi}">${esc(opt)}</div>`;
              }).join('')}
            </div>
            ${my !== undefined ? `
              <div class="quiz-explain">
                <b>${my.correct ? '✓ 正确' : '✗ 错误'}</b> · 正确答案：${esc(q.options[my.right_answer])}
                <br><br>${esc(my.explanation)}
              </div>` : ''}
          </div>`;
      }).join('')}`;
  },

  async statsTab(u) {
    const [prog, checks] = await Promise.all([API.progress(u.id), API.listChecks(u.id)]);
    return `
      <div class="grid grid-2">
        ${prog.byPhase.map(p => {
          const pct = p.total ? Math.round(p.done / p.total * 100) : 0;
          return `
            <div class="card">
              <h3>${esc(p.phase)} · ${MS_DESC[p.phase] || ''}</h3>
              <div class="progress" style="margin:12px 0 8px"><div class="progress-bar" style="width:${pct}%"></div></div>
              <p style="font-size:13.5px;color:var(--muted)">${p.done}/${p.total} · ${pct}%</p>
            </div>`;
        }).join('')}
      </div>
      <div class="card" style="margin-top:14px">
        <h3>每周节奏</h3>
        <p style="color:var(--txt-2);font-size:14.5px;margin-top:8px;line-height:2">
          工作日上班 1h：贴真实工作填知识图谱 · 工作日下班 1h：C# 代码实战<br>
          周六上午 3h：平台开发 · 周日晚上 2h：复盘 + 更新看板 + 准备分享
        </p>
      </div>
      <div class="card">
        <h3>打卡记录（${checks.length}）</h3>
        ${checks.length ? `<div class="qlist" style="margin-top:10px">
          ${checks.slice(-8).reverse().map(c => `<div class="qitem"><span class="qn">#${c.task_id}</span><div><div class="qt">${esc(c.reflection || '（无心得）')}</div><div class="qs">${esc(c.checked_at || '')}</div></div></div>`).join('')}
        </div>` : '<p style="color:var(--muted);font-size:14px;margin-top:8px">还没有打卡记录。</p>'}
      </div>`;
  }
};
