# 知识图谱使用说明

> 这是「EAP 业务大脑」的知识源，**markdown 文件即数据库**，git 跟踪你的每一次认知增量。
> 平台（http://localhost:3000 → 知识图谱）直接读写本目录。

## 结构

```
knowledge-graph/
├── nodes/     # 每个系统/协议一个节点文件
├── cases/     # 故障案例库（脱敏！）
└── edges.json # 节点间关系（消息流/调用/依赖）
```

## 节点文件格式

frontmatter（`---` 之间）是元数据，正文是固定五段：

- `scope`: core（我负责）/ adjacent（上下游）/ outer（外围）
- `status`: draft（骨架）→ learning（在学）→ mastered（能讲给别人）
- 正文五段：**职责 / 上下游与消息 / 典型故障 / 待搞清的问题 / 我的笔记**

## 规则

1. 从 core 三节点（RCMS / ET-EAP-EC / AutomationUI）填起，再向外辐射
2. "待搞清的问题"是学习引擎——上班时带着问题追真实消息，下班填答案
3. 每周日复盘时更新 status；能不看资料讲给同事听才算 mastered
4. 案例库只放脱敏数据：机台号用 EQP-XXX 代替，工艺参数一律删除