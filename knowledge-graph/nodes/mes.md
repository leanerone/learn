---
key: mes
name: MES 制造执行系统
type: system
scope: adjacent
status: draft
---

# MES（Manufacturing Execution System）

## 职责

行业通用：在制品（WIP）管理、工单/批次过站（Track In/Out）、产品流程定义、派工。
**我厂实际待填**：用的哪家 MES？过站消息格式？和 EAP 的自动化过站接口？

## 上下游与消息

- EC → MES：过站请求、机台状态、批次进出
- MES → RCMS/EAP：工单信息、产品/配方指定
- 待填：实际接口与消息

## 待搞清的问题

- [ ] 一个 Lot 从投片到出片，MES 里经历哪些状态？
- [ ] 自动过站失败时 MES/EAP 各承担什么责任？怎么查？
- [ ] MES 和 RCMS 谁持有配方主数据？

## 我的笔记
