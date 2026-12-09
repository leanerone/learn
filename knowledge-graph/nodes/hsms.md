---
key: hsms
name: HSMS 传输层
type: protocol
scope: core
status: draft
---

# HSMS（SEMI E37，TCP/IP 上的 SECS 传输）

## 职责

把 SECS-II 消息装进 TCP：10 字节头（长度+会话号+状态字节+消息类型）、连接状态机、心跳保活。

## 核心概念清单（M1）

- [ ] 状态机：NOT CONNECTED → CONNECTED(NOT SELECTED) → SELECTED
- [ ] Select.req/rsp、Separate.req、Linktest.req/rsp 的字节级格式
- [ ] 粘包/半包处理（10 字节头定界）——和 Driver 可靠性直接相关
- [ ] 断线重连策略：谁发起、间隔多少、SELECTED 丢失后事件怎么补

## 学习载体

practice/01-secs-parser 第一步就是解析 HSMS 头。

## 我的笔记
