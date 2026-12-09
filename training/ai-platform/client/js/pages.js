// ========== 首页 / 学习路线 / 资源 / 自检 / 我的 ==========

// 里程碑说明（与 docs/eap-business-brain-roadmap.md 保持一致）
const MS = {
  'M1': { title: '捡回协议 + 拆掉低代码黑盒', short: '捡回协议', weeks: '第 1–4 周', desc: '用 C# 写 SECS 解析器，手写带记忆的流式问答 API，把核心系统的通讯链路画进知识图谱。', output: 'SECS 解析器 v1 + 手写问答 API + 核心节点填到 60%' },
  'M2': { title: '全厂数据流 + RAG 评测', short: '数据流 + RAG', weeks: '第 5–8 周', desc: '追一条报警的完整旅程，补全外围节点；对知识图谱建 RAG，用 20 题评测集量化检索质量。', output: '平台 AI 问答上线 + 全厂系统地图' },
  'M3': { title: '纵深 RCMS + Agent 排障', short: 'Agent 排障', weeks: '第 9–12 周', desc: '吃透配方全流程，案例库积累到 10 个；用 Tool Calling 做日志 RCA Agent，自己写 MCP Server。', output: '排障工作台 + 案例库 ≥10 个 + 改善提案' },
  'M4-6': { title: '辐射外围 + 生产级 + 影响力', short: '辐射与生产级', weeks: '第 13–24 周', desc: 'FDC / APC / SPC 逐个搞懂，平台给同事真实使用，把知识图谱变成团队资产。', output: '同事真实使用 + SOP 体系 + 月度分享' }
};
const CAT = {
  'EAP业务': { cls: 'cyan', icon: 'server' },
  'C# AI': { cls: 'violet', icon: 'code' },
  '平台': { cls: 'brand', icon: 'layers' },
  '管理': { cls: 'warn', icon: 'flag' }
};
const DIFF = { easy: '轻松', medium: '进阶', hard: '挑战' };
const AVATARS = ['🦊', '🐼', '🦉', '🐯', '🚀', '⚡', '🐳', '🦄', '🐢', '🎯'];
const SCOPE = { core: '核心系统', adjacent: '上下游', outer: '外围' };
const STATUS = {
  draft: { label: '骨架', cls: '' },
  learning: { label: '在学', cls: 'tag-cyan' },
  mastered: { label: '已吃透', cls: 'tag-ok' }
};

const pad2 = n => String(n).padStart(2, '0');
const pct = (done, total) => (total ? Math.round(done / total * 100) : 0);

// SVG 进度环
function ring(value, id, cls = 'ring') {
  const size = cls === 'ring-sm' ? 72 : 84;
  const r = cls === 'ring-sm' ? 30 : 36;
  const c = 2 * Math.PI * r;
  return `<div class="${cls}">
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6366f1"/><stop offset="1" stop-color="#06b6d4"/></linearGradient></defs>
      <circle class="track" cx="${size / 2}" cy="${size / 2}" r="${r}"/>
      <circle class="bar" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="url(#${id})" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - value / 100)).toFixed(1)}"/>
    </svg><b>${value}%</b></div>`;
}

function taskTag(t) {
  const c = CAT[t.category] || { cls: '', icon: 'tag' };
  return `<span class="tag tag-${c.cls}">${Icon(c.icon, 12)}${esc(t.category)}</span>`;
}

// 知识图谱的只读视图：由 knowledge-graph 的数据自动整理，点节点打开文档
function graphEmbed(key, graph, nodes) {
  Graph.stage(key, { ...Graph.fromKg(nodes, graph), opts: { views: ['logic', 'mind'], legend: true, label: '全厂系统地图' } });
  return `<div data-graph="${key}"></div>`;
}

