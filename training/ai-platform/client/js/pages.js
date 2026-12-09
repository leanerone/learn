// ========== EAP 业务大脑 · 页面组件 ==========
// 每个 Page 函数返回 HTML 字符串,绑定交互在 router(app.js) 中统一处理

const Pages = {

  // ---------- 1. 总览 ----------
  dashboard: async function () {
    const u = Auth.get();
    if (!u) return '<p>请先登录</p>';
    const [prog, nodes, cases, score, visuals] = await Promise.all([
      API.progress(u.id), API.kgNodes(), API.kgCases(), API.quizScore(u.id), API.visuals()
    ]);
    const learnMapBlock = visuals.includes('learning-map.html') ? `
      <div class="card fade-in" style="margin-top:20px;animation-delay:.12s">
        <div class="visual-bar">
          <h3>🗺️ 六个月学习地图(交互图)</h3>
          <a class="btn-ghost" style="font-size:12px;padding:4px 12px" href="/visuals/learning-map.html?theme=dark" target="_blank" rel="noopener">新窗口打开 ↗</a>
        </div>
        <iframe class="visual-frame" src="/visuals/learning-map.html?theme=dark&embed=1" style="height:480px" title="六个月学习地图"></iframe>
      </div>` : '';
    const checks = await API.listChecks(u.id);
    const doneSet = new Set(checks.map(c => c.task_id));
    const tasks = await API.listTasks();
    const weekTasks = tasks.filter(t => t.week === prog.currentWeek);
    const nextTask = weekTasks.find(t => !doneSet.has(t.id)) || tasks.find(t => !doneSet.has(t.id));

    const msDesc = {
      'M1': '捡回 SECS/GEM + 拆低代码黑盒',
      'M2': '全厂数据流 + RAG 评测',
      'M3': '纵深 RCMS + Agent 排障',
      'M4-6': '辐射外围 + 生产级 + 影响力'
    };
    const mastered = nodes.filter(n => n.status === 'mastered').length;
    const learning = nodes.filter(n => n.status === 'learning').length;

    return `
      <h1 class="page-title">🧠 ${esc(u.display_name || u.username)} 的业务大脑</h1>
      <p class="page-sub">第 ${prog.currentWeek} 周 · 任务 ${prog.done}/${prog.total} (${prog.percent}%) · 图谱 ${mastered} 吃透 / ${learning} 在学 / ${nodes.length} 节点 · 案例 ${cases.length} 个</p>

      <div class="grid grid-2">
        <div class="card fade-in">
          <h3>🎯 当前焦点</h3>
          ${nextTask ? `
            <p style="margin:10px 0"><span class="tag purple">${esc(nextTask.phase)}</span>
               <span class="tag blue">${esc(nextTask.category)}</span>
               <span class="tag">⏱ ${nextTask.estimated_min} 分钟</span></p>
            <h4 style="font-size:16px;margin:8px 0">${esc(nextTask.title)}</h4>
            <p style="font-size:13px;color:var(--muted);margin-bottom:14px">${esc(nextTask.objective)}</p>
            <button class="btn-primary" data-goto-task="${nextTask.id}">开始任务 →</button>
          ` : '<p style="color:var(--muted);padding:20px 0">🎉 全部任务完成!</p>'}
        </div>
        <div class="card fade-in" style="animation-delay:.05s">
          <h3>📊 状态速览</h3>
          <div style="display:flex;gap:24px;margin-top:14px;flex-wrap:wrap">
            <div><span style="color:var(--muted);font-size:13px">任务进度</span><h2 style="color:var(--acc)">${prog.percent}%</h2></div>
            <div><span style="color:var(--muted);font-size:13px">自检正确率</span><h2 style="color:var(--orange)">${score.accuracy}%</h2></div>
            <div><span style="color:var(--muted);font-size:13px">故障案例</span><h2 style="color:var(--green)">${cases.length}</h2></div>
          </div>
          <div style="margin-top:14px;display:flex;gap:10px;flex-wrap:wrap">
            <button class="btn-ghost" data-goto="kg">🕸️ 填知识图谱</button>
            <button class="btn-ghost" data-goto="quiz">✅ 自检</button>
          </div>
        </div>
      </div>

      <div class="card fade-in" style="margin-top:20px;animation-delay:.1s">
        <h3>🗺️ 六个月里程碑</h3>
        <div class="grid grid-4" style="margin-top:14px">
          ${prog.byPhase.map(p => {
            const pct = p.total ? Math.round(p.done / p.total * 100) : 0;
            return `
              <div style="background:var(--bg-soft,#f8fafc);border:1px solid var(--line);border-radius:8px;padding:14px">
                <b style="color:var(--acc)">${esc(p.phase)}</b>
                <p style="font-size:12px;color:var(--muted);margin:6px 0">${msDesc[p.phase] || ''}</p>
                <div class="progress"><div class="progress-bar" style="width:${pct}%"></div></div>
                <p style="font-size:12px;margin-top:6px">${p.done}/${p.total} · ${pct}%</p>
              </div>`;
          }).join('')}
        </div>
      </div>

      ${learnMapBlock}

      <div class="card fade-in" style="margin-top:20px;animation-delay:.15s">
        <h3>🔁 每周节奏</h3>
        <p style="font-size:13px;color:var(--muted);margin-top:8px;line-height:2">
          工作日上班 1h:贴真实工作填知识图谱 · 工作日下班 1h:C# 代码实战<br>
          周六上午 3h:平台开发 · 周日晚上 2h:复盘 + 更新看板 + 准备分享
        </p>
      </div>`;
  },

  // ---------- 2. 实战路线(任务列表 + 详情) ----------
  roadmap: async function () {
    const u = Auth.get();
    if (!u) return '<p>请先登录</p>';
    const qs = new URLSearchParams(location.hash.split('?')[1] || '');
    const taskId = parseInt(qs.get('task')) || 0;
    const [tasks, checks] = await Promise.all([API.listTasks(), API.listChecks(u.id)]);
    const doneSet = new Set(checks.map(c => c.task_id));

    if (taskId) {
      const task = tasks.find(t => t.id === taskId);
      if (!task) return '<div class="card"><h3>任务不存在</h3><button class="btn-ghost" data-goto="roadmap">返回路线</button></div>';
      const done = checks.find(c => c.task_id === task.id);
      const idx = tasks.findIndex(t => t.id === task.id);
      const prev = tasks[idx - 1], next = tasks[idx + 1];
      return `
        <h1 class="page-title">${esc(task.title)}</h1>
        <p class="page-sub">
          <span class="tag purple">${esc(task.phase)} · 第 ${task.week} 周</span>
          <span class="tag blue">${esc(task.category)}</span>
          <span class="tag">⏱ ${task.estimated_min} 分钟</span>
          <span class="tag ${task.difficulty === 'easy' ? 'green' : task.difficulty === 'medium' ? 'orange' : 'pink'}">${esc(task.difficulty)}</span>
        </p>
        <div class="card fade-in"><h3>🎯 目标</h3><p style="margin-top:8px;font-size:15px">${esc(task.objective)}</p></div>
        <div class="card fade-in" style="animation-delay:.05s"><h3>📝 步骤</h3>
          <ol style="margin-top:10px;line-height:1.9">${task.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>
        <div class="card fade-in" style="animation-delay:.1s"><h3>✅ 过关标准</h3>
          <p style="background:rgba(52,211,153,.08);border-left:3px solid var(--green);padding:12px;border-radius:6px;margin-top:10px;font-size:14px;color:var(--green)">${esc(task.verification)}</p></div>
        <div class="card fade-in" style="animation-delay:.15s"><h3>📦 交付物</h3>
          <p style="background:rgba(251,191,36,.08);border-left:3px solid var(--orange);padding:12px;border-radius:6px;margin-top:10px;font-size:14px;color:var(--orange)">${esc(task.deliverable)}</p></div>
        <div class="card fade-in" style="animation-delay:.2s">
          <h3>${done ? '✅ 已打卡' : '👆 完成了?'}</h3>
          <div style="margin-top:14px">
            <label>心得 / 证据(做了什么 / 产线价值 / 晋升材料一句话)</label>
            <textarea id="reflectText" placeholder="这条心得会沉淀为你的证据库">${esc(done ? done.reflection : '')}</textarea>
          </div>
          <div style="margin-top:14px;display:flex;gap:10px;flex-wrap:wrap">
            ${done ? `
              <button class="btn-ghost" data-check-task="${task.id}" data-action="uncheck">撤销打卡</button>
              <button class="btn-primary" data-check-task="${task.id}" data-action="update">更新打卡</button>
            ` : `
              <button class="btn-success" data-check-task="${task.id}" data-action="check">✓ 完成打卡</button>
              <button class="btn-ghost" data-goto="notes">📝 记笔记</button>
            `}
          </div>
        </div>
        <div style="display:flex;justify-content:space-between;margin-top:24px;gap:10px">
          ${prev ? `<button class="btn-ghost" data-goto-task="${prev.id}">← ${esc(prev.title)}</button>` : '<button class="btn-ghost" data-goto="roadmap">← 返回路线</button>'}
          ${next ? `<button class="btn-primary" data-goto-task="${next.id}">${esc(next.title)} →</button>` : ''}
        </div>`;
    }

    // 列表:按里程碑分组
    const phases = {};
    tasks.forEach(t => { (phases[t.phase] = phases[t.phase] || []).push(t); });
    const msDesc = { 'M1': '捡回 SECS/GEM + 拆低代码黑盒', 'M2': '全厂数据流 + RAG 评测', 'M3': '纵深 RCMS + Agent 排障', 'M4-6': '辐射外围 + 生产级 + 影响力' };

    return `
      <h1 class="page-title">🛠️ 实战路线</h1>
      <p class="page-sub">六个月 · ${tasks.length} 个任务 · 已完成 ${doneSet.size} · 每个任务都有过关标准和交付物</p>
      ${Object.keys(phases).map(ph => {
        const list = phases[ph];
        const doneCount = list.filter(t => doneSet.has(t.id)).length;
        const pct = Math.round(doneCount / list.length * 100);
        return `
          <div class="card fade-in" style="margin-bottom:20px">
            <h3>${esc(ph)} · ${msDesc[ph] || ''}</h3>
            <p style="font-size:13px;color:var(--muted);margin:6px 0 10px">${doneCount}/${list.length} 完成</p>
            <div class="progress" style="margin-bottom:14px"><div class="progress-bar" style="width:${pct}%"></div></div>
            <table>
              <thead><tr><th>#</th><th>任务</th><th>分类</th><th>周</th><th>时长</th><th>状态</th><th></th></tr></thead>
              <tbody>
                ${list.map(t => `
                  <tr>
                    <td><b>${t.day}</b></td>
                    <td>${esc(t.title)}</td>
                    <td><span class="tag blue">${esc(t.category)}</span></td>
                    <td>W${t.week}</td>
                    <td>${t.estimated_min}m</td>
                    <td>${doneSet.has(t.id) ? '<span class="tag green">✓</span>' : '<span class="tag">未开始</span>'}</td>
                    <td><button class="btn-ghost" style="font-size:12px;padding:4px 10px" data-goto-task="${t.id}">查看</button></td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>`;
      }).join('')}`;
  },

  // ---------- 3. 资源中心 ----------
  resources: async function () {
    const all = await API.listResources();
    const cats = {};
    all.forEach(r => { (cats[r.category] = cats[r.category] || []).push(r); });
    const order = ['C# AI', 'EAP 协议', 'MCP', 'AI 工具', '鱼皮开源'];
    const icons = { 'C# AI': '🔷', 'EAP 协议': '📡', 'MCP': '🔌', 'AI 工具': '⚡', '鱼皮开源': '🐟' };

    const archives = [
      { title: 'EAP AI 工作流主课(入门期)', url: '/courses/eap-ai-lecture', desc: '39 页启蒙课件,给新人扫盲用' },
      { title: 'AI 工具实战教程(入门期)', url: '/courses/ai-tools-tutorial', desc: 'MCP/Skill/Agent 安装配置实操' },
      { title: 'AI 编程工具分享(入门期)', url: '/courses/ai-coding-share/', desc: '45 分钟专题 + 讲师手册' },
      { title: 'EAP/CIM × AI 调研报告', url: '/archive/eap-cim-ai-report.html', desc: '标准/架构/厂商生态/晶圆厂 AI 案例' },
      { title: '入门版职业路线(v1,已归档)', url: '/archive/eap-engineer-career-roadmap.html', desc: '被 v2 业务大脑路线取代' },
      { title: 'AI 知识体系 6 层架构(入门期)', url: '/archive/AI-Knowledge-System.md', desc: '概念速查仍有用' }
    ];

    return `
      <h1 class="page-title">📚 资源中心</h1>
      <p class="page-sub">主线 C# AI 栈 + EAP 协议 + 架构参考 · 入门资料已归档</p>
      ${order.filter(c => cats[c]).map(c => this._resourceGroup(`${icons[c] || '📁'} ${c}`, cats[c])).join('')}
      <div class="card fade-in" style="margin-top:20px">
        <h3>🗄️ 归档资料(入门期,给新人用)</h3>
        <div class="grid grid-2" style="margin-top:14px">
          ${archives.map(a => `
            <div style="background:var(--bg-soft,#f8fafc);border:1px solid var(--line);border-radius:8px;padding:14px">
              <h4 style="margin-bottom:6px">${esc(a.title)}</h4>
              <p style="font-size:13px;color:var(--muted);margin-bottom:8px">${esc(a.desc)}</p>
              <a href="${esc(a.url)}" target="_blank" rel="noopener">打开 →</a>
            </div>`).join('')}
        </div>
      </div>`;
  },

  _resourceGroup: function (title, list) {
    if (!list || !list.length) return '';
    return `
      <div class="card fade-in" style="margin-bottom:16px">
        <h3>${title}</h3>
        <div class="grid grid-2" style="margin-top:14px">
          ${list.map(r => `
            <div style="background:var(--bg-soft);border:1px solid var(--line);border-radius:8px;padding:14px">
              <h4 style="color:var(--acc);margin-bottom:6px">${esc(r.title)}</h4>
              <p style="font-size:13px;color:var(--muted);margin-bottom:8px">${esc(r.description)}</p>
              <p style="font-size:12px;color:var(--muted)">${r.url ? '<a href="' + esc(r.url) + '" target="_blank" rel="noopener">🔗 打开</a>' : ''}</p>
              ${r.tags && r.tags.length ? `<div style="margin-top:8px">${r.tags.map(t => `<span class="tag" style="margin-right:4px">${esc(t)}</span>`).join('')}</div>` : ''}
            </div>`).join('')}
        </div>
      </div>`;
  },

  // ---------- 4. 笔记 ----------
  notes: async function () {
    const u = Auth.get();
    if (!u) return '<p>请先登录</p>';
    const notes = await API.listNotes(u.id);
    const editId = new URLSearchParams(location.hash.split('?')[1] || '').get('edit');
    const editing = editId ? notes.find(n => n.id == editId) : null;
    const tasks = await API.listTasks();

    return `
      <h1 class="page-title">📝 学习笔记</h1>
      <p class="page-sub">记录踩坑、收获、证据 · 共 ${notes.length} 篇</p>
      <div class="grid grid-2" style="gap:24px">
        <div class="card fade-in">
          <h3>${editing ? '✏️ 编辑笔记' : '➕ 新建笔记'}</h3>
          <div style="margin-top:14px"><label>标题</label>
            <input id="noteTitle" placeholder="例:HSMS 断线重连的真实行为" value="${esc(editing ? editing.title : '')}"></div>
          <div style="margin-top:10px"><label>标签 (逗号分隔)</label>
            <input id="noteTags" placeholder="SECS,排障,证据" value="${esc(editing ? editing.tags : '')}"></div>
          <div style="margin-top:10px"><label>关联任务 (可选)</label>
            <select id="noteTask"><option value="">无</option>
              ${tasks.map(t => `<option value="${t.id}" ${editing && editing.related_task_id == t.id ? 'selected' : ''}>${esc(t.phase)} #${t.day} · ${esc(t.title)}</option>`).join('')}
            </select></div>
          <div style="margin-top:10px"><label>内容 (支持 Markdown)</label>
            <textarea id="noteContent" style="min-height:200px" placeholder="写下你的心得...">${esc(editing ? editing.content : '')}</textarea></div>
          <div style="margin-top:14px;display:flex;gap:10px">
            <button class="btn-primary" data-note-action="${editing ? 'update' : 'create'}" data-note-id="${editing ? editing.id : ''}">${editing ? '保存修改' : '✓ 保存笔记'}</button>
            ${editing ? '<button class="btn-ghost" data-goto="notes">取消</button>' : ''}
          </div>
        </div>
        <div class="fade-in" style="animation-delay:.05s">
          <h3 style="margin-bottom:14px">📚 我的笔记 (${notes.length})</h3>
          ${notes.length === 0 ? '<div class="card" style="text-align:center;color:var(--muted)">还没有笔记,先在左边写第一篇吧~</div>' :
            notes.map(n => {
              const linkedTask = n.related_task_id ? tasks.find(t => t.id == n.related_task_id) : null;
              return `
                <div class="note-card">
                  <div class="note-title">${esc(n.title)}</div>
                  <div class="note-meta">
                    <span>📅 ${esc(n.updated_at)}</span>
                    ${linkedTask ? `<span>🔗 ${esc(linkedTask.phase)} #${linkedTask.day}</span>` : ''}
                    ${n.tags ? n.tags.split(',').map(t => `<span class="tag" style="font-size:10px">${esc(t.trim())}</span>`).join('') : ''}
                  </div>
                  <div class="note-content">${esc(n.content)}</div>
                  <div style="display:flex;gap:8px;margin-top:10px">
                    <button class="btn-ghost" style="font-size:12px;padding:4px 10px" data-goto="notes?edit=${n.id}">编辑</button>
                    <button class="btn-danger" data-note-action="delete" data-note-id="${n.id}">删除</button>
                  </div>
                </div>`;
            }).join('')}
        </div>
      </div>`;
  },

  // ---------- 5. 自检 ----------
  quiz: async function () {
    const u = Auth.get();
    if (!u) return '<p>请先登录</p>';
    const score = await API.quizScore(u.id);
    const questions = await API.listQuiz();
    const answeredRaw = localStorage.getItem('quiz-state-' + u.id);
    const answered = answeredRaw ? JSON.parse(answeredRaw) : {};

    return `
      <h1 class="page-title">✅ 自检题</h1>
      <p class="page-sub">SECS/GEM · CIM 业务 · AI 工程 · 正确率 ${score.accuracy}% (${score.right}/${score.total})</p>
      <div class="card fade-in" style="margin-bottom:20px;background:linear-gradient(135deg,rgba(122,162,255,.1),rgba(157,123,255,.1))">
        <h3>📊 你的成绩</h3>
        <div style="display:flex;gap:24px;margin-top:14px;flex-wrap:wrap">
          <div><span style="color:var(--muted)">已答题</span><h2 style="color:var(--acc)">${score.total}</h2></div>
          <div><span style="color:var(--muted)">答对</span><h2 style="color:var(--green)">${score.right}</h2></div>
          <div><span style="color:var(--muted)">正确率</span><h2 style="color:var(--orange)">${score.accuracy}%</h2></div>
        </div>
      </div>
      ${questions.map((q, idx) => {
        const myAnswer = answered[q.id];
        const showResult = myAnswer !== undefined;
        return `
          <div class="quiz-card fade-in" data-quiz-id="${q.id}" style="animation-delay:${idx * 0.03}s">
            <div class="quiz-q">
              <span class="qno">${idx + 1}</span>
              <span>${esc(q.question)}</span>
              <span class="tag" style="margin-left:auto">${esc(q.category)}</span>
            </div>
            <div class="quiz-options">
              ${q.options.map((opt, oi) => {
                let cls = '';
                if (showResult) {
                  if (oi === myAnswer.right_answer) cls = 'correct';
                  else if (oi === myAnswer.selected) cls = 'wrong';
                }
                return `<div class="quiz-option ${cls}" data-quiz-question="${q.id}" data-quiz-choice="${oi}">${esc(opt)}</div>`;
              }).join('')}
            </div>
            ${showResult ? `
              <div class="quiz-explain">
                <b>${myAnswer.correct ? '✓ 正确' : '✗ 错误'}</b> · 正确答案: ${esc(q.options[myAnswer.right_answer])}
                <br><br>${esc(myAnswer.explanation)}
              </div>` : ''}
          </div>`;
      }).join('')}`;
  }
};