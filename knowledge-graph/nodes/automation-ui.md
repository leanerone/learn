---
key: automation-ui
name: AutomationUI 现场上下货平台
type: system
scope: core
status: draft
---

# AutomationUI（现场上下货 / Load Port 操作平台）

## 职责（用自己的话写）

现场操作员上下货（Load/Unload）的入口平台。
**待填**：它和 EAP/EC 的调用关系、和 MES 过站的联动、和 AMHS（自动搬运）的边界。

## 上下游与消息

- 待填：操作员点"上货"后，系统间实际发生的完整调用链（UI → ? → EC → 机台 → MES）
- 待填：与 OHT/AGV 等搬运系统的交互（如有）

## 典型故障

（从真实工单积累，链接 cases/）

## 待搞清的问题

- [ ] 一次上货从点击到机台开始跑，经过几个系统、几步校验？哪步最容易卡？
- [ ] Load Port 状态（LP 状态机）谁维护？和机台 E87 载具管理什么关系？
- [ ] 上下货失败时错误码从哪来、到哪去？现场看到的提示对应哪层日志？
- [ ] 它和 MES 的 Track In/Out 是谁触发谁？
- [ ] 现场最常报的 3 类问题是什么？根因分布？

## 我的笔记

（边学边填，注明日期）