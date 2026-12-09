// 从 knowledge-graph/ 数据自动生成 Archify 交互可视化
// 用法: node scripts/gen-visuals.mjs [--map-only|--learn-only]
// 依赖: tools/archify (运行 scripts/setup-archify.sh 安装)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KG = path.join(ROOT, 'knowledge-graph');
const ARCHIFY = path.join(ROOT, 'tools', 'archify', 'bin', 'archify.mjs');
const OUT_DIR = path.join(ROOT, 'training', 'ai-platform', 'client', 'visuals');
const args = process.argv.slice(2);

if (!fs.existsSync(ARCHIFY)) {
  console.error('✗ tools/archify 不存在,先运行: bash scripts/setup-archify.sh');
  process.exit(1);
}
fs.mkdirSync(OUT_DIR, { recursive: true });

function parseFrontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { meta: {}, body: text };
  const meta = {};
  m[1].split(/\r?\n/).forEach(l => {
    const i = l.indexOf(':');
    if (i > 0) meta[l.slice(0, i).trim()] = l.slice(i + 1).trim();
  });
  return { meta, body: text.slice(m[0].length) };
}

const nodes = fs.readdirSync(path.join(KG, 'nodes'))
  .filter(f => f.endsWith('.md'))
  .map(f => ({ file: f, ...parseFrontmatter(fs.readFileSync(path.join(KG, 'nodes', f), 'utf8')) }))
  .map(n => ({ key: n.meta.key || n.file.replace(/\.md$/, ''), name: n.meta.name || n.meta.key, type: n.meta.type || 'system', scope: n.meta.scope || 'outer', status: n.meta.status || 'draft', body: n.body }));
const edges = JSON.parse(fs.readFileSync(path.join(KG, 'edges.json'), 'utf8')).edges;

const SCOPE_LABEL = { core: '我负责', adjacent: '上下游', outer: '外围' };
const STATUS_LABEL = { draft: '骨架', learning: '在学', mastered: '已吃透' };

function finalize(type, candidate, outName, quality) {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const workDir = path.join(ROOT, '.archify', `${type}-${stamp}`);
  fs.mkdirSync(workDir, { recursive: true });
  candidate.meta.output = outName;
  const candPath = path.join(workDir, 'candidate.json');
  fs.writeFileSync(candPath, JSON.stringify(candidate, null, 2), 'utf8');
  const outPath = path.join(OUT_DIR, outName);
  const receiptDir = path.join(workDir, 'receipts');
  console.log(`→ finalize ${type} → ${outName}`);
  try {
    const stdout = execFileSync('node', [ARCHIFY, 'finalize', type, candPath, outPath, '--quality', quality, '--out-dir', receiptDir, '--json'], { cwd: ROOT, encoding: 'utf8', timeout: 300000 });
    const last = stdout.trim().split('\n').pop();
    try {
      const receipt = JSON.parse(last);
      console.log(`✓ ${outName} 交付成功 (gates: ${JSON.stringify(receipt.gates || receipt.status || 'pass')})`);
    } catch { console.log(`✓ ${outName} 完成`); }
  } catch (e) {
    console.error(`✗ ${outName} 失败:`);
    console.error((e.stdout || '').slice(-2000));
    console.error((e.stderr || '').slice(-1000));
    process.exitCode = 1;
  }
}

