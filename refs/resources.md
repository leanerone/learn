# refs/resources.md — 学习资源精选索引

> 原则：**引用不搬运**。这里只存链接和"怎么用"，不把第三方仓库整包塞进本项目。
> 2026-12 更新：主力技术栈 C#（.NET 8 + Semantic Kernel），鱼皮 Java 项目降为参考。

## 0. C# AI 技术栈（当前主线）

| 资源 | 用途 |
|---|---|
| [Semantic Kernel 文档](https://learn.microsoft.com/semantic-kernel/) | 微软官方 C# AI SDK：聊天/记忆/Function Calling/向量检索/RAG |
| [ASP.NET Core 文档](https://learn.microsoft.com/aspnet/core) | Web API + SSE 流式 |
| [Secs4Net](https://github.com/secs4net/secs4net) | C# SECS/GEM 开源实现，M1 解析器的编解码参考 |
| [SEMI 标准目录](https://www.semi.org/en/standards) | E5(SECS-II)/E30(GEM)/E37(HSMS) 官方定义（部分需付费，优先找厂内公开资料） |
| [Ollama](https://ollama.com) | 本地模型，高敏感场景备选 |

## A. 资源引用层（查字典用，填充平台资源库）

| 仓库 | ⭐ | 用途 | 对应本项目 |
|---|---|---|---|
| [ai-guide](https://github.com/liyupi/ai-guide) | 22.7k | AI 资源大全 + Vibe Coding 零基础教程；Agent Skills / RAG / MCP / A2A 百科；Prompt 大全 | `knowledge/AI-Knowledge-System.md` L2-L5 层的延伸阅读 |
| [codefather](https://github.com/liyupi/codefather) | 9.2k | 编程宝典：Java / AI 应用开发 / AI Agent 学习路线 | `docs/eap-engineer-career-roadmap.md` 阶段 4-5 对齐 |
| [free-programming-resources](https://github.com/liyupi/free-programming-resources) | 3.8k | 免费编程资源大全（书籍 / 工具 / 面试题） | 阶段 1-3 计算机基础与 SQL 资源 |
| [mianshiya](https://github.com/liyupi/mianshiya) | 6.1k | 面试鸭题库（含 AI Agent / RAG / MCP 面试题）；在线版 https://www.mianshiya.com | 阶段 5 晋升 / 面试证据库 |
| [coder-resume-guide](https://github.com/liyupi/coder-resume-guide) | 132 | 保姆级程序员简历指南（含 AI 项目高分写法） | 阶段 5 晋升材料 |

## B. 实战项目层（clone 跑通 → EAP 化改造）

| 仓库 | ⭐ | 技术栈 | 角色 |
|---|---|---|---|
| [ai-code-helper](https://github.com/liyupi/ai-code-helper) | 776 | Spring Boot 3.5 + Java 21 + LangChain4j + Vue 3 | **架构参考**（已降级，主力改 C#）：RAG / MCP / Tool Calling / Guardrail / SSE 的工程组织方式值得抄。本地代码在 `practice/_reference/ai-code-helper/`（gitignore） |
| [yu-ai-agent](https://github.com/liyupi/yu-ai-agent) | 2.8k | Spring Boot 3 + Spring AI + Vue 3 | **架构参考**：ReAct 自主规划智能体 YuManus、PgVector 向量检索、Ollama 本地部署 |
| [sql-mother](https://github.com/liyupi/sql-mother) | 4.5k | Vue 3 + sql.js (WASM) | SQL 闯关自学，零安装；在线版 http://sqlmother.yupi.icu 。服务阶段 3 SQL 排障训练 |
| [yu-ai-learn](https://github.com/liyupi/yu-ai-learn) | 157 | Taro + FastAPI + DeepSeek | AI 闯关学习小程序：参考其出题 / 闯关 / 复盘机制升级 `training/ai-platform` |
| [coder-test](https://github.com/liyupi/coder-test) | 207 | Spring Boot 3 + LangChain4j + Vue 3 | AI 技术练兵场：参考 AI 生成关卡 + 成长记录设计 |

配套教程（ai-code-helper）：
- B 站视频：https://www.bilibili.com/video/BV1X4GGziEyr
- 文字教程：https://mp.weixin.qq.com/s/7cNh7ndeiWiHBjnkTkz_Zg
- 课程主页：https://www.codefather.cn/course/1943267371799080961

## C. 模式借鉴层（读源码提炼，不必跑通）

| 仓库 | ⭐ | 借鉴什么 | 落到哪 |
|---|---|---|---|
| [yupi-skill](https://github.com/liyupi/yupi-skill) | 467 | 把个人经验蒸馏成 Agent Skill 的写法 | 写自己的 `skill/eap-代码审查-SKILL.md` |
| [yu-auto-reply](https://github.com/liyupi/yu-auto-reply) | 887 | 中介者 / 工厂 / 策略模式解耦监控者与回答者 | 阶段 2 Driver 分层设计 |
| [design-pattern-guide](https://github.com/liyupi/design-pattern-guide) | 194 | 23 种设计模式 + JDK/Spring 源码解析 + 面试题 | 阶段 2 可靠性主题 |
| [yuzi-generator](https://github.com/liyupi/yuzi-generator) | 669 | FreeMarker 模板代码生成、命令模式 | 阶段 2 过关作品：新机台上线数据包生成器 |
| [yu-rpc](https://github.com/liyupi/yu-rpc) | 606 | 手写 RPC：自定义协议 / 编解码 / 粘包半包 / SPI | 阶段 1 设备通讯心智模型的对照读物 |

## 使用规则

1. 每周只推进 **1 个主线实战任务**，其余仓库当字典查，不贪多。
2. clone 到本地的第三方代码一律放 `practice/*/` 下并 gitignore，自己的改造笔记和代码单独提交。
3. 每学完一个项目，在 `refs/` 或平台里记一条"证据"：做了什么、EAP 场景价值、可写进晋升材料的一句话。