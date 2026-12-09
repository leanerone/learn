// 归档讲义(只读):给「课程」页提供目录与正文,来源是仓库 archive/ 下的 markdown
const fs = require('fs');
const path = require('path');

const ARCHIVE_DIR = path.join(__dirname, '..', '..', '..', 'archive');

// 数组顺序即阅读顺序;desc 是一句话导读,level 是难度标签
const DOCS = [
  { file: 'AI-Knowledge-System.md', group: 'AI 入门', level: '入门', desc: '6 层架构讲清 AI 是什么、工具怎么装、怎么指挥 AI 干活。' },
  { file: 'Personal-AI-Assistant-Knowledge-Base.md', group: 'AI 入门', level: '入门', desc: '用 EAP 语境讲 AI:工具全景、四种交互方式、Skill / Agent / MCP 进阶三件套。' },
  { file: 'EAP-AI-Lecture-Script.md', group: 'AI 入门', level: '入门', desc: '60 分钟课件逐页讲稿:大词扫盲 → 概念衍生 → 工具协同 → EAP 落地。' },
  { file: 'Self-Assessment-Quiz.md', group: 'AI 入门', level: '入门', desc: '10 道题定位你在 6 层架构中的位置,附计分卡、诊断和行动建议。' },
  { file: 'eap-cim-ai-report.md', group: '行业调研', level: '进阶', desc: '标准与接口、先进 EAP 工程能力模型、厂商生态、公开案例与参考架构。' },
  { file: 'eap-engineer-career-roadmap.md', group: '行业调研', level: '参考', desc: '入门版路线(已被业务大脑路线取代),保留作参考。' }
];

// 独立 HTML 课件(新窗口打开),不在站内渲染
const SLIDES = [
  { title: 'EAP × AI · 启蒙课件', url: '/courses/eap-ai-lecture', desc: '39 页课件,配合讲稿使用,给新人扫盲。', minutes: 60 },
  { title: 'AI 工具实战教程', url: '/courses/ai-tools-tutorial', desc: 'MCP / Skill / Agent 的安装配置实操。', minutes: 30 },
  { title: 'AI 编程工具分享', url: '/courses/ai-coding-share/', desc: '45 分钟专题分享,附讲师手册。', minutes: 45 }
];

const byFile = Object.fromEntries(DOCS.map(d => [d.file, d]));

function readBody(file) {
  const src = fs.readFileSync(path.join(ARCHIVE_DIR, file), 'utf8');
  return src.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '');
}

// 目录项 + 由正文算出的标题 / 小节数 / 阅读时长(按每分钟 400 字估)
function describe(d) {
  const content = readBody(d.file);
  const words = (content.match(/[\u4e00-\u9fff]/g) || []).length + (content.match(/[A-Za-z0-9]+/g) || []).length;
  return {
    ...d,
    content,
    title: ((content.match(/^#\s+(.*)$/m) || [])[1] || d.file).trim(),
    chapters: (content.match(/^##\s+/gm) || []).length,
    minutes: Math.max(1, Math.ceil(words / 400))
  };
}

const docs = {
  // 目录(不含正文)
  list() {
    return DOCS.map(d => {
      const { content, ...meta } = describe(d);
      return meta;
    });
  },

  // 单篇正文(带与目录一致的元信息)
  get(file) {
    const d = byFile[file];
    return d ? describe(d) : null;
  },

  slides() {
    return SLIDES;
  }
};

module.exports = docs;