// ===== 图 1:全厂系统地图(architecture) =====
function genSystemMap() {
  const compType = n => n.key === 'automation-ui' ? 'frontend' : 'backend';
  const systems = nodes.filter(n => n.type !== 'protocol');
  const components = [
    { id: 'equipment', type: 'external', label: '机台', sublabel: 'Etch 等工艺设备' },
    ...systems.map(n => ({
      id: n.key, type: compType(n), label: n.name,
      sublabel: `${SCOPE_LABEL[n.scope] || n.scope} · ${STATUS_LABEL[n.status] || n.status}`,
      ...(n.status === 'mastered' ? { tag: '已吃透' } : {})
    }))
  ];
  const ids = new Set(components.map(c => c.id));
  const coreIds = systems.filter(n => n.scope === 'core').map(n => n.key);
  const connections = edges.filter(e => ids.has(e.from) && ids.has(e.to)).map((e, i) => ({
    id: `e${i}-${e.from}-${e.to}`, from: e.from, to: e.to,
    label: e.label || e.relation,
    ...(e.verified ? {} : { variant: 'dashed' }),
    ...(coreIds.includes(e.from) && coreIds.includes(e.to) ? { variant: 'emphasis' } : {})
  }));
  const firstLine = n => {
    const m = n.body.match(/## 职责[^\n]*\n+([^\n#]+)/);
    return m ? m[1].replace(/\*\*/g, '').slice(0, 60) : '';
  };
  const candidate = {
    schema_version: 1, diagram_type: 'architecture',
    meta: {
      title: '全厂系统地图', subtitle: 'EAP 业务大脑 · 数据源 knowledge-graph/ · 虚线 = 待用厂内真实链路核实',
      locale: 'zh-CN', quality_profile: 'showcase', visual_preset: 'blueprint',
      feedback_links: false, output: 'system-map.html'
    },
    layout: { mode: 'auto' },
    components,
    boundaries: [{ kind: 'region', label: '我负责的核心系统', wraps: coreIds }],
    connections,
    cards: [
      { dot: 'cyan', title: '核心系统(我负责)', items: systems.filter(n => n.scope === 'core').map(n => `${n.name}:${firstLine(n) || '待填'}`) },
      { dot: 'emerald', title: '上下游与外围', items: systems.filter(n => n.scope !== 'core').map(n => `${n.name}(${SCOPE_LABEL[n.scope]})`) },
      { dot: 'rose', title: '核实状态', items: [`${edges.filter(e => e.verified).length}/${edges.length} 条关系已核实`, '虚线关系需用真实消息流核实后在 edges.json 改 verified'] }
    ]
  };
  finalize('architecture', candidate, 'system-map.html', 'showcase');
}

// ===== 图 2:六个月学习地图(tree) =====
async function genLearningMap() {
  let tasks = [];
  try {
    const r = await fetch('http://localhost:3000/api/tasks');
    tasks = await r.json();
  } catch { console.log('! 平台未运行,学习地图只含里程碑骨架'); }
  const MS = {
    'M1': '捡回 SECS/GEM + 拆低代码黑盒',
    'M2': '全厂数据流 + RAG 评测',
    'M3': '纵深 RCMS + Agent 排障',
    'M4-6': '辐射外围 + 生产级 + 影响力'
  };
  const tnodes = [{ id: 'root', label: 'EAP 业务大脑', sublabel: '六个月 · 双轨并进' }];
  for (const [ph, desc] of Object.entries(MS)) {
    tnodes.push({ id: ph, label: ph, parent: 'root', sublabel: desc });
    tasks.filter(t => t.phase === ph).forEach(t =>
      tnodes.push({ id: `t${t.id}`, label: t.title, parent: ph, sublabel: `W${t.week} · ${t.category} · ${t.estimated_min}min` }));
  }
  const candidate = {
    schema_version: 1, diagram_type: 'tree',
    meta: {
      title: '六个月学习地图', subtitle: 'M1-M6 里程碑 × 38 个实战任务 · 数据源平台任务库',
      locale: 'zh-CN', quality_profile: 'standard', visual_preset: 'blueprint',
      feedback_links: false, output: 'learning-map.html'
    },
    nodes: tnodes
  };
  finalize('tree', candidate, 'learning-map.html', 'standard');
}

if (!args.includes('--learn-only')) genSystemMap();
if (!args.includes('--map-only')) await genLearningMap();
console.log('完成。产物目录:', OUT_DIR);