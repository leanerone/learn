# learn — EAP 业务大脑

> 目标：把自己负责的系统（RCMS / ET EAP EC / AutomationUI）彻底搞明白，向外辐射全厂，
> 同时具备代码级 AI 开发能力（C#）。学习和产出合一：知识图谱 + 故障案例库 + AI 排障助手。
> 路线图：[docs/eap-business-brain-roadmap.md](docs/eap-business-brain-roadmap.md)（v2，2026-12 重规划）

## 🗺 仓库导航

| 目录 | 内容 | 什么时候用 |
|---|---|---|
| `docs/eap-business-brain-roadmap.md` | **六个月进阶路线（当前执行版）** | 定计划、查里程碑和过关标准 |
| `knowledge-graph/` | **业务知识图谱 + 故障案例库**（markdown，git 跟踪） | 每天上班带着问题填，周日更新状态 |
| `practice/01-secs-parser/` | C# SECS 消息解析器（M1） | 下班代码时间 |
| `practice/02-dify-to-code/` | Dify/n8n 工作流 C# 重写（M1） | 下班代码时间 |
| `practice/03-knowledge-rag/` | 知识图谱 RAG + 评测（M2） | M2 开始 |
| `training/ai-platform/` | 平台：学习路线 + 知识库 + 课程 + 资源 + 自检（纯 HTML/CSS/JS，无构建步骤） | http://localhost:3000 |
| `refs/resources.md` | 学习资源索引（C# AI 栈 + 鱼皮架构参考） | 查字典 |
| `archive/` | 入门期资料归档（知识体系/讲稿/自测/v1 路线/调研报告），给新人扫盲用 | 培训新人 |
| `skill/` | 4 个上游技能包（174MB，建议瘦身为引用） | 做 PPT |

## 🚀 快速开始

```bash
cd training/ai-platform && npm install && npm run dev
# 打开 http://localhost:3000 → 首页
```

平台页面：首页（继续学习 + 路线概览）、学习路线（里程碑 × 任务，任务可直接打卡）、知识库（系统节点文档 + 可编辑知识图谱 + 排障案例，「待搞清的问题」勾选后回写 md）、课程（`archive/` 讲义的站内阅读）、资源、自检、我的（笔记 / 进度 / 个人资料）。
首次进入自动建一个本地档案（可在「我的」里改名或切换）；顶部 `Ctrl K` 搜索全站，右上角切换深浅色。

### 交互可视化（站内原生知识图谱）

不依赖外部渲染工具，图谱直接由 `knowledge-graph/` 的数据在浏览器里自动整理，深浅色跟随站点主题：

- **全厂系统地图**（首页、知识库总览）：自动排成逻辑图，可切换思维导图，支持平移 / 缩放，点节点直接打开文档
- **图谱编辑器**（知识库 → 左侧「知识图谱」）：节点可拖动，关系可以直接在图上连线、增删改并标注是否已核实，也可以新建系统 / 协议 / 外部节点（如机台）；关系、外部节点和手工布局保存后写回 `knowledge-graph/edges.json`，节点文档仍在 `knowledge-graph/nodes/`
- **六个月学习地图**（学习路线页）：里程碑 × 任务自动生成思维导图，任务打卡状态直接反映在图上

`scripts/` 下的 Archify 脚本和 `training/ai-platform/client/visuals/` 的旧生成页已不再被平台引用，保留备查，确认不需要后可删除。

图 3（SECS/GEM 握手时序）和图 4（报警链路数据流）是 M1/M2 的学习产出，学到哪生成到哪。

## 📈 进度看板（每周日更新）

| 里程碑 | 主题 | 状态 | 过关作品 |
|---|---|---|---|
| M1 | 捡回 SECS/GEM + 拆低代码黑盒 | 🔄 进行中 | SECS 解析器 v1 + 手写问答 API + 核心节点 60% |
| M2 | 全厂数据流 + RAG 评测 | ⬜ | AI 问答上线 + 全厂系统地图 |
| M3 | 纵深 RCMS + Agent 排障 | ⬜ | 排障工作台 + 10 个案例 + 改善提案 |
| M4-6 | 辐射外围 + 生产级 + 影响力 | ⬜ | 同事真实使用 + SOP 体系 + 月度分享 |

知识图谱节点状态：

| 节点 | 状态 | 本周增量 |
|---|---|---|
| RCMS / ET-EAP-EC / AutomationUI | draft | |
| SECS/GEM / HSMS | draft | |
| MES / FDC / APC / SPC | draft | |

## 🔁 每周节奏（≈15h）

- 工作日上班 1h：贴真实工作填知识图谱（追消息、问为什么）
- 工作日下班 1h：C# 代码（practice/）
- 周六上午 3h：平台开发
- 周日晚上 2h：复盘 + 更新看板 + 准备分享

## ⚠️ 安全红线

- 真实产线数据、客户代码、工艺参数不出厂、不进外部 AI 对话、不进 git
- 案例/日志一律脱敏（机台号 EQP-XXX）；API Key 用环境变量

## 📦 skill/ 瘦身建议（待决定）

4 个上游技能仓库整包约 174MB，占仓库 99%。建议从 git 移除只留链接。
本地已用 partial clone + skip-worktree 跳过，日常不受影响。