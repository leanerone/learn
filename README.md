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
| `training/ai-platform/` | 平台：知识图谱界面 + 资源 + 题库 + 打卡 | http://localhost:3000 |
| `refs/resources.md` | 学习资源索引（C# AI 栈 + 鱼皮架构参考） | 查字典 |
| `archive/` | 入门期资料归档（知识体系/讲稿/自测/v1 路线/调研报告），给新人扫盲用 | 培训新人 |
| `skill/` | 4 个上游技能包（174MB，建议瘦身为引用） | 做 PPT |

## 🚀 快速开始

```bash
cd training/ai-platform && npm install && npm run dev
# 打开 http://localhost:3000 → 🕸️ 知识图谱
```

### 交互可视化（Archify 驱动）

平台内嵌两张交互图（深色 blueprint 风格，节点可点击展开）：
- **全厂系统地图**（知识图谱页）：从 `knowledge-graph/` 数据自动生成，编辑节点保存后自动重生成
- **六个月学习地图**（总览页）：M1-M6 里程碑 × 38 任务

```bash
bash scripts/setup-archify.sh   # 首次安装渲染工具到 tools/archify(gitignore,约6.5MB)
node scripts/gen-visuals.mjs    # 手动重新生成两张图
```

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