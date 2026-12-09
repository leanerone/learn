---
key: et-eap-ec
name: ET EAP EC 机台通讯
type: system
scope: core
status: draft
---

# ET EAP EC（Etch Equipment Automation Program - Equipment Communication）

## 职责（用自己的话写）

我日常维护的核心：VB task driver 与蚀刻机台交换数据、下基础命令；收集机台资料向 RCMS / MES / FDC / APC / SPC 打消息。
**待填**：把"复制机台"时改的每个配置项的含义写清楚——这是从会做到懂的第一步。

## 上下游与消息

- 下游：机台（SECS/GEM over HSMS）
- 上游/平级：RCMS（配方）、MES（过站）、FDC（制程数据）、APC（控制）、SPC（统计）
- 待填：实际消息清单（SxFy + 触发时机 + 携带数据），先记最常打的 10 条

## 典型故障

（从真实工单积累，链接 cases/）

## 待搞清的问题

- [ ] HSMS 连接状态机：NOT CONNECTED / NOT SELECTED / SELECTED 各阶段发生什么？断线重连谁负责？
- [ ] S1F13/F14 建立通讯、S1F17/F18 上线请求的完整握手流程？
- [ ] S2F41 主机命令：我厂常用哪些 CPNAME？机台侧怎么响应？
- [ ] S6F11 事件报告：哪些事件会触发？CEID 和报告内容的映射在哪配置？
- [ ] 复制一台蚀刻机台时，到底复制了哪些东西（驱动配置/CEID 映射/配方关联/点位表）？每项为什么？
- [ ] 消息打给 FDC/SPC 的数据格式和时机？丢了会怎样？

## 我的笔记

（边学边填，注明日期）