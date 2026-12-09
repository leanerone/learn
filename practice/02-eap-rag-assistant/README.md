# 实战 02：EAP 设备排障 AI 助手（主线项目）

> 对应路线图阶段 4"三个可选作品" / 知识体系 L6 应用层
> 上游项目：https://github.com/liyupi/ai-code-helper （Spring Boot 3.5 + Java 21 + LangChain4j + Vue 3）
> 进阶参考：https://github.com/liyupi/yu-ai-agent （Spring AI + ReAct 智能体）
> 预计投入：4-6 周，每周 2 次 × 90 分钟

## 为什么选它

小而精，一个项目串联企业级 AI 开发全部核心概念：
AI Service 声明式开发 / 对话记忆 / 结构化输出 / RAG / Tool Calling / MCP / Guardrail / SSE 流式。
每个模块都能在你的 6 层知识体系里找到位置。

## 环境准备

- JDK 21+、Maven 3.6+、Node 16+
- 阿里云百炼通义千问 API Key：https://dashscope.aliyun.com/
- 配套教程：B 站 https://www.bilibili.com/video/BV1X4GGziEyr

## 第一步：原样跑通（第 1 周）

```bash
# 上游代码 clone 到本目录（已 gitignore，不进你的仓库）
git clone --depth 1 https://github.com/liyupi/ai-code-helper.git
cd ai-code-helper
# 编辑 src/main/resources/application.yml 填入 API Key
mvn spring-boot:run
# 另开终端
cd ai-code-helper-frontend && npm install && npm run dev
# 浏览器打开 http://localhost:5173
```

跑通后按模块读源码，对照笔记（每个模块写 3 行"它是什么/怎么工作/EAP 里对应什么"）：

| 模块 | 源码位置 | 你的知识体系对应 |
|---|---|---|
| AI Service | `ai/AiCodeHelperService.java` | L4 交互层 |
| 对话记忆 | ChatMemory 配置 | L2 上下文窗口 |
| RAG | `ai/rag/RagConfig.java` | L5 工作流层 |
| Tool Calling | `ai/tools/InterviewQuestionTool.java` | L5 MCP/工具 |
| Guardrail | `ai/guardrail/SafeInputGuardrail.java` | 厂内合规红线 |
| SSE 流式 | `controller/AiController.java` | L6 应用层 |

## 第二步：EAP 化改造（第 2-5 周，每周一个改造）

1. **RAG 知识库替换**：把求职文档换成你整理的 EAP 知识（SECS/GEM 协议笔记、设备报警手册、脱敏后的排障 SOP）→ 变成"设备排障问答助手"
2. **Tool Calling 改造**：把面试题爬虫工具换成实战 01 写的 `eap-log` MCP 工具（查报警/查日志）
3. **Guardrail 强化**：加入产线敏感词拦截（客户名、工艺参数关键词），写进你的合规清单
4. **结构化输出**：让 AI 输出标准 RCA 报告格式（现象→时间线→根因→对策），对照你 roadmap 7.4 的跨系统 RCA 方法

## 安全红线（全程有效）

- 只用模拟/脱敏数据，真实产线数据不出厂
- API Key 不提交进 git（用环境变量或 local 配置）
- 改造代码提交到本目录 `eap-assistant/`，上游原始代码不提交

## 过关标准

- [ ] 原版跑通 + 6 个模块源码笔记
- [ ] 4 项 EAP 化改造完成，能演示"问报警 → 查日志 → 出 RCA 报告"完整链路
- [ ] 产出一篇可分享的文档（喂给 training/ai-coding-share）
- [ ] 证据库记录：可写进晋升材料的项目描述一段

## 证据库记录模板

> 日期：____ 做了什么：____ 产线价值：____ 一句话晋升材料：____