const Pages = {

  // ========== 首页 ==========
  async home() {
    document.title = 'EAP 业务大脑 · AI 学习平台';
    const u = Auth.get();
    const [prog, tasks, checks, nodes, cases, score, graph, docs] = await Promise.all([
      API.progress(u.id), API.listTasks(), API.listChecks(u.id), API.kgNodes(), API.kgCases(),
      API.quizScore(u.id), API.kgGraph(), API.listDocs()
    ]);
    const done = new Set(checks.map(c => c.task_id));
    const next = tasks.find(t => !done.has(t.id));
    const openQs = [];
    nodes.forEach(n => (n.questions || []).forEach(q => openQs.push({ n, q })));
    const byPhase = {};
    tasks.forEach(t => (byPhase[t.phase] = byPhase[t.phase] || []).push(t));
    const curPhase = next ? next.phase : tasks[tasks.length - 1].phase;
    const curList = byPhase[curPhase] || [];
    const curDone = curList.filter(t => done.has(t.id)).length;

    const groups = [
      { title: '核心系统', desc: '你每天在维护的三个系统，先写清职责、上下游和已知消息。', list: nodes.filter(n => n.scope === 'core' && n.type !== 'protocol'), color: '', icon: 'target', h: '#/kb?group=core' },
      { title: '协议基础', desc: 'SECS/GEM 与 HSMS：机台和主机对话的规则，排障时先看这里。', list: nodes.filter(n => n.type === 'protocol'), color: 'cyan', icon: 'radio-tower', h: '#/kb?group=protocol' },
      { title: '上下游系统', desc: '出了工单会找到你头上的系统，先搞懂它们的边界。', list: nodes.filter(n => n.scope === 'adjacent'), color: 'violet', icon: 'link', h: '#/kb?group=adjacent' },
      { title: '外围系统', desc: '更远的系统，先知道它存在、什么时候会牵到你。', list: nodes.filter(n => n.scope === 'outer'), color: 'warn', icon: 'globe', h: '#/kb?group=outer' }
    ];
    const stat = (icon, color, value, label, h) => `
      <a class="stat" href="${h}">
        <span class="icon-tile ${color}">${Icon(icon, 20)}</span>
        <div><b>${value}</b><span>${label}</span></div>
      </a>`;
    const courses = docs.filter(d => d.group === 'AI 入门').slice(0, 4);

    return `
      <section class="hero">
        <div class="hero-bg" aria-hidden="true"></div>
        <div class="container hero-grid">
          <div>
            <span class="eyebrow"><span class="live"></span>${prog.currentWeek > 1 ? `路线进行到第 ${prog.currentWeek} 周` : '六个月进阶路线 · 业务与 AI 双轨并进'}</span>
            <h1>吃透你负责的系统，<br>把产线经验变成<br><span class="grad">AI 时代的护城河</span></h1>
            <p class="lead">${tasks.length} 个实战任务，每个都有过关标准和交付物。沿「EAP 业务深潜 + AI 工程真功夫」双轨走六个月，做出能引用你自己笔记回答问题的 AI 问答和排障工作台。</p>
            <div class="hero-actions">
              ${next ? `<a class="btn btn-primary" href="#/path?task=${next.id}">继续学习 ${Icon('arrow-right', 16)}</a>` : '<a class="btn btn-primary" href="#/kb">进入知识库</a>'}
              <a class="btn btn-secondary" href="#/course">从 AI 入门课开始</a>
            </div>
            <button class="hero-search" data-open-search="1">${Icon('search', 18)}<span>搜索知识节点、案例、任务、课程…</span><kbd>Ctrl K</kbd></button>
            <div class="hot"><span>试试搜索：</span>${Shell.HOT.map(w => `<button data-hot="${w}">${w}</button>`).join('')}</div>
          </div>
          <aside class="resume" aria-label="继续学习">
            <div class="resume-head">${ring(prog.percent, 'ring-home')}
              <div class="resume-nums">
                <span>已完成 <b>${prog.done}</b> / ${prog.total} 个任务</span>
                <span>当前在 <b>${esc(curPhase)}</b> · 第 ${prog.currentWeek} 周</span>
              </div>
            </div>
            <div class="resume-milestone">
              <div class="rm-top"><span>${esc(curPhase)} · ${esc((MS[curPhase] || {}).title || '')}</span><span>${curDone}/${curList.length}</span></div>
              <div class="progress thin"><i style="width:${pct(curDone, curList.length)}%"></i></div>
            </div>
            ${next ? `
            <div class="resume-task">
              <div class="label">接下来</div>
              <h3><a href="#/path?task=${next.id}">${esc(next.title)}</a></h3>
              <div class="tags">${taskTag(next)}<span class="tag">${Icon('clock', 12)}${next.estimated_min} 分钟</span><span class="tag">${DIFF[next.difficulty] || ''}</span></div>
              <div class="verify">${Icon('flag', 14)}<span>过关标准：${esc(next.verification)}</span></div>
              <div class="actions">
                <a class="btn btn-primary btn-sm" href="#/path?task=${next.id}">开始任务 ${Icon('arrow-right', 14)}</a>
                <button class="btn btn-secondary btn-sm" data-check-task="${next.id}" data-action="check">${Icon('check', 14)} 直接打卡</button>
              </div>
            </div>` : `
            <div class="resume-task">
              <div class="label">全部完成</div>
              <h3>${tasks.length} 个任务都打卡了</h3>
              <p class="doc-subtitle">去知识库把节点状态改成「已吃透」，再回头补几个真实案例。</p>
            </div>`}
          </aside>
        </div>
      </section>

      <div class="container">
        <section class="stats" aria-label="学习概况">
          ${stat('route', '', `${prog.percent}%`, `任务进度 · ${prog.done}/${prog.total} 已完成`, '#/path')}
          ${stat('help-circle', 'violet', openQs.length, '个待搞清的问题', '#/kb')}
          ${stat('alert-triangle', 'warn', cases.length, '个故障案例', '#/kb?view=cases')}
          ${stat('target', 'ok', `${score.accuracy}%`, `自检正确率 · 已答 ${score.total} 次`, '#/quiz')}
        </section>

        <section class="section">
          <div class="section-head">
            <h2><span class="icon-tile">${Icon('route', 18)}</span>六个月学习路线</h2>
            <a class="more" href="#/path">全部 ${tasks.length} 个任务 ${Icon('arrow-right', 15)}</a>
          </div>
          <div class="milestones">${Object.keys(byPhase).map(ph => this.msCard(ph, byPhase[ph], done)).join('')}</div>
        </section>

        <section class="section">
          <div class="section-head">
            <h2><span class="icon-tile cyan">${Icon('network', 18)}</span>业务知识图谱</h2>
            <a class="more" href="#/kb">进入知识库 ${Icon('arrow-right', 15)}</a>
          </div>
          <div class="bento">
            ${groups.map(g => `
              <a class="bento-card" href="${g.h}">
                <div class="bt"><span class="icon-tile ${g.color}">${Icon(g.icon, 20)}</span><span>${g.list.length} 个节点</span></div>
                <h3>${g.title}</h3>
                <p>${g.desc}</p>
                <div class="chips">${g.list.map(n => `<span class="chip">${esc(n.name.replace(/（.*$/, ''))}</span>`).join('') || '<span class="chip">暂无</span>'}</div>
              </a>`).join('')}
            <a class="bento-card wide" href="#/kb?view=cases">
              <div class="bt"><span class="icon-tile danger">${Icon('alert-triangle', 20)}</span><span>${cases.length} 个案例</span></div>
              <div><h3>排障案例库</h3><p>真实工单脱敏后的复盘：现象、时间线、排查过程、根因、对策。案例库是排障工作台的燃料。</p></div>
              <span class="bf">查看全部 ${Icon('arrow-right', 14)}</span>
            </a>
          </div>
        </section>

        <section class="section">
          <div class="section-head">
            <h2><span class="icon-tile cyan">${Icon('map', 18)}</span>全厂系统地图</h2>
            <a class="more" href="#/kb?view=graph">编辑图谱 ${Icon('arrow-right', 15)}</a>
          </div>
          ${graphEmbed('home-graph', graph, nodes)}
        </section>

        <section class="section split">
          <div>
            <div class="section-head"><h2><span class="icon-tile violet">${Icon('help-circle', 18)}</span>还没搞清的问题</h2><a class="more" href="#/kb">共 ${openQs.length} 个 ${Icon('arrow-right', 15)}</a></div>
            <div class="qlist">${openQs.slice(0, 6).map(x => `
              <a class="qitem" href="#/kb?node=${x.n.key}"><span class="qn">${esc(x.n.name.replace(/（.*$/, ''))}</span><span class="qt">${esc(x.q)}</span>${Icon('chevron-right', 15)}</a>`).join('')
              || '<div class="empty"><b>所有问题都搞清了</b><p>去上下游和外围系统继续补知识图谱。</p></div>'}
            </div>
          </div>
          <div>
            <div class="section-head"><h2><span class="icon-tile ok">${Icon('graduation-cap', 18)}</span>AI 入门课程</h2><a class="more" href="#/course">全部课程 ${Icon('arrow-right', 15)}</a></div>
            <div class="mini-list">${courses.map(d => `
              <a class="mini-card" href="#/course?doc=${encodeURIComponent(d.file)}">
                <span class="icon-tile sm ok">${Icon('book-open', 17)}</span>
                <div><b>${esc(d.title)}</b><span>${d.minutes} 分钟 · ${d.chapters} 个小节</span></div>${Icon('chevron-right', 15)}
              </a>`).join('')}
            </div>
          </div>
        </section>
      </div>`;
  },

  msCard(ph, list, done) {
    const d = list.filter(t => done.has(t.id)).length;
    const weeks = list.map(t => t.week);
    return `
      <a class="ms-card" href="#/path?ms=${encodeURIComponent(ph)}">
        <div class="ms-top"><span class="ms-badge">${esc(ph)}</span><span>${weeks.length > 1 ? `第 ${Math.min(...weeks)}–${Math.max(...weeks)} 周` : `第 ${weeks[0]} 周`}</span></div>
        <h3>${esc((MS[ph] || {}).title || ph)}</h3>
        <p>${esc((MS[ph] || {}).desc || '')}</p>
        <div class="out"><b>过关作品</b><br>${esc((MS[ph] || {}).output || '')}</div>
        <div class="ms-foot"><div class="progress thin"><i style="width:${pct(d, list.length)}%"></i></div><span>${d}/${list.length}</span></div>
      </a>`;
  },

  // ========== 学习路线 ==========
  async path() {
    const u = Auth.get();
    const taskId = parseInt(qs().get('task'), 10) || 0;
    const [tasks, checks] = await Promise.all([API.listTasks(), API.listChecks(u.id)]);
    if (taskId) return this.taskDetail(tasks, checks, taskId);
    document.title = '学习路线 · EAP 业务大脑';

    const done = new Set(checks.map(c => c.task_id));
    const phases = {};
    tasks.forEach(t => (phases[t.phase] = phases[t.phase] || []).push(t));
    const keys = Object.keys(phases);
    const totalMin = tasks.reduce((s, t) => s + (t.estimated_min || 0), 0);
    const p = pct(done.size, tasks.length);
    // 学习地图：里程碑 → 任务的思维导图，由任务数据自动生成
    Graph.stage('path-map', Graph.fromPath(tasks, checks, phases));

    return `
      <div class="container page page-enter">
        <div class="page-head">
          <h1><span class="icon-tile lg">${Icon('route', 26)}</span>学习路线</h1>
          <p>半年双轨：上班时贴着真实工作补业务知识，下班后用 C# 练 AI 工程能力。每个任务都写明了步骤、过关标准和交付物，做完才打卡。</p>
        </div>

        <div class="card overview">${ring(p, 'ring-path', 'ring-sm')}
          <div>
            <div class="bar-label"><span>总进度</span><span>已完成 ${done.size} / ${tasks.length} 个任务</span></div>
            <div class="progress"><i style="width:${p}%"></i></div>
            <div class="nums" style="margin-top:12px">
              <div><b>${keys.length}</b>个里程碑</div>
              <div><b>${Math.round(totalMin / 60)}</b>小时预计投入</div>
              <div><b>约 ${Math.round(totalMin / 60 / 24)}</b>小时 / 周</div>
            </div>
          </div>
        </div>

        <div class="path-layout">
          <nav class="path-rail" aria-label="里程碑">
            <div class="rail-title">里程碑</div>
            ${keys.map(k => `<a href="#/path?ms=${encodeURIComponent(k)}" data-ms="${esc(k)}"><b>${esc(k)}</b><span>${esc((MS[k] || {}).short || '')}</span><small>${phases[k].filter(t => done.has(t.id)).length}/${phases[k].length}</small></a>`).join('')}
          </nav>
          <div>${keys.map(k => this.milestoneBlock(k, phases[k], done)).join('')}</div>
        </div>

        <section class="section">
          <div class="section-head">
            <h2><span class="icon-tile cyan">${Icon('map', 18)}</span>六个月学习地图</h2>
            <span class="doc-subtitle">里程碑 × 任务 · 点任务直接打开</span>
          </div>
          <div data-graph="path-map"></div>
        </section>
      </div>`;
  },

  milestoneBlock(ph, list, done) {
    const d = list.filter(t => done.has(t.id)).length;
    const weeks = list.map(t => t.week);
    const minutes = list.reduce((s, t) => s + (t.estimated_min || 0), 0);
    return `
      <section class="milestone" id="ms-${esc(ph)}">
        <header class="ms-head">
          <span class="ms-badge">${esc(ph)}</span>
          <div>
            <h2>${esc((MS[ph] || {}).title || ph)}</h2>
            <div class="ms-sub">
              <span>${weeks.length > 1 ? `第 ${Math.min(...weeks)}–${Math.max(...weeks)} 周` : `第 ${weeks[0]} 周`}</span>
              <span>${list.length} 个任务 · 约 ${Math.round(minutes / 60)} 小时</span>
              <div class="progress thin"><i style="width:${pct(d, list.length)}%"></i></div>
              <span>${d}/${list.length} 已完成</span>
            </div>
          </div>
          <div class="out"><b>过关作品：</b>${esc((MS[ph] || {}).output || '')}</div>
        </header>
        <div class="task-grid">${list.map(t => this.taskCard(t, done.has(t.id))).join('')}</div>
      </section>`;
  },

  // 卡片整体可点（铺满的链接），右上角的打卡按钮浮在上层
  taskCard(t, done) {
    const c = CAT[t.category] || { cls: '', icon: 'tag' };
    return `
      <article class="task-card${done ? ' done' : ''}">
        <a class="tc-link" href="#/path?task=${t.id}" aria-labelledby="tt-${t.id}"></a>
        <div class="tc-top">
          <span class="tc-no">#${pad2(t.day)}</span><span class="tc-week">第 ${t.week} 周</span>
          <button class="tc-check" data-check-task="${t.id}" data-action="${done ? 'uncheck' : 'check'}" title="${done ? '撤销打卡' : '打卡完成'}" aria-label="${done ? '撤销打卡' : '打卡完成'}">${Icon('check', 14)}</button>
        </div>
        <h3 id="tt-${t.id}">${esc(t.title)}</h3>
        <p>${esc(t.objective)}</p>
        <div class="tc-meta">
          <span class="tag tag-${c.cls}">${Icon(c.icon, 12)}${esc(t.category)}</span>
          <span class="meta">${Icon('clock', 13)}${t.estimated_min} 分钟</span>
          <span class="meta">${DIFF[t.difficulty] || ''}</span>
        </div>
      </article>`;
  },

  taskDetail(tasks, checks, id) {
    const task = tasks.find(t => t.id === id);
    document.title = (task ? task.title + ' · ' : '') + '学习路线 · EAP 业务大脑';
    if (!task) return `<div class="container page"><div class="empty"><b>没有找到这个任务</b><p>它可能已经被调整，回到学习路线重新选一个。</p><a class="btn btn-secondary btn-sm" href="#/path" style="margin-top:8px">返回学习路线</a></div></div>`;
    const done = checks.find(c => c.task_id === task.id);
    const idx = tasks.findIndex(t => t.id === task.id);
    const prev = tasks[idx - 1], next = tasks[idx + 1];
    const siblings = tasks.filter(t => t.phase === task.phase);
    const doneSet = new Set(checks.map(c => c.task_id));
    const resCat = { 'C# AI': 'C# AI', 'EAP业务': 'EAP 协议', '平台': 'C# AI', '管理': 'MCP' }[task.category] || '';
    const quizCat = { 'C# AI': 'AI 工程', 'EAP业务': 'SECS/GEM', '平台': 'AI 工程', '管理': 'CIM 业务' }[task.category] || '';
    const help = [
      { icon: 'book-open', t: '查知识库', s: '系统职责、消息含义和相关案例', h: '#/kb' },
      { icon: 'library', t: '相关资源', s: `${resCat || ''} 文档与教程`.trim(), h: '#/res' + (resCat ? '?cat=' + encodeURIComponent(resCat) : '') },
      { icon: 'help-circle', t: '做几道自检题', s: `${quizCat || ''} · 检验一下理解`.replace(/^ · /, ''), h: '#/quiz' + (quizCat ? '?cat=' + encodeURIComponent(quizCat) : '') }
    ];

    const main = `
      <nav class="breadcrumb" aria-label="面包屑">
        <a href="#/home">首页</a><span class="sep">/</span><a href="#/path">学习路线</a><span class="sep">/</span>
        <a href="#/path?ms=${encodeURIComponent(task.phase)}">${esc(task.phase)} ${esc((MS[task.phase] || {}).short || '')}</a><span class="sep">/</span><span>任务 #${task.day}</span>
      </nav>
      <div class="doc-meta">
        <span class="tag tag-brand">${esc(task.phase)} · 第 ${task.week} 周</span>${taskTag(task)}
        <span class="tag">${Icon('clock', 12)}${task.estimated_min} 分钟</span><span class="tag">${DIFF[task.difficulty] || ''}</span>
        ${done ? '<span class="tag tag-ok">已打卡</span>' : ''}
      </div>
      <h1>${esc(task.title)}</h1>
      <p class="doc-subtitle">${esc(task.objective)}</p>

      <div class="md">
        <h2 id="sec-steps">如何完成</h2>
        <ol class="stepper">${task.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
        <div class="callout-grid" id="sec-criteria">
          <div class="callout"><span class="icon-tile ok">${Icon('flag', 18)}</span><div><b>过关标准</b><p>${esc(task.verification)}</p></div></div>
          <div class="callout"><span class="icon-tile warn">${Icon('box', 18)}</span><div><b>交付物</b><p>${esc(task.deliverable || '无')}</p></div></div>
        </div>

        <div class="checkin${done ? ' done' : ''}" id="sec-checkin">
          <h2>${Icon(done ? 'check-circle' : 'pen', 18)} ${done ? '这个任务已打卡' : '完成了？记录一下'}</h2>
          <p>写一句心得：做了什么、对产线有什么价值。这些记录会沉淀成你的证据库。</p>
          <label for="reflectText">心得 / 证据</label>
          <textarea id="reflectText" rows="4" placeholder="例：把 EC 到 RCMS 的配方下载消息追了一遍，确认版本校验发生在下载之前。">${esc(done ? done.reflection : '')}</textarea>
          <div class="actions">
            ${done ? `
              <button class="btn btn-primary btn-sm" data-check-task="${task.id}" data-action="update">更新打卡</button>
              <button class="btn btn-secondary btn-sm" data-check-task="${task.id}" data-action="uncheck">撤销打卡</button>` : `
              <button class="btn btn-success" data-check-task="${task.id}" data-action="check">${Icon('check', 16)} 完成打卡</button>`}
            <a class="btn btn-secondary btn-sm" href="#/me?tab=notes&task=${task.id}">写篇笔记</a>
          </div>
        </div>

        <h2 id="sec-help">需要帮助？</h2>
        <div class="help">${help.map(h => `<a href="${h.h}"><b>${Icon(h.icon, 16)}${h.t}</b><span>${esc(h.s)}</span></a>`).join('')}</div>
      </div>

      <div class="doc-pager">
        ${prev ? `<a href="#/path?task=${prev.id}"><small>${Icon('arrow-left', 13)}上一个任务</small><b>${esc(prev.title)}</b></a>` : '<span></span>'}
        ${next ? `<a class="next" href="#/path?task=${next.id}"><small>下一个任务${Icon('arrow-right', 13)}</small><b>${esc(next.title)}</b></a>` : '<span></span>'}
      </div>`;

    const toc = [
      { id: 'sec-steps', text: '如何完成', lvl: 2 },
      { id: 'sec-criteria', text: '过关标准与交付物', lvl: 2 },
      { id: 'sec-checkin', text: '记录进度', lvl: 2 },
      { id: 'sec-help', text: '需要帮助', lvl: 2 }
    ];
    return `<div class="container">
      <div class="doc has-toc">
        <nav class="doc-side" aria-label="本里程碑的任务">
          <div class="sec">${esc(task.phase)} · ${siblings.length} 个任务</div>
          ${siblings.map(t => `<a href="#/path?task=${t.id}" class="${t.id === task.id ? 'active' : ''}">
            <span>#${t.day} ${esc(t.title)}</span>${doneSet.has(t.id) ? `<span class="st" title="已打卡">${Icon('check', 13)}</span>` : ''}</a>`).join('')}
        </nav>
        <article class="doc-body">${main}</article>
        <aside class="doc-toc" aria-label="本页目录">
          <div class="tt">本页目录</div>
          ${toc.map(t => `<a href="#${t.id}" data-scroll="${t.id}">${t.text}</a>`).join('')}
        </aside>
      </div>
    </div>`;
  },

  // ========== 资源 ==========
  async res() {
    document.title = '资源库 · EAP 业务大脑';
    const [all, slides] = await Promise.all([API.listResources(), API.listSlides().catch(() => [])]);
    this._res = all;
    const cats = {};
    all.forEach(r => (cats[r.category] = cats[r.category] || []).push(r));
    const order = ['C# AI', 'EAP 协议', 'MCP', 'AI 工具', '鱼皮开源'].filter(c => cats[c]).concat(Object.keys(cats).filter(c => !['C# AI', 'EAP 协议', 'MCP', 'AI 工具', '鱼皮开源'].includes(c)));
    const icons = { 'C# AI': { icon: 'code', cls: 'violet' }, 'EAP 协议': { icon: 'radio-tower', cls: 'cyan' }, 'MCP': { icon: 'puzzle', cls: '' }, 'AI 工具': { icon: 'zap', cls: 'warn' }, '鱼皮开源': { icon: 'star', cls: 'ok' } };
    const look = c => icons[c] || { icon: 'tag', cls: '' };
    const initCat = qs().get('cat') || '';
    const initQ = qs().get('q') || '';

    const card = r => {
      const l = look(r.category);
      return `
        <a class="res-card" href="${esc(r.url)}" target="_blank" rel="noopener" data-cat="${esc(r.category)}" data-text="${esc((r.title + ' ' + (r.description || '') + ' ' + (r.tags || []).join(' ')).toLowerCase())}">
          <div class="rh"><span class="icon-tile sm ${l.cls}">${Icon(l.icon, 17)}</span><h3>${esc(r.title)}</h3></div>
          <p>${esc(r.description || '')}</p>
          <div class="rf">
            <span class="tag tag-${l.cls}">${Icon(l.icon, 12)}${esc(r.category)}</span>
            ${(r.tags || []).slice(0, 3).map(t => `<span class="tag">${esc(t)}</span>`).join('')}
            <span>${r.language === 'en' ? 'EN' : '中文'}${r.author ? ' · ' + esc(r.author) : ''}</span>
            <span class="go">打开 ${Icon('arrow-up-right', 13)}</span>
          </div>
        </a>`;
    };

    return `
      <div class="container page page-enter">
        <div class="page-head">
          <h1><span class="icon-tile lg">${Icon('library', 26)}</span>资源库</h1>
          <p>C# AI 技术栈、EAP 协议与架构参考。查字典用：学到哪一步，回来找对应的文档。</p>
        </div>
        <div class="toolbar">
          <div class="pills" id="resPills">
            <button class="pill${initCat ? '' : ' active'}" data-res-cat="">全部<b>${all.length}</b></button>
            ${order.map(c => `<button class="pill${initCat === c ? ' active' : ''}" data-res-cat="${esc(c)}">${Icon(look(c).icon, 13)}${esc(c)}<b>${cats[c].length}</b></button>`).join('')}
          </div>
          <label class="search-box">${Icon('search', 16)}<input id="resSearch" value="${esc(initQ)}" placeholder="在资源里筛选…" aria-label="在资源里筛选"></label>
        </div>
        <p class="doc-subtitle" id="resCount" style="margin:-8px 0 14px" aria-live="polite"></p>
        <div class="res-grid" id="resGrid">${all.map(card).join('')}</div>
        <div class="empty" id="resEmpty" hidden><b>没有匹配的资源</b><p>换个关键词，或者点「全部」看看完整清单。</p></div>

        <section class="section">
          <div class="section-head"><h2><span class="icon-tile ok">${Icon('graduation-cap', 18)}</span>课件与分享</h2><span class="doc-subtitle">在新窗口打开</span></div>
          <div class="res-grid">${slides.map(s => `
            <a class="res-card" href="${esc(s.url)}" target="_blank" rel="noopener">
              <div class="rh"><span class="icon-tile sm ok">${Icon('play', 17)}</span><h3>${esc(s.title)}</h3></div>
              <p>${esc(s.desc)}</p>
              <div class="rf"><span class="tag">${Icon('clock', 12)}约 ${s.minutes} 分钟</span><span class="go">打开 ${Icon('arrow-up-right', 13)}</span></div>
            </a>`).join('')}
          </div>
        </section>
      </div>`;
  },

  // 按分类和关键词筛选资源卡片
  filterRes(cat, q) {
    const cards = [...document.querySelectorAll('#resGrid .res-card')];
    const query = (q || '').trim().toLowerCase();
    let shown = 0;
    cards.forEach(c => {
      const ok = (!cat || c.dataset.cat === cat) && (!query || c.dataset.text.includes(query));
      c.hidden = !ok;
      if (ok) shown++;
    });
    document.getElementById('resEmpty').hidden = shown > 0;
    const count = document.getElementById('resCount');
    if (count) count.textContent = shown === cards.length ? `共 ${shown} 条资源` : `筛选出 ${shown} 条资源`;
  },

  // ========== 自检 ==========
  answeredState() {
    const u = Auth.get();
    try { return JSON.parse(localStorage.getItem('quiz-state-' + u.id) || '{}'); } catch (e) { return {}; }
  },

  async quiz() {
    document.title = '自检 · EAP 业务大脑';
    const u = Auth.get();
    const [score, all] = await Promise.all([API.quizScore(u.id), API.listQuiz()]);
    all.sort((a, b) => a.id - b.id);   // 接口随机返回,这里按编号排稳定
    this._quiz = all;
    const state = this.answeredState();
    const cat = qs().get('cat') || '';
    const cats = [...new Set(all.map(q => q.category))];
    const covered = all.filter(q => state[q.id] !== undefined).length;
    const questions = cat ? all.filter(q => q.category === cat) : all;

    return `
      <div class="container page page-enter">
        <div class="page-head">
          <h1><span class="icon-tile lg ok">${Icon('clipboard-check', 26)}</span>自检</h1>
          <p>用真实场景检验理解：选完立刻看到答案和解析。答错不扣分，关键是把「为什么」弄明白。</p>
        </div>

        <div class="card quiz-summary" id="quizSummary">${this.quizSummary(score, covered, all.length)}</div>

        <div class="toolbar">
          <div class="pills">
            <a class="pill${cat ? '' : ' active'}" href="#/quiz">全部<b>${all.length}</b></a>
            ${cats.map(c => `<a class="pill${cat === c ? ' active' : ''}" href="#/quiz?cat=${encodeURIComponent(c)}">${esc(c)}<b>${all.filter(q => q.category === c).length}</b></a>`).join('')}
          </div>
          <button class="btn btn-secondary btn-sm" data-quiz-reset="1" style="margin-left:auto" ${covered ? '' : 'disabled'}>${Icon('rotate-ccw', 14)} 清空本机答题记录</button>
        </div>

        <div class="quiz-list">
          ${questions.map((q, i) => `<div class="card quiz-card" data-qid="${q.id}">${this.questionBody(q, i, state[q.id])}</div>`).join('')}
          ${questions.length ? '' : '<div class="empty"><b>这个分类下还没有题目</b></div>'}
        </div>
      </div>`;
  },

  quizSummary(score, covered, total) {
    return `${ring(total ? pct(covered, total) : 0, 'ring-quiz', 'ring-sm')}
      <div>
        <div class="bar-label"><span>已覆盖 <b>${covered}</b> / ${total} 道题</span><span>累计答对 ${score.right} 次</span></div>
        <div class="quiz-nums">
          <div><b>${score.total}</b><span>作答次数</span></div>
          <div><b>${score.right}</b><span>答对次数</span></div>
          <div><b>${score.accuracy}%</b><span>正确率</span></div>
        </div>
      </div>`;
  },

  questionBody(q, idx, my) {
    const letters = 'ABCD';
    return `
      <div class="quiz-q"><span class="qno">${idx + 1}</span><span>${esc(q.question)}</span><span class="tag">${esc(q.category)}</span></div>
      <div class="quiz-options">
        ${q.options.map((opt, oi) => {
          let cls = '';
          if (my !== undefined) {
            if (oi === my.right_answer) cls = 'correct';
            else if (oi === my.selected) cls = 'wrong';
            else cls = 'dim';
          }
          return `<button class="quiz-option ${cls}" data-quiz-question="${q.id}" data-quiz-choice="${oi}"${my !== undefined ? ' disabled' : ''}>
            <span class="letter">${letters[oi] || oi + 1}</span><span>${esc(opt)}</span></button>`;
        }).join('')}
      </div>
      ${my !== undefined ? `
        <div class="quiz-explain"><b>${my.correct ? '答对了' : '再想想'} · 正确答案 ${letters[my.right_answer]}</b><br>${esc(my.explanation || '')}</div>` : ''}`;
  },

  // 答题后只刷新这道题和顶部统计,不整页重绘(避免跳回顶部)
  async showAnswer(qid) {
    const u = Auth.get();
    const card = document.querySelector(`.quiz-card[data-qid="${qid}"]`);
    const state = this.answeredState();
    if (card) {
      const idx = [...document.querySelectorAll('.quiz-card')].indexOf(card);
      card.innerHTML = this.questionBody(this._quiz.find(q => q.id === qid), idx, state[qid]);
    }
    const score = await API.quizScore(u.id);
    const summary = document.getElementById('quizSummary');
    if (summary) summary.innerHTML = this.quizSummary(score, this._quiz.filter(q => state[q.id] !== undefined).length, this._quiz.length);
    const reset = document.querySelector('[data-quiz-reset]');
    if (reset) reset.disabled = false;
  },

  // ========== 我的 ==========
  async me() {
    document.title = '我的 · EAP 业务大脑';
    const u = Auth.get();
    const tab = qs().get('tab') || 'notes';
    const [prog, notes, score] = await Promise.all([API.progress(u.id), API.listNotes(u.id), API.quizScore(u.id)]);
    const body = tab === 'stats' ? await this.statsTab(u, prog) : await this.notesTab(u, notes);
    const tabs = [['notes', '笔记', 'notebook'], ['stats', '进度', 'bar-chart']];
    return `
      <div class="container page page-enter">
        <div class="card profile">
          <span class="avatar">${esc(u.avatar || '🦊')}</span>
          <div>
            <h2>${esc(u.display_name || u.username)}</h2>
            <p>打卡和笔记只保存在本机的档案里</p>
          </div>
          <button class="btn btn-secondary btn-sm" data-open-profile="1">${Icon('pen', 14)} 编辑资料 / 切换档案</button>
          <div class="profile-stats">
            <div><b>${prog.done}</b><span>完成任务</span></div>
            <div><b>${notes.length}</b><span>篇笔记</span></div>
            <div><b>${score.accuracy}%</b><span>自检正确率</span></div>
          </div>
        </div>
        <nav class="tabs" aria-label="个人内容">
          ${tabs.map(([k, label, icon]) => `<a href="#/me?tab=${k}" class="${tab === k ? 'active' : ''}">${Icon(icon, 15)}${label}</a>`).join('')}
        </nav>
        ${body}
      </div>`;
  },

  async notesTab(u, notes) {
    const noteId = parseInt(qs().get('note'), 10) || 0;
    const editing = notes.find(n => n.id === noteId) || null;
    const tasks = await API.listTasks();
    const preTask = editing ? editing.related_task_id : (parseInt(qs().get('task'), 10) || '');
    return `
      <div class="notes-layout">
        <div>
          ${notes.length ? notes.map(n => {
            const linked = n.related_task_id ? tasks.find(t => t.id == n.related_task_id) : null;
            return `
              <div class="note-card${editing && editing.id === n.id ? ' active' : ''}" data-hash="#/me?tab=notes&note=${n.id}" role="button" tabindex="0">
                <div class="note-title">${esc(n.title)}</div>
                <div class="note-meta">
                  <span>${Icon('calendar', 13)} ${esc(n.updated_at)}</span>
                  ${linked ? `<span class="tag tag-brand">${Icon('link', 12)}${esc(linked.phase)} #${linked.day}</span>` : ''}
                  ${String(n.tags || '').split(',').map(t => t.trim()).filter(Boolean).map(t => `<span class="tag">${esc(t)}</span>`).join('')}
                </div>
                <div class="note-content">${esc(n.content)}</div>
              </div>`;
          }).join('') : `
            <div class="empty"><span class="icon-tile">${Icon('notebook', 22)}</span><b>还没有笔记</b><p>踩过的坑、看到的报文、想明白的流程，都值得记下来。右侧写第一篇。</p></div>`}
        </div>
        <div class="card note-editor">
          <h3>${editing ? '编辑笔记' : '新建笔记'}</h3>
          <label for="noteTitle">标题</label>
          <input id="noteTitle" maxlength="80" placeholder="例：HSMS 断线重连的真实行为" value="${esc(editing ? editing.title : '')}">
          <label for="noteTags">标签（逗号分隔）</label>
          <input id="noteTags" placeholder="SECS, 排障, 证据" value="${esc(editing ? editing.tags : '')}">
          <label for="noteTask">关联任务</label>
          <select id="noteTask"><option value="">不关联</option>
            ${tasks.map(t => `<option value="${t.id}"${editing && editing.related_task_id == t.id || (!editing && String(preTask) === String(t.id)) ? ' selected' : ''}>${esc(t.phase)} #${t.day} · ${esc(t.title)}</option>`).join('')}
          </select>
          <label for="noteContent">内容</label>
          <textarea id="noteContent" rows="9" placeholder="写下你的心得…">${esc(editing ? editing.content : '')}</textarea>
          <div class="actions">
            <button class="btn btn-primary btn-sm" data-note-action="${editing ? 'update' : 'create'}" data-note-id="${editing ? editing.id : ''}">${editing ? '保存修改' : '保存笔记'}</button>
            ${editing ? `<a class="btn btn-secondary btn-sm" href="#/me?tab=notes">取消</a>
                         <button class="btn btn-danger btn-sm" data-note-action="delete" data-note-id="${editing.id}">删除</button>` : ''}
          </div>
        </div>
      </div>`;
  },

  async statsTab(u, prog) {
    const checks = await API.listChecks(u.id);
    const tasks = await API.listTasks();
    const rhythm = [
      ['sun', '工作日上班 1h', '贴着真实工作追消息、问为什么、填知识图谱'],
      ['code', '工作日下班 1h', 'C# 代码实战，练习 AI 工程'],
      ['layers', '周六上午 3h', '平台开发，把学到的东西做成功能'],
      ['rotate-ccw', '周日晚上 2h', '复盘、整理笔记、更新进度、准备分享']
    ];
    return `
      <div class="phase-grid">
        ${prog.byPhase.map(p => `
          <div class="card phase-card">
            <h3><span class="ms-badge">${esc(p.phase)}</span>${esc((MS[p.phase] || {}).title || '')}</h3>
            <p>${p.done} / ${p.total} 个任务</p>
            <div class="progress"><i style="width:${pct(p.done, p.total)}%"></i></div>
            <div class="pl"><span>过关作品</span><span>${pct(p.done, p.total)}%</span></div>
            <p>${esc((MS[p.phase] || {}).output || '')}</p>
          </div>`).join('')}
      </div>

      <div class="card block">
        <h3>${Icon('calendar', 18)}每周节奏（约 15 小时）</h3>
        <div class="week-rhythm">${rhythm.map(([icon, b, s]) => `<div class="rhythm"><b>${Icon(icon, 16)}${b}</b><span>${s}</span></div>`).join('')}</div>
      </div>

      <div class="card block">
        <h3>${Icon('history', 18)}打卡记录（${checks.length}）</h3>
        ${checks.length ? `<div class="qlist">${checks.slice().sort((a, b) => (b.checked_at || '').localeCompare(a.checked_at || '')).slice(0, 12).map(c => {
          const t = tasks.find(x => x.id === c.task_id);
          return `<a class="qitem" href="#/path?task=${c.task_id}"><span class="qn">#${t ? t.day : c.task_id}</span>
            <div><div class="qt">${esc(t ? t.title : '任务 ' + c.task_id)}</div><div class="qs">${esc(c.reflection || '没有写心得')} · ${esc(c.checked_at || '')}</div></div>${Icon('chevron-right', 15)}</a>`;
        }).join('')}</div>` : '<p class="doc-subtitle">还没有打卡记录。去学习路线完成第一个任务吧。</p>'}
      </div>`;
  }
};
