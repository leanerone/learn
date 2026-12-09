// ========== Markdown 渲染器（按行解析；待办项带原始行号，供回写 md） ==========

const MD = {
  // 返回 { html, toc, title }：toc 项为 { id, text, lvl }，title 是正文首行 H1
  // opts.todos=true 时待办项渲染为可勾选复选框（data-todo-line），否则为静态图标
  // opts.link(href) 可把仓库内的相对链接改写成站内路由
  render(src, opts = {}) {
    const lines = String(src || '').replace(/\r\n?/g, '\n').split('\n');
    const out = [];
    const toc = [];
    let i = 0;
    let hCount = 0;
    let title = '';

    while (i < lines.length && !lines[i].trim()) i++;
    // 行首 H1 与页面标题重复，只取文字不渲染
    const lead = (lines[i] || '').match(/^#\s+(.*?)\s*#*\s*$/);
    if (lead) { title = this.plain(lead[1]); i++; }

    while (i < lines.length) {
      const line = lines[i];

      if (!line.trim()) { i++; continue; }

      // 围栏代码
      const fence = line.match(/^\s{0,3}(```|~~~)\s*([\w+#-]*)/);
      if (fence) {
        const buf = [];
        i++;
        while (i < lines.length && !new RegExp('^\\s{0,3}' + fence[1] + '\\s*$').test(lines[i])) { buf.push(lines[i]); i++; }
        i++;
        const lang = fence[2].toLowerCase();
        out.push(`<div class="code-block"><pre><code>${this.highlight(buf.join('\n'), lang)}</code></pre>${lang ? `<span class="code-lang">${esc(lang)}</span>` : ''}</div>`);
        continue;
      }

      // 标题
      const h = line.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/);
      if (h) {
        const lvl = Math.max(2, h[1].length);
        const id = 'h-' + (++hCount);
        const text = this.plain(h[2]);
        toc.push({ id, text, lvl });
        out.push(`<h${lvl} id="${id}">${this.inline(h[2], opts)}<button class="heading-anchor" data-scroll="${id}" aria-label="定位到：${esc(text)}">${Icon('link', 14)}</button></h${lvl}>`);
        i++;
        continue;
      }

      // 分隔线
      if (/^\s{0,3}([-*_])\s*(?:\1\s*){2,}$/.test(line)) { out.push('<hr>'); i++; continue; }

      // 引用 / 提示块
      if (/^\s{0,3}>/.test(line)) {
        const buf = [];
        while (i < lines.length && /^\s{0,3}>/.test(lines[i])) { buf.push(lines[i].replace(/^\s{0,3}> ?/, '')); i++; }
        let body = buf.join('\n');
        const call = body.match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*\n?/i);
        if (call) {
          const type = call[1].toLowerCase();
          const icon = { note: 'info', tip: 'lightbulb', important: 'zap', warning: 'alert-triangle', caution: 'shield' }[type];
          out.push(`<div class="md-callout md-callout-${type}"><div class="md-callout-title">${Icon(icon, 16)}<span>${type}</span></div><div class="md-callout-body">${this.render(body.slice(call[0].length), opts).html}</div></div>`);
        } else {
          out.push(`<blockquote>${this.render(body, opts).html}</blockquote>`);
        }
        continue;
      }

      // 表格
      if (line.includes('|') && i + 1 < lines.length && this.isTableDivider(lines[i + 1])) {
        const header = this.splitRow(line);
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].trim() && lines[i].includes('|')) { rows.push(this.splitRow(lines[i])); i++; }
        out.push(`<div class="table-wrap"><table><thead><tr>${header.map(c => `<th>${this.inline(c, opts)}</th>`).join('')}</tr></thead>` +
          `<tbody>${rows.map(r => `<tr>${header.map((_, c) => `<td>${this.inline(r[c] || '', opts)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
        continue;
      }

      // 列表
      if (this.listMarker(line)) {
        const r = this.readList(lines, i);
        out.push(this.buildList(r.items, 0, r.items[0].indent, opts).html);
        i = r.next;
        continue;
      }

      // 段落
      const buf = [];
      while (i < lines.length && lines[i].trim() && !this.isBlockStart(lines, i)) { buf.push(lines[i]); i++; }
      out.push(`<p>${this.paragraph(buf, opts)}</p>`);
    }

    return { html: out.join('\n'), toc, title };
  },

  isTableDivider(l) {
    return /^\s*\|?\s*:?-{2,}[-:\s|]*\|/.test(l);
  },

  listMarker(l) {
    return l.match(/^(\s*)([-*+]|\d+[.)])\s+(.*)$/);
  },

  // 段落里遇到这些行就开始新的块
  isBlockStart(lines, i) {
    const l = lines[i];
    return /^\s{0,3}(```|~~~)/.test(l) || /^#{1,6}\s/.test(l) || /^\s{0,3}>/.test(l) ||
      /^\s{0,3}([-*_])\s*(?:\1\s*){2,}$/.test(l) || !!this.listMarker(l) ||
      (l.includes('|') && i + 1 < lines.length && this.isTableDivider(lines[i + 1]));
  },

  // 连续行合成段落：中文相邻不加空格，行尾两个空格视为换行
  paragraph(buf, opts) {
    return buf.map((l, k) => {
      if (!k) return l;
      const prev = buf[k - 1];
      if (/\s{2}$/.test(prev) || /\\$/.test(prev)) return '<br>' + l;
      const a = prev[prev.length - 1], b = l[0];
      const cjk = ch => /[\u3000-\u9fff\uff00-\uffef]/.test(ch);
      return (cjk(a) || cjk(b)) ? '' + l : ' ' + l;
    }).join('').replace(/\s+$/, '').split('<br>').map(s => this.inline(s, opts)).join('<br>');
  },

  // 收集一个列表块的所有条目（含续行），保留每条的原始行号
  readList(lines, i) {
    const items = [];
    while (i < lines.length) {
      const m = this.listMarker(lines[i]);
      if (m) {
        items.push({ indent: m[1].replace(/\t/g, '  ').length, ordered: /\d/.test(m[2]), text: m[3], extra: [], lineNo: i });
        i++;
        continue;
      }
      const last = items[items.length - 1];
      if (last && lines[i].trim() && /^\s+/.test(lines[i])) {
        last.extra.push(lines[i].trim());
        i++;
        continue;
      }
      // 列表项之间的空行：后面还有缩进内容才算同一条目
      if (last && !lines[i].trim()) {
        let j = i;
        while (j < lines.length && !lines[j].trim()) j++;
        if (j < lines.length && /^\s+/.test(lines[j]) && !this.listMarker(lines[j]) && !/^#{1,6}\s/.test(lines[j])) {
          last.extra.push('');
          i = j;
          continue;
        }
      }
      break;
    }
    return { items, next: i };
  },

  buildList(items, start, indent, opts) {
    const ordered = items[start].ordered;
    let html = ordered ? '<ol>' : '<ul>';
    let k = start;
    while (k < items.length && items[k].indent >= indent) {
      const it = items[k];
      k++;
      const task = it.text.match(/^\[( |x|X)\]\s+(.*)$/);
      if (task) {
        const checked = task[1] !== ' ';
        const box = opts.todos
          ? `<input type="checkbox" data-todo-line="${it.lineNo}"${checked ? ' checked' : ''}>`
          : Icon(checked ? 'check-circle' : 'circle', 16, 'todo-dot');
        html += `<li class="todo-item${checked ? ' done' : ''}"><label>${box}<span>${this.inline(task[2], opts)}</span></label>`;
      } else {
        html += `<li>${this.inline(it.text, opts)}`;
      }
      if (it.extra.filter(Boolean).length) html += this.render(it.extra.join('\n'), opts).html;
      if (k < items.length && items[k].indent > indent) {
        const sub = this.buildList(items, k, items[k].indent, opts);
        html += sub.html;
        k = sub.next;
      }
      html += '</li>';
    }
    return { html: html + (ordered ? '</ol>' : '</ul>'), next: k };
  },

  splitRow(l) {
    return l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim().replace(/\\\|/g, '|'));
  },

  // 去掉行内语法，得到纯文本（用于目录、标题）
  plain(s) {
    return String(s || '').replace(/\*\*|__|~~|`/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').trim();
  },

  inline(s, opts = {}) {
    let text = String(s || '');
    const codes = [];
    // 行内代码先摘出来，避免其中的 * _ [ ] 被当成语法
    text = text.replace(/`([^`]+)`/g, (m, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });
    text = esc(text);
    text = text
      .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<img src="$2" alt="$1" loading="lazy">')
      .replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+&quot;[^&]*&quot;)?\)/g, (m, t, href) => {
        const url = this.href(href, opts);
        return url === null ? t : `<a href="${url}"${/^https?:/i.test(url) ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`;
      })
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/__([^_]+)__/g, '<strong>$1</strong>')
      .replace(/(^|[\s（(，。；：、])\*([^*\s][^*]*?)\*(?=$|[\s）)，。；：、.!?,;])/g, '$1<em>$2</em>')
      .replace(/~~([^~]+)~~/g, '<del>$1</del>');
    return text.replace(/\u0000(\d+)\u0000/g, (m, n) => `<code>${esc(codes[n])}</code>`);
  },

  // 链接地址：外部地址放行，其余交给调用方改写；无法识别的不生成链接
  href(raw, opts) {
    const url = raw.replace(/&amp;/g, '&');
    if (/^(https?:|mailto:)/i.test(url)) return raw;
    if (opts.link) { const mapped = opts.link(url); if (mapped) return esc(mapped); }
    return null;
  },

  // 轻量代码高亮：字符串 / 注释 / 数字 / 关键词
  highlight(code, lang) {
    if (!lang || /^(text|txt|plaintext|sml|xml|html)$/.test(lang)) return esc(code);
    const hash = /^(bash|sh|shell|zsh|powershell|ps1|yaml|yml|python|py|toml|r)$/.test(lang);
    const dash = /^(sql|--)/.test(lang) || lang === 'sql';
    const kw = /^(js|ts|javascript|typescript|csharp|cs|c|cpp|java|go|json|python|py|bash|sh|sql|powershell)$/.test(lang);
    const words = 'const|let|var|function|return|if|else|for|foreach|while|switch|case|break|continue|new|class|public|private|protected|internal|static|void|async|await|using|namespace|try|catch|finally|throw|true|false|null|this|import|from|export|default|def|print|SELECT|FROM|WHERE|INSERT|UPDATE|DELETE|not|and|or';
    const parts = [
      /"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`/,
      hash ? /#[^\n]*/ : (dash ? /--[^\n]*/ : /\/\/[^\n]*/),
      /\/\*[\s\S]*?\*\//,
      /\b\d+(?:\.\d+)?\b/,
      kw ? new RegExp(`\\b(?:${words})\\b`, 'i') : /$^/
    ];
    const re = new RegExp(parts.map(p => p.source).join('|'), 'g');
    let out = '', last = 0;
    for (const m of code.matchAll(re)) {
      out += esc(code.slice(last, m.index));
      const cls = ['tok-str', 'tok-com', 'tok-com', 'tok-num', 'tok-kw'].find((c, k) => m[k + 1] !== undefined);
      out += `<span class="${cls}">${esc(m[0])}</span>`;
      last = m.index + m[0].length;
    }
    return out + esc(code.slice(last));
  },

  // 阅读量估算：汉字数 + 英文单词数
  words(src) {
    const s = String(src || '');
    return (s.match(/[\u4e00-\u9fff]/g) || []).length + (s.match(/[A-Za-z0-9]+/g) || []).length;
  }
};
