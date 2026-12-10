// ========== 路由 + 主应用 ==========

const App = {
  routes: { home: Pages.home, path: Pages.path, kb: KB.index, course: KB.course, res: Pages.res, quiz: Pages.quiz, me: Pages.me },
  // 这些对象提供页面函数内部用到的 this
  ctx: { kb: KB, course: KB },

  async init() {
    Shell.init();
    // 路由由 hash 驱动，浏览器自动恢复滚动位置会把页首挡住
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    await this.ensureUser();
    window.addEventListener('hashchange', () => this.render());
    this.bindGlobalEvents();
    await this.render();
  },

  // 首次进入自动建一个本地档案,不再用登录弹窗挡住内容;之后可在「我的」里改名或切换
  async ensureUser() {
    let u = Auth.get();
    if (u && !u.id) { Auth.clear(); u = null; }
    if (!u) {
      try {
        const users = await API.listUsers();
        // 这台电脑上只有一个档案时直接沿用它
        u = users.find(x => x.username === 'me') || (users.length === 1 ? users[0] : null);
        if (!u) {
          const r = await API.createUser({ username: 'me', display_name: '我', avatar: '🦊' });
          u = { id: r.id, username: 'me', display_name: '我', avatar: '🦊' };
        }
        Auth.set(u);
      } catch (e) {
        // 后端不可用时不建档,页面会显示加载出错
      }
    }
    if (u) this.updateBadge(u);
  },

  updateBadge(u) {
    const el = document.getElementById('userBadge');
    el.innerHTML = `<span class="user-avatar">${esc(u.avatar || '🦊')}</span><span class="user-name">${esc(u.display_name || u.username)}</span>`;
    el.setAttribute('aria-label', `个人资料：${u.display_name || u.username}`);
  },

  go(hash) {
    if (location.hash === hash) this.render();
    else location.hash = hash;
  },

  // keepScroll：操作后的重绘保持滚动位置
  async render(keepScroll) {
    const top = keepScroll ? window.scrollY : 0;
    const hash = location.hash.replace(/^#\/?/, '') || 'home';
    const routeKey = hash.split('?')[0] || 'home';
    const fn = this.routes[routeKey] || this.routes.home;

    document.querySelectorAll('#nav a, .drawer-panel a').forEach(a => a.classList.toggle('active', a.dataset.route === routeKey));
    Shell.closeDrawer();
    // 页面启用了平滑滚动，切页回顶要立即完成
    if (!keepScroll) window.scrollTo({ top: 0, behavior: 'instant' });

    const app = document.getElementById('app');
    app.innerHTML = this.skeleton(routeKey);
    const q = qs();
    const editing = q.get('edit') === '1' || q.has('newcase');
    const reading = !editing && ((routeKey === 'course' && q.has('doc')) || (routeKey === 'kb' && (q.has('node') || q.has('case'))));
    try {
      app.innerHTML = await fn.call(this.ctx[routeKey] || Pages);
      Shell.afterRender(app, { reading });
      // 页面里的知识图谱（首页 / 学习路线 / 知识库）在页面画好后再挂载
      Graph.mountAll(app);
      // 路线页定位到指定里程碑
      if (routeKey === 'path' && q.has('ms')) {
        const el = document.getElementById('ms-' + q.get('ms'));
        if (el) el.scrollIntoView({ block: 'start' });
      }
      // 资源页按地址栏里的分类和关键词筛选
      if (routeKey === 'res') Pages.filterRes(q.get('cat') || '', q.get('q') || '');
    } catch (e) {
      app.innerHTML = `<div class="container page"><div class="card block" style="max-width:720px;margin:40px auto">
        <h2 style="color:var(--danger)">${Icon('alert-triangle', 18)} 页面加载出错</h2>
        <p style="margin-top:8px;color:var(--text-2)">${esc(e.message)}</p>
        <p style="margin-top:6px;color:var(--muted);font-size:14px">请确认服务已启动（npm start），然后刷新页面。</p></div></div>`;
      console.error(e);
    }
    // 内容渲染完成后页面高度才稳定，再回顶一次
    if (!keepScroll) window.scrollTo({ top: 0, behavior: 'instant' });
    else window.scrollTo({ top, behavior: 'instant' });
  },

  skeleton(route) {
    if (route === 'home') {
      return `<div class="skeleton-page"><div class="skeleton" style="height:380px"></div>
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px">${'<div class="skeleton" style="height:88px"></div>'.repeat(4)}</div>
        <div class="skeleton" style="height:24px;width:260px"></div>
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px">${'<div class="skeleton" style="height:210px"></div>'.repeat(4)}</div></div>`;
    }
    return `<div class="skeleton-page"><div class="skeleton" style="height:38px;width:320px"></div><div class="skeleton" style="height:16px;width:520px"></div>
      <div class="skeleton" style="height:120px"></div>${'<div class="skeleton" style="height:150px"></div>'.repeat(3)}</div>`;
  },

  bindGlobalEvents() {
    document.body.addEventListener('click', e => {
      const t = e.target;
      const find = attr => (t.closest ? t.closest('[' + attr + ']') : null);

      // 页内定位：目录、标题锚点
      const jump = find('data-scroll');
      if (jump) {
        e.preventDefault();
        const el = document.getElementById(jump.dataset.scroll);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      const toggle = find('data-toc-group');
      if (toggle) { KB.toggleGroup(toggle.dataset.tocGroup); return; }

      const openSearch = find('data-open-search');
      if (openSearch) { Shell.openSearch(); return; }
      const hot = find('data-hot');
      if (hot) { Shell.openSearch(hot.dataset.hot); return; }
      const profile = find('data-open-profile');
      if (profile) { Shell.openProfile(); return; }

      const goto = find('data-goto');
      if (goto) { this.go('#/' + goto.dataset.goto); return; }
      const hash = find('data-hash');
      if (hash) { this.go(hash.dataset.hash); return; }
      const check = find('data-check-task');
      if (check) { e.preventDefault(); this.handleCheck(check); return; }
      const quiz = find('data-quiz-question');
      if (quiz) { this.handleQuiz(quiz); return; }
      const reset = find('data-quiz-reset');
      if (reset) { this.resetQuiz(); return; }
      const note = find('data-note-action');
      if (note) { this.handleNote(note); return; }
      const kgSave = find('data-kg-save');
      if (kgSave) { KB.saveNode(kgSave.dataset.kgSave); return; }
      const caseSave = find('data-case-save');
      if (caseSave) { KB.saveCase(caseSave.dataset.caseSave, caseSave.dataset.caseDate); return; }
    });

    // 键盘触发侧栏分组折叠、笔记卡打开
    document.body.addEventListener('keydown', e => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const el = e.target.closest('[data-toc-group], .note-card');
      if (!el) return;
      e.preventDefault();
      el.click();
    });

    document.body.addEventListener('change', e => {
      const t = e.target;
      if (t.dataset && t.dataset.todoLine !== undefined) KB.toggleTodo(parseInt(t.dataset.todoLine, 10), t.checked);
    });

    // 资源页筛选
    document.body.addEventListener('click', e => {
      const pill = e.target.closest('[data-res-cat]');
      if (!pill) return;
      document.querySelectorAll('#resPills .pill').forEach(p => p.classList.toggle('active', p === pill));
      Pages.filterRes(pill.dataset.resCat, document.getElementById('resSearch').value);
    });
    document.body.addEventListener('input', e => {
      if (e.target.id === 'resSearch') {
        const active = document.querySelector('#resPills .pill.active');
        Pages.filterRes(active ? active.dataset.resCat : '', e.target.value);
      }
    });
  },

  async handleCheck(t) {
    const u = Auth.get();
    if (!u || !u.id) return toast('请先在「我的」里建一个档案', 'error');
    const taskId = parseInt(t.dataset.checkTask, 10);
    if (!taskId) return toast('任务 ID 无效', 'error');
    const action = t.dataset.action;
    const reflection = document.getElementById('reflectText')?.value || '';
    t.disabled = true;
    try {
      if (action === 'uncheck') {
        if (!confirm('撤销这个任务的打卡记录？')) return;
        await API.uncheck(u.id, taskId);
        toast('已撤销打卡');
      } else {
        await API.toggleCheck({ user_id: u.id, task_id: taskId, status: 'done', reflection });
        toast(action === 'update' ? '打卡已更新' : '打卡成功');
      }
      await this.render(true);
    } catch (e) {
      toast('操作失败：' + e.message, 'error');
    }
  },

  async handleQuiz(btn) {
    const u = Auth.get();
    const qid = parseInt(btn.dataset.quizQuestion, 10);
    const choice = parseInt(btn.dataset.quizChoice, 10);
    btn.disabled = true;
    try {
      const r = await API.answerQuiz({ user_id: u.id, question_id: qid, answer: choice });
      const key = 'quiz-state-' + u.id;
      const cur = Pages.answeredState();
      cur[qid] = { selected: choice, correct: r.correct, right_answer: r.right_answer, explanation: r.explanation };
      localStorage.setItem(key, JSON.stringify(cur));
      await Pages.showAnswer(qid);
    } catch (e) {
      btn.disabled = false;
      toast('答题失败：' + e.message, 'error');
    }
  },

  resetQuiz() {
    const u = Auth.get();
    if (!confirm('清空本机的答题记录？题目可以重新作答。')) return;
    localStorage.removeItem('quiz-state-' + u.id);
    toast('已清空，可以重新作答');
    this.render(true);
  },

  async handleNote(t) {
    const u = Auth.get();
    if (!u || !u.id) return toast('请先在「我的」里建一个档案', 'error');
    const action = t.dataset.noteAction;
    const id = t.dataset.noteId;
    try {
      if (action === 'delete') {
        if (!confirm('确定要删除这篇笔记吗？')) return;
        await API.deleteNote(id);
        toast('笔记已删除');
      } else {
        const title = document.getElementById('noteTitle').value.trim();
        const content = document.getElementById('noteContent').value.trim();
        const tags = document.getElementById('noteTags').value.trim();
        const related_task_id = document.getElementById('noteTask').value || null;
        if (!title) return toast('请输入标题', 'error');
        if (action === 'create') {
          await API.createNote({ user_id: u.id, title, content, tags, related_task_id });
          toast('笔记已保存');
        } else {
          await API.updateNote(id, { title, content, tags, related_task_id });
          toast('笔记已更新');
        }
      }
      this.go('#/me?tab=notes');
    } catch (e) {
      toast('操作失败：' + e.message, 'error');
    }
  }
};

document.addEventListener('DOMContentLoaded', () => App.init());
