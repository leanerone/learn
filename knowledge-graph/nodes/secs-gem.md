---
key: secs-gem
name: SECS/GEM 协议
type: protocol
scope: core
status: draft
---

# SECS/GEM（SEMI E5/E30）

## 职责

机台与主机通讯的标准语言：SECS-II 定义消息（Stream/Function + 数据项），GEM 定义机台行为模型（状态机、事件、报警、配方管理、载具管理）。
**这是护城河节点**：AI 写代码便宜了，懂协议语义的人更值钱。

## 核心概念清单（M1 逐个捡回）

- [ ] HSMS 连接状态机与 Select/Linktest 心跳
- [ ] S1F1/F2 在线确认、S1F13/F14 建立通讯、S1F17/F18 上线
- [ ] S2F41/F42 主机命令与响应
- [ ] S5F1/F2 报警报告
- [ ] S6F11/F12 事件报告（CEID → 报告映射）
- [ ] S7F1-F6 配方下载/校验/删除
- [ ] S2F33/F35/F37 定义报告/链接事件/启用事件
- [ ] GEM 状态模型：控制状态（ONLINE/REMOTE/LOCAL）、处理状态

## 学习载体

practice/01-secs-parser：用 C# 写解析器，解码脱敏日志，边写边学。
参考开源库：Secs4Net（C# SECS/GEM 实现）。

## 我的笔记
