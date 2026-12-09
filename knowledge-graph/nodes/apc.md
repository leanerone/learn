---
key: apc
name: APC 先进制程控制
type: system
scope: adjacent
status: draft
---

# APC（Advanced Process Control）

## 职责

行业通用：Run-to-Run 控制、反馈/前馈调节工艺参数（如蚀刻速率补偿），稳定制程。
**我厂实际待填**：我维护的 EC 与 APC 的消息交互是什么？参数下发走哪条链路？

## 上下游与消息

- EC → APC：量测/制程数据
- APC → EC → 机台：调整后的工艺参数
- 待填：实际消息与触发时机

## 待搞清的问题

- [ ] APC 调整参数的完整闭环：量测 → 计算 → 下发 → 验证？
- [ ] APC 下发的参数和 RCMS 配方是什么关系（覆盖？偏移？）
- [ ] 控制回路出问题时怎么定位是 APC 算错还是 EC 传错？

## 我的笔记
