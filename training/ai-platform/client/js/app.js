// ========== EAP 业务大脑 · 路由 + 主应用 ==========

const App = {
  routes: {
    dashboard: Pages.dashboard,
    kg: KgPages.index,
    roadmap: Pages.roadmap,
    resources: Pages.resources,
    notes: Pages.notes,
    quiz: Pages.quiz
  },

  async init() {
    this.checkAuth();
    window.addEventListener('hashchange', () => this.render());
    await this.render();
    this.bindGlobalEvents();
  },

  checkAuth() {
    let u = Auth.get();
    if (u && !u.id) { Auth.clear(); u = null; }
    if (!u) {
      document.getElementById('loginModal').classList.remove('hidden');
      this.bindLogin();
    } else {
      this.updateBadge(u);
    }
  },

  updateBadge(u) {
    const el = document.getElementById('userBadge');
    el.textContent = `${u.avatar || '🦊'} ${u.display_name || u.username} ▼`;
    el.title = '点击切换/退出用户';
    el.onclick = () => this.switchUser();
  },

  bindLogin() {
    const btn = document.getElementById('loginBtn');
    btn.onclick = async () => {
      const username = document.getElementById('loginName').value.trim();
      const avatar = document.getElementById('loginAvatar').value;
      if (!username) return toast('请输入名字', 'error');
      try {
        let user;
        try {
          const users = await API.listUsers();
          user = users.find(u => u.username === username);
        } catch (e) {}
        if (!user) {
          const r = await API.createUser({ username, display_name: username, avatar });
          user = { id: r.id, username, display_name: username, avatar };
        }
        Auth.set(user);
        document.getElementById('loginModal').classList.add('hidden');
        this.updateBadge(user);
        toast(`欢迎回来,${user.display_name}!`);
        this.render();
      } catch (e) {
        toast('登录失败:' + e.message, 'error');
      }
    };
  },

  switchUser() {
    if (confirm('确定要退出当前用户吗?所有打卡/笔记数据保留,下次登录同名仍可见。')) {
      Auth.clear();
      location.reload();
    }
  },

  async render() {
    const hash = location.hash.replace(/^#\/?/, '') || 'dashboard';
    const routeKey = Object.keys(this.routes).find(k => hash.startsWith(k)) || 'dashboard';
    const fn = this.routes[routeKey];

    document.querySelectorAll('.nav a').forEach(a => {
      a.classList.toggle('active', a.dataset.route === routeKey);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const app = document.getElementById('app');
    app.innerHTML = '<div class="loading"><div class="spinner"></div><p>加载中...</p></div>';
    try {
      const ctx = routeKey === 'kg' ? KgPages : Pages;
      const html = await fn.call(ctx);
      app.innerHTML = '<div class="fade-in">' + html + '</div>';
    } catch (e) {
      app.innerHTML = `<div class="card"><h3>😢 加载出错</h3><p style="color:var(--red)">${esc(e.message)}</p><pre style="margin-top:10px;font-size:12px;color:var(--muted);white-space:pre-wrap">${esc(e.stack || '')}</pre></div>`;
    }
  },

  bindGlobalEvents() {
    document.body.addEventListener('click', e => {
      const t = e.target;
      const find = (attr) => t.closest && t.closest('[' + attr + ']');

      if (t.dataset.goto) {
        location.hash = '#/' + t.dataset.goto;
        return;
      }
      const gotoTask = find('data-goto-task');
      if (gotoTask) {
        location.hash = '#/roadmap?task=' + gotoTask.dataset.gotoTask;
        return;
      }
      const checkBtn = find('data-check-task');
      if (checkBtn) { this.handleCheck(checkBtn); return; }
      const noteBtn = find('data-note-action');
      if (noteBtn) { this.handleNote(noteBtn); return; }
      const quizBtn = find('data-quiz-question');
      if (quizBtn) { this.handleQuiz(quizBtn); return; }
    });
  },

  async handleCheck(t) {
    const u = Auth.get();
    if (!u || !u.id) return toast('请先登录', 'error');
    const taskId = parseInt(t.dataset.checkTask, 10);
    if (!taskId) return toast('任务 ID 无效', 'error');
    const action = t.dataset.action;
    const reflection = document.getElementById('reflectText')?.value || '';
    try {
      if (action === 'uncheck') {
        await API.uncheck(u.id, taskId);
        toast('已撤销打卡');
      } else {
        await API.toggleCheck({ user_id: u.id, task_id: taskId, status: 'done', reflection });
        toast(action === 'update' ? '打卡已更新' : '🎉 打卡成功!');
      }
      this.render();
    } catch (e) {
      toast('操作失败:' + e.message, 'error');
    }
  },

  async handleNote(t) {
    const u = Auth.get();
    if (!u || !u.id) return toast('请先登录', 'error');
    const action = t.dataset.noteAction;
    const id = t.dataset.noteId;
    try {
      if (action === 'delete') {
        if (!confirm('确定要删除这篇笔记吗?')) return;
        await API.deleteNote(id);
        toast('笔记已删除');
      } else if (action === 'create') {
        const title = document.getElementById('noteTitle').value.trim();
        const content = document.getElementById('noteContent').value.trim();
        const tags = document.getElementById('noteTags').value.trim();
        const related_task_id = document.getElementById('noteTask').value || null;
        if (!title) return toast('请输入标题', 'error');
        await API.createNote({ user_id: u.id, title, content, tags, related_task_id });
        toast('✓ 笔记已保存');
      } else if (action === 'update') {
        const title = document.getElementById('noteTitle').value.trim();
        const content = document.getElementById('noteContent').value.trim();
        const tags = document.getElementById('noteTags').value.trim();
        await API.updateNote(id, { title, content, tags });
        toast('✓ 笔记已更新');
      }
      if (action !== 'delete') {
        document.getElementById('noteTitle').value = '';
        document.getElementById('noteContent').value = '';
        document.getElementById('noteTags').value = '';
      }
      location.hash = '#/notes';
    } catch (e) {
      toast('操作失败:' + e.message, 'error');
    }
  },

  async handleQuiz(t) {
    const u = Auth.get();
    if (!u || !u.id) return toast('请先登录', 'error');
    const qid = parseInt(t.dataset.quizQuestion, 10);
    const choice = parseInt(t.dataset.quizChoice, 10);
    try {
      const r = await API.answerQuiz({ user_id: u.id, question_id: qid, answer: choice });
      const key = 'quiz-state-' + u.id;
      const cur = JSON.parse(localStorage.getItem(key) || '{}');
      cur[qid] = { selected: choice, correct: r.correct, right_answer: r.right_answer, explanation: r.explanation };
      localStorage.setItem(key, JSON.stringify(cur));
      toast(r.correct ? '✓ 答对了!' : '✗ 再想想', r.correct ? 'success' : 'error');
      this.render();
    } catch (e) {
      toast('答题失败:' + e.message, 'error');
    }
  }
};

document.addEventListener('DOMContentLoaded', () => App.init());