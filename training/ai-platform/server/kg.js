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
  listEdges() {
    const p = path.join(KG_DIR, 'edges.json');
    return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')).edges : [];
  },
  saveEdges(edges) {
    const p = path.join(KG_DIR, 'edges.json');
    const old = fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : {};
    fs.writeFileSync(p, JSON.stringify({ ...old, edges }, null, 2), 'utf8');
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