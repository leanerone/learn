# learn — EAP 工程师的 AI 学习库

> 面向半导体 EAP/CIM 工程师：从 AI 认知 → 动手实战 → 晋升证据的完整闭环。
> 理论自己写，实战借开源（鱼皮项目 EAP 化改造），进度平台化。

## 🗺 仓库导航

| 目录 | 内容 | 什么时候看 |
|---|---|---|
| `AI-Knowledge-System.md` | AI 6 层知识体系（PLC→LLM 类比） | 入门第一份必读，≈30 min |
| `Personal-AI-Assistant-Knowledge-Base.md` | 个人 AI 助手知识库 | 搭自己的工作流时 |
| `Self-Assessment-Quiz.md` | 10 题自测 + 诊断分级 | 每学完一阶段测一次 |
| `docs/eap-engineer-career-roadmap.md` | 阶段 0-5 学习/实战/晋升路线 | 定计划、查过关标准 |
| `docs/eap-cim-ai-report.md` | EAP/CIM × AI 调研报告 | 找选题、写分享 |
| `EAP-AI-Lecture-Script.md` / `.html` | 内部分享讲稿 | 教别人（最好的学习） |
| `practice/` | **动手实战**（3 个项目任务卡） | 每周实战时间 |
| `refs/resources.md` | 鱼皮开源资源精选索引 | 查字典、找教程 |
| `training/ai-platform/` | 自建学习平台（资源/题库/任务） | 每周节奏的中枢 |
| `training/ai-coding-share/` | AI Coding 分享讲师手册 | 准备培训 |
| `skill/` | 4 个上游 Agent Skill 技能包（ppt-master / frontend-slides / codex-ppt / guizang，共 174MB，建议瘦身为引用，见下） | 做 PPT / 写自己的 EAP Skill |

## 🚀 快速开始

```bash
# 学习平台（资源库 + 题库 + 任务）
cd training/ai-platform && npm install && npm run dev
```

## 📈 进度看板（每周日更新）

| 阶段 | 主题 | 状态 | 过关证据 |
|---|---|---|---|
| 0 | 基线 + 安全红线 | ⬜ 未开始 / 🔄 进行中 / ✅ | |
| 1 | 设备通讯与状态模型 | | |
| 2 | 异常下也可靠（Driver 分层/测试） | | |
| 3 | CIM 业务 + SQL 排障（→ practice/03） | | |
| 4 | 数据与 AI 试点（→ practice/01、02） | | |
| 5 | 晋升证据库 | | |

自测得分记录：

| 日期 | Quiz 得分 | 诊断 | 下一步 |
|---|---|---|---|
| | /10 | | |

## 🔁 每周学习循环（四步）

1. **读**：一个概念（本库知识体系 + `refs/resources.md` 对应延伸）
2. **跑**：`practice/` 里一个小任务（跑通 → EAP 化改造）
3. **测**：平台答题 / Quiz，更新上面的得分记录
4. **证**：在任务卡的"证据库记录"里写一条（做了什么 / 产线价值 / 晋升材料一句话）

## ⚠️ 安全红线

- 真实产线数据、客户代码、工艺参数一律不出厂、不进 AI 对话、不进 git
- 练习全部用模拟/脱敏数据；API Key 用环境变量，不提交

## 📦 skill/ 瘦身建议（待决定）

`skill/` 里整包放了 4 个上游技能仓库（ppt-master-main 1.3 万文件、frontend-slides-main、codex-ppt-skill-main、guizang-ppt-skill-main），合计约 174MB，占仓库体积 99%。
建议：从 git 跟踪中移除，只在 `refs/resources.md` 保留上游链接，需要时单独 clone 到本地（gitignore）。
本地已用 partial clone + skip-worktree 跳过这些文件，日常学习不受影响。