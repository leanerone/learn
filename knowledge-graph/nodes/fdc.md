---
key: fdc
name: FDC 故障侦测与分类
type: system
scope: adjacent
status: draft
---

# FDC（Fault Detection & Classification）

## 职责

行业通用：实时采集机台制程数据（trace），用模型/规则侦测异常并分类，拦截不良品。
**我厂实际待填**：EC 打给 FDC 的数据内容/频率/格式？FDC 报警后谁处置？

## 上下游与消息

- EC → FDC：制程 trace 数据（S6Fxx 或专用接口）
- FDC → MES/EAP：异常拦截、Hold 批次
- 待填：实际链路

## 待搞清的问题

- [ ] FDC 的侦测模型谁建、谁维护？和 APC 的分工？
- [ ] 一条 trace 数据从机台到 FDC 模型输入，经过哪些转换？
- [ ] FDC 误报时现场怎么处置？我要配合查什么？

## 我的笔记
