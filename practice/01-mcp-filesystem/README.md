# 实战 01：写一个读设备日志的 MCP Server（入门）

> 对应知识体系 L5 工作流层 / 路线图阶段 4 前置
> 预计投入：2 个晚上（各 60 分钟）
> 前置：完成 `Self-Assessment-Quiz.md` 题 10（用 MCP 读 1 个文件）

## 目标

从零写一个最小 MCP Server，让 Copilot / Claude Code 能查询"设备日志"，
亲手验证你知识体系里的类比：**MCP = 设备通讯协议，Server = Driver**。

## 任务步骤

1. **跑通官方示例**（30 min）
   - 读 https://modelcontextprotocol.io 的 Quickstart
   - 跑通官方 filesystem server，在 Copilot Agent 模式里让它列目录、读文件
   - 参考仓库：https://github.com/modelcontextprotocol/servers
2. **写自己的 eap-log MCP Server**（60 min）
   - 技术栈随你：Node（@modelcontextprotocol/sdk）或 Python（mcp 包）
   - 暴露 2 个工具：
     - `list_alarms(date)` → 返回模拟设备报警列表
     - `get_log(equipment_id, time_range)` → 返回模拟 SECS/GEM 通讯日志片段
   - 数据先用本地 JSON 模拟（**严禁放真实产线数据**）
3. **接入工具验证**（30 min）
   - 在 Copilot / Claude Code 配置该 MCP Server
   - 提问："EQP-001 昨天上午报了哪些警？帮我分析可能原因"
   - 观察 AI 如何自动调用你的工具 → 这就是 Tool Calling 的底层

## 过关标准

- [ ] AI 能在对话中自动调用你写的 2 个工具并给出分析
- [ ] 能向同事讲清：MCP Host / Client / Server 三者关系（对照 EAP 的 Host / Driver / 设备）
- [ ] 代码提交到本目录（不含任何真实产线数据）

## 证据库记录模板

> 日期：____ 做了什么：____ 产线价值：____ 一句话晋升材料：____