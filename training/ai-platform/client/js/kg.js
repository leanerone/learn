// ========== EAP 业务大脑 · 知识图谱模块 ==========
// 数据源:仓库 knowledge-graph/ 目录(markdown 文件,git 跟踪)

const KgPages = {
  SCOPE_LABEL: { core: '🎯 我负责', adjacent: '🔗 上下游', outer: '🌐 外围' },
  STATUS_LABEL: { draft: '骨架', learning: '在学', mastered: '已吃透' },
  STATUS_COLOR: { draft: 'var(--muted)', learning: 'var(--acc)', mastered: 'var(--green, #2e7d32)' },

  // 迷你 markdown 渲染(先转义再转换,防 XSS)
  md(src) {
    const lines = esc(src).split(/\r?\n/);
    let html = '', inList = false, inCode = false;
    for (const line of lines) {
      if (line.startsWith('```')) {
        html += inCode ? '</code></pre>' : '<pre style="background:var(--bg-2,#f5f5f5);padding:10px;border-radius:6px;overflow:auto"><code>';
        inCode = !inCode; continue;
      }
      if (inCode) { html += line + '\n'; continue; }
      if (/^\s*[-*] /.test(line)) {
        if (!inList) { html += '<ul style="margin:6px 0 6px 20px">'; inList = true; }
        let item = line.replace(/^\s*[-*] /, '');
        item = item.replace(/^\[ \] /, '<input type="checkbox" disabled> ').replace(/^\[x\] /i, '<input type="checkbox" checked disabled> ');
        html += '<li style="margin:3px 0">' + this.inline(item) + '</li>';
        continue;
      }
      if (inList) { html += '</ul>'; inList = false; }
      const h = line.match(/^(#{1,4}) (.*)/);
      if (h) { html += `<h${h[1].length + 1} style="margin:14px 0 6px">${this.inline(h[2])}</h${h[1].length + 1}>`; continue; }
      if (line.trim() === '') { html += ''; continue; }
      html += '<p style="margin:5px 0;line-height:1.7">' + this.inline(line) + '</p>';
    }
    if (inList) html += '</ul>';
    if (inCode) html += '</code></pre>';
    return html;
  },
  inline(s) {
    return s
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/`(.+?)`/g, '<code style="background:var(--bg-2,#f0f0f0);padding:1px 5px;border-radius:4px">$1</code>')
      .replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  },

  async index() {
    const hash = location.hash;
    const qs = new URLSearchParams(hash.split('?')[1] || '');
    if (qs.get('node')) return this.nodeView(qs.get('node'), qs.get('edit') === '1');
    if (qs.get('case')) return this.caseView(qs.get('case'), qs.get('edit') === '1');
    if (qs.get('newcase')) return this.caseForm(null);
    return this.overview();
  },

  async overview() {
    const [nodes, edges, cases, visuals] = await Promise.all([API.kgNodes(), API.kgEdges(), API.kgCases(), API.visuals()]);
    const mapBlock = visuals.includes('system-map.html') ? `
      <div class="visual-bar">
        <h3>🗺️ 全厂系统地图(交互图,点击节点可展开)</h3>
        <a class="btn-ghost" style="font-size:12px;padding:4px 12px" href="/visuals/system-map.html?theme=dark" target="_blank" rel="noopener">新窗口打开 ↗</a>
      </div>
      <iframe class="visual-frame" src="/visuals/system-map.html?theme=dark&embed=1" style="height:560px" title="全厂系统地图"></iframe>` : '';
    const groups = ['core', 'adjacent', 'outer'].map(scope => {
      const items = nodes.filter(n => n.scope === scope);
      if (!items.length) return '';
      return `<h3 style="margin:18px 0 8px">${this.SCOPE_LABEL[scope]}</h3>
        <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(240px,1fr))">
          ${items.map(n => `
            <div class="card" style="cursor:pointer" onclick="location.hash='#/kg?node=${n.key}'">
              <b>${esc(n.name)}</b>
              <span style="float:right;font-size:12px;color:${this.STATUS_COLOR[n.status] || 'inherit'}">${this.STATUS_LABEL[n.status] || n.status}</span>
              <p style="font-size:12px;color:var(--muted);margin-top:6px">${esc(n.type)} · ${esc(n.key)}</p>
            </div>`).join('')}
        </div>`;
    }).join('');

    const edgeRows = edges.map(e => `
      <tr>
        <td style="padding:5px 8px">${esc(e.from)}</td>
        <td style="padding:5px 8px">→</td>
        <td style="padding:5px 8px">${esc(e.to)}</td>
        <td style="padding:5px 8px">${esc(e.label || '')}</td>
        <td style="padding:5px 8px;font-size:12px;color:var(--muted)">${esc(e.relation || '')}</td>
        <td style="padding:5px 8px">${e.verified ? '✅' : '⬜ 待核实'}</td>
      </tr>`).join('');

    const caseRows = cases.length ? cases.map(c => `
      <div class="card" style="cursor:pointer;margin-bottom:8px" onclick="location.hash='#/kg?case=${encodeURIComponent(c.file)}'">
        <b>${esc(c.title)}</b>
        <span style="float:right;font-size:12px;color:var(--muted)">${esc(c.date)} · ${esc(c.system)}</span>
      </div>`).join('')
      : '<p style="color:var(--muted)">还没有案例。处理完一个真实工单,脱敏后记进来——这是排障工作台的燃料。</p>';

    return `
      <h1 class="page-title">🕸️ EAP 业务知识图谱</h1>
      <p class="page-sub">从你负责的系统向外辐射。每个节点回答三个问题:它为什么存在 / 消息什么含义 / 坏了怎么查。</p>
      ${mapBlock}
      ${groups}
      <div class="card" style="margin-top:20px">
        <h3>🔀 系统关系(消息流)</h3>
        <p style="font-size:12px;color:var(--muted)">⬜ = 行业通用假设,用厂内真实链路核实后在 edges.json 改 verified</p>
        <table style="width:100%;border-collapse:collapse;font-size:13px;margin-top:8px">${edgeRows}</table>
      </div>
      <div style="margin-top:20px;display:flex;justify-content:space-between;align-items:center">
        <h3 style="margin:0">🚨 故障案例库(${cases.length})</h3>
        <button class="btn-primary" onclick="location.hash='#/kg?newcase=1'">+ 记一个案例</button>
      </div>
      <div style="margin-top:10px">${caseRows}</div>`;
  },

  async nodeView(key, editing) {
    const n = await API.kgNode(key);
    if (editing) {
      return `
        <h1 class="page-title">✏️ ${esc(n.name || key)}</h1>
        <p class="page-sub">状态:
          <select id="kgStatus">
            ${['draft', 'learning', 'mastered'].map(s => `<option value="${s}" ${n.status === s ? 'selected' : ''}>${this.STATUS_LABEL[s]}</option>`).join('')}
          </select>
        </p>
        <div class="card">
          <textarea id="kgContent" style="width:100%;min-height:420px;font-family:monospace;font-size:13px;padding:10px;border:1px solid var(--border,#ddd);border-radius:6px">${esc(n.content)}</textarea>
          <div style="margin-top:10px;display:flex;gap:10px">
            <button class="btn-primary" onclick="KgPages.saveNode('${key}')">💾 保存(写入 git 跟踪的 md 文件)</button>
            <button class="btn-ghost" onclick="location.hash='#/kg?node=${key}'">取消</button>
          </div>
        </div>`;
    }
    return `
      <h1 class="page-title">${esc(n.name || key)}
        <span style="font-size:13px;color:${this.STATUS_COLOR[n.status] || 'inherit'}">[${this.STATUS_LABEL[n.status] || n.status}]</span>
      </h1>
      <p class="page-sub">${this.SCOPE_LABEL[n.scope] || n.scope} · ${esc(n.type || '')} · <code>knowledge-graph/nodes/${esc(n.file)}</code></p>
      <div class="card">${this.md(n.content)}</div>
      <div style="margin-top:12px;display:flex;gap:10px">
        <button class="btn-primary" onclick="location.hash='#/kg?node=${key}&edit=1'">✏️ 编辑节点</button>
        <button class="btn-ghost" onclick="location.hash='#/kg'">← 返回图谱</button>
      </div>`;
  },

  async saveNode(key) {
    const content = document.getElementById('kgContent').value;
    const status = document.getElementById('kgStatus').value;
    try {
      await API.kgSaveNode(key, { content, meta: { status } });
      toast('✓ 已保存到 knowledge-graph/nodes/' + key + '.md');
      location.hash = '#/kg?node=' + key;
    } catch (e) { toast('保存失败:' + e.message, 'error'); }
  },

  async caseView(file, editing) {
    const c = await API.kgCase(file);
    if (editing) return this.caseForm(c);
    return `
      <h1 class="page-title">🚨 ${esc(c.title || file)}</h1>
      <p class="page-sub">${esc(c.date || '')} · ${esc(c.system || '')} · 严重度 ${esc(c.severity || '')}</p>
      <div class="card">${this.md(c.content)}</div>
      <div style="margin-top:12px;display:flex;gap:10px">
        <button class="btn-primary" onclick="location.hash='#/kg?case=${encodeURIComponent(file)}&edit=1'">✏️ 编辑</button>
        <button class="btn-ghost" onclick="location.hash='#/kg'">← 返回图谱</button>
      </div>`;
  },

  caseForm(c) {
    const isNew = !c;
    const today = new Date().toISOString().slice(0, 10);
    return `
      <h1 class="page-title">${isNew ? '🚨 记一个故障案例' : '✏️ 编辑案例'}</h1>
      <p class="page-sub">只放脱敏数据:机台号用 EQP-XXX,工艺参数一律删除。</p>
      <div class="card">
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:10px">
          <input id="caseTitle" placeholder="标题" value="${esc(c?.title || '')}" style="padding:8px;border:1px solid var(--border,#ddd);border-radius:6px">
          <input id="caseSystem" placeholder="主责系统 key(如 et-eap-ec)" value="${esc(c?.system || '')}" style="padding:8px;border:1px solid var(--border,#ddd);border-radius:6px">
          <select id="caseSeverity" style="padding:8px;border:1px solid var(--border,#ddd);border-radius:6px">
            ${['low', 'medium', 'high'].map(s => `<option ${c?.severity === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
        <textarea id="caseContent" style="width:100%;min-height:360px;font-family:monospace;font-size:13px;padding:10px;border:1px solid var(--border,#ddd);border-radius:6px">${esc(c?.content || '## 现象\n\n## 时间线\n\n## 排查过程\n\n## 根因\n\n## 对策与预防\n\n## 关联知识\n')}</textarea>
        <div style="margin-top:10px;display:flex;gap:10px">
          <button class="btn-primary" onclick="KgPages.saveCase(${isNew ? 'null' : `'${c.file}'`}, '${today}')">💾 保存案例</button>
          <button class="btn-ghost" onclick="location.hash='#/kg'">取消</button>
        </div>
      </div>`;
  },

  async saveCase(oldFile, today) {
    const title = document.getElementById('caseTitle').value.trim();
    const system = document.getElementById('caseSystem').value.trim();
    const severity = document.getElementById('caseSeverity').value;
    const content = document.getElementById('caseContent').value;
    if (!title) return toast('请输入标题', 'error');
    const file = oldFile || (today + '-' + title.replace(/[^\w\u4e00-\u9fa5-]+/g, '-').slice(0, 40) + '.md');
    try {
      await API.kgSaveCase(file, { content, meta: { title, system, severity, date: today } });
      toast('✓ 案例已保存');
      location.hash = '#/kg?case=' + encodeURIComponent(file);
    } catch (e) { toast('保存失败:' + e.message, 'error'); }
  }
};