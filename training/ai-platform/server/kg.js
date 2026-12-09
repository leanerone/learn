const fs = require('fs');
const path = require('path');

const KG_DIR = path.join(__dirname, '..', '..', '..', 'knowledge-graph');
const NODES_DIR = path.join(KG_DIR, 'nodes');
const CASES_DIR = path.join(KG_DIR, 'cases');

function parseFrontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { meta: {}, body: text };
  const meta = {};
  m[1].split(/\r?\n/).forEach(line => {
    const i = line.indexOf(':');
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  });
  return { meta, body: text.slice(m[0].length) };
}

function serialize(meta, body) {
  const lines = Object.entries(meta).map(([k, v]) => `${k}: ${v}`);
  return `---\n${lines.join('\n')}\n---\n${body}`;
}

function readDir(dir, filter) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter(f => f.endsWith('.md') && f !== 'README.md' && (!filter || filter(f)))
    .map(f => {
      const { meta, body } = parseFrontmatter(fs.readFileSync(path.join(dir, f), 'utf8'));
      return { file: f, ...meta, content: body };
    });
}

function summarize(body) {
  for (const raw of body.split(/\r?\n/)) {
    const l = raw.trim();
    if (!l || /^[#\-|>`（(]/.test(l) || l.startsWith('```')) continue;
    const clean = l.replace(/\*\*/g, '').replace(/`/g, '');
    if (clean.length < 10) continue;
    return clean.length > 84 ? clean.slice(0, 84) + '…' : clean;
  }
  return '';
}

function openQuestions(body) {
  return (body.match(/^\s*- \[ \] .+$/gm) || [])
    .map(l => l.replace(/^\s*- \[ \] /, '').trim())
    .filter(Boolean);
}

const kg = {
  listNodes() {
    return readDir(NODES_DIR).map(n => ({
      key: n.key || n.file.replace(/\.md$/, ''),
      name: n.name || n.key,
      type: n.type || 'system',
      scope: n.scope || 'outer',
      status: n.status || 'draft',
      file: n.file,
      summary: summarize(n.content),
      questions: openQuestions(n.content).slice(0, 6)
    }));
  },
  getNode(key) {
    const file = key + '.md';
    const p = path.join(NODES_DIR, file);
    if (!fs.existsSync(p)) return null;
    const { meta, body } = parseFrontmatter(fs.readFileSync(p, 'utf8'));
    return { key, ...meta, content: body, file };
  },
  saveNode(key, content, metaPatch) {
    const p = path.join(NODES_DIR, key + '.md');
    const old = fs.existsSync(p) ? parseFrontmatter(fs.readFileSync(p, 'utf8')) : { meta: { key }, body: '' };
    const meta = { ...old.meta, ...metaPatch, key };
    fs.writeFileSync(p, serialize(meta, content), 'utf8');
    return kg.getNode(key);
  },
  // edges.json 整体：edges 关系 + external 外部节点（没有 md 文件的端点，如机台）+ layout 图谱布局
  readGraph() {
    const p = path.join(KG_DIR, 'edges.json');
    const raw = fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : {};
    return {
      note: typeof raw.note === 'string' ? raw.note : '',
      edges: Array.isArray(raw.edges) ? raw.edges : [],
      external: Array.isArray(raw.external) ? raw.external : [],
      layout: raw.layout && typeof raw.layout === 'object' ? raw.layout : {}
    };
  },
  listEdges() {
    return kg.readGraph().edges;
  },
  getGraph() {
    const g = kg.readGraph();
    // 手写 edges.json 时可能引用了既没有节点文件、也没登记的外部端点：补一个占位，保证图能画出来
    const known = new Set([...kg.listNodes().map(n => n.key), ...g.external.map(x => x.id)]);
    g.edges.forEach(e => [e.from, e.to].forEach(id => {
      if (id && !known.has(id)) { known.add(id); g.external.push({ id, name: id, note: '', derived: true }); }
    }));
    return g;
  },
  // 保存整张图。保持文件原有的书写风格（每条关系一行），关系没改动时不会产生多余的 diff
  saveGraph(data) {
    const old = kg.readGraph();
    const text = v => (typeof v === 'string' ? v.trim() : '');
    const isId = v => typeof v === 'string' && /^[\w-]+$/.test(v);
    const edges = (Array.isArray(data.edges) ? data.edges : [])
      .filter(e => e && isId(e.from) && isId(e.to) && e.from !== e.to)
      .map(e => ({ from: e.from, to: e.to, relation: text(e.relation), label: text(e.label), verified: !!e.verified }));
    const external = [];
    (Array.isArray(data.external) ? data.external : []).forEach(x => {
      if (x && isId(x.id) && !external.some(y => y.id === x.id)) external.push({ id: x.id, name: text(x.name) || x.id, note: text(x.note) });
    });
    const pos = v => (v && typeof v.x === 'number' && typeof v.y === 'number' && isFinite(v.x) && isFinite(v.y) ? { x: Math.round(v.x), y: Math.round(v.y) } : null);
    const layout = {};
    if (data.layout && typeof data.layout === 'object') {
      if (isId(data.layout.root)) layout.root = data.layout.root;
      if (data.layout.positions && typeof data.layout.positions === 'object') {
        layout.positions = {};
        Object.entries(data.layout.positions).forEach(([view, pts]) => {
          if (!/^[\w-]+$/.test(view) || !pts || typeof pts !== 'object') return;
          const clean = {};
          Object.entries(pts).forEach(([id, p]) => { if (isId(id) && pos(p)) clean[id] = pos(p); });
          if (Object.keys(clean).length) layout.positions[view] = clean;
        });
      }
    }
    const q = JSON.stringify;
    const line = o => '{ ' + Object.entries(o).map(([k, v]) => `${q(k)}: ${q(v)}`).join(', ') + ' }';
    const out = [
      `  "note": ${q(old.note)}`,
      `  "edges": [\n${edges.map(e => '    ' + line(e)).join(',\n')}\n  ]`,
      `  "external": [\n${external.map(x => '    ' + line(x)).join(',\n')}\n  ]`,
      `  "layout": ${JSON.stringify(layout, null, 2).replace(/\n/g, '\n  ')}`
    ].join(',\n');
    // 沿用文件原有的换行风格，避免保存后整份文件的行尾发生变化
    const file = path.join(KG_DIR, 'edges.json');
    const eol = fs.existsSync(file) && fs.readFileSync(file, 'utf8').includes('\r\n') ? '\r\n' : '\n';
    fs.writeFileSync(file, `{\n${out}\n}\n`.replace(/\n/g, eol), 'utf8');
    return { edges: edges.length, external: external.length };
  },
  saveEdges(edges) {
    kg.saveGraph({ ...kg.readGraph(), edges });
  },
  listCases() {
    return readDir(CASES_DIR).map(c => ({
      file: c.file,
      title: c.title || c.file,
      system: c.system || '',
      severity: c.severity || 'medium',
      date: c.date || '',
      tags: c.tags || ''
    }));
  },
  getCase(file) {
    if (!/^[\w\-.]+\.md$/.test(file) || file === 'README.md') return null;
    const p = path.join(CASES_DIR, file);
    if (!fs.existsSync(p)) return null;
    const { meta, body } = parseFrontmatter(fs.readFileSync(p, 'utf8'));
    return { file, ...meta, content: body };
  },
  saveCase(file, content, meta) {
    if (!/^[\w\-.]+\.md$/.test(file) || file === 'README.md') throw new Error('invalid case filename');
    fs.writeFileSync(path.join(CASES_DIR, file), serialize({ ...meta }, content), 'utf8');
    return kg.getCase(file);
  }
};

module.exports = kg;