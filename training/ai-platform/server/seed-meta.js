const db = require('./db');

const resources = [
  // C# AI 技术栈(v2 主线)
  {category:'C# AI', title:'Semantic Kernel 官方文档', author:'Microsoft', url:'https://learn.microsoft.com/semantic-kernel/', description:'C# AI SDK:聊天/记忆/Function Calling/向量检索/RAG', language:'en', tags:JSON.stringify(['官方','主线'])},
  {category:'C# AI', title:'ASP.NET Core 文档', author:'Microsoft', url:'https://learn.microsoft.com/aspnet/core', description:'Web API + SSE 流式输出', language:'en', tags:JSON.stringify(['官方'])},
  {category:'C# AI', title:'Secs4Net:C# SECS/GEM 开源实现', author:'secs4net', url:'https://github.com/secs4net/secs4net', description:'M1 SECS 解析器的编解码参考,读源码不整包依赖', language:'en', tags:JSON.stringify(['源码','SECS'])},
  {category:'C# AI', title:'Ollama 本地模型', author:'Ollama', url:'https://ollama.com', description:'高敏感场景本地模型备选', language:'en', tags:JSON.stringify(['本地模型'])},
  {category:'EAP 协议', title:'SEMI 标准目录(E5/E30/E37)', author:'SEMI', url:'https://www.semi.org/en/standards', description:'SECS-II/GEM/HSMS 官方定义,优先找厂内公开资料', language:'en', tags:JSON.stringify(['官方','协议'])},

  // MCP 教程
  {category:'MCP', title:'鱼皮 AI 资源大全:MCP 百科与教程', author:'鱼皮', url:'https://github.com/liyupi/ai-guide', description:'Agent Skills / RAG / MCP / A2A 知识百科 + 教程索引,中文', language:'zh', tags:JSON.stringify(['入门','实战'])},
  {category:'MCP', title:'MCP 官方文档', author:'Anthropic', url:'https://modelcontextprotocol.io', description:'协议规范、SDK、Server 列表的官方文档', language:'en', tags:JSON.stringify(['官方','规范'])},
  {category:'MCP', title:'Anthropic MCP Servers 仓库', author:'Anthropic', url:'https://github.com/modelcontextprotocol/servers', description:'官方 MCP Server 列表,直接抄作业', language:'en', tags:JSON.stringify(['官方','源码'])},

  // AI 工具
  {category:'AI 工具', title:'GitHub Copilot 官方文档', author:'GitHub', url:'https://docs.github.com/copilot', description:'Agent / Edit / Workspace 全在这', language:'en', tags:JSON.stringify(['官方'])},
  {category:'AI 工具', title:'DeepSeek 官方文档', author:'DeepSeek', url:'https://platform.deepseek.com/docs', description:'API、SDK、最佳实践', language:'zh', tags:JSON.stringify(['官方'])},
  {category:'AI 工具', title:'OpenAI Codex 官方仓库', author:'OpenAI', url:'https://github.com/openai/codex', description:'README 是最好的入门', language:'en', tags:JSON.stringify(['官方'])},

  // 鱼皮开源精选(架构参考)
  {category:'鱼皮开源', title:'ai-guide:AI 资源大全 + Vibe Coding 教程', author:'鱼皮', url:'https://github.com/liyupi/ai-guide', description:'22k+ star,Prompt 大全 / AI 工具用法 / 开发框架教程', language:'zh', tags:JSON.stringify(['资源'])},
  {category:'鱼皮开源', title:'codefather:编程宝典与学习路线', author:'鱼皮', url:'https://github.com/liyupi/codefather', description:'AI 应用开发 / AI Agent 学习路线,对照 M2-M3', language:'zh', tags:JSON.stringify(['路线'])},
  {category:'鱼皮开源', title:'ai-code-helper:LangChain4j 全栈(架构参考)', author:'鱼皮', url:'https://github.com/liyupi/ai-code-helper', description:'RAG/MCP/Tool Calling/Guardrail/SSE 的工程组织方式值得抄;本地参考在 practice/_reference/', language:'zh', tags:JSON.stringify(['架构参考','Java'])},
  {category:'鱼皮开源', title:'yu-ai-agent:Spring AI 超级智能体(架构参考)', author:'鱼皮', url:'https://github.com/liyupi/yu-ai-agent', description:'ReAct 自主规划智能体 / PgVector / Ollama 本地部署', language:'zh', tags:JSON.stringify(['架构参考','Java'])},
  {category:'鱼皮开源', title:'sql-mother:SQL 闯关自学', author:'鱼皮', url:'https://github.com/liyupi/sql-mother', description:'浏览器闯关零安装,排障 SQL 基本功;在线版 sqlmother.yupi.icu', language:'zh', tags:JSON.stringify(['SQL','实战'])},
  {category:'鱼皮开源', title:'mianshiya:面试鸭题库', author:'鱼皮', url:'https://github.com/liyupi/mianshiya', description:'含 AI Agent / RAG / MCP 面试题;在线版 mianshiya.com', language:'zh', tags:JSON.stringify(['面试'])},
  {category:'鱼皮开源', title:'yupi-skill:个人经验蒸馏成 Agent Skill', author:'鱼皮', url:'https://github.com/liyupi/yupi-skill', description:'照着写自己的 eap-代码审查-SKILL.md', language:'zh', tags:JSON.stringify(['Skill','范本'])},
];

// v2 自检题:SECS/GEM + CIM 业务 + AI 工程深度
const quizzes = [
  {category:'SECS/GEM', question:'HSMS 连接 TCP 建立后,要经过什么才能进入 SELECTED 状态?',
   options:JSON.stringify(['直接发 S1F1', 'Select.req / Select.rsp 握手', 'Linktest 心跳三次', 'S1F13 建立通讯']),
   answer:1, explanation:'TCP 连接后是 NOT SELECTED,必须 Select.req/rsp 成功才进 SELECTED,之后才能发数据消息'},
  {category:'SECS/GEM', question:'Linktest.req/rsp 的作用是?',
   options:JSON.stringify(['建立 TCP 连接', '心跳保活,检测链路是否还活着', '下载配方', '上报事件']),
   answer:1, explanation:'Linktest 是 HSMS 层心跳,超时未响应视为断线——Driver 可靠性设计的关键点'},
  {category:'SECS/GEM', question:'S2F41 携带的是什么?',
   options:JSON.stringify(['报警列表', '主机命令:CPNAME + 参数', '配方内容', '事件报告']),
   answer:1, explanation:'S2F41 = Host Command Send,CPNAME 指定命令(如 START/STOP),机台以 S2F42 响应'},
  {category:'SECS/GEM', question:'S6F11 事件报告里,标识"发生了哪个事件"的字段是?',
   options:JSON.stringify(['CEID', 'RPTID', 'SVID', 'ECID']),
   answer:0, explanation:'CEID = Collection Event ID;报告内容由 S2F33 定义、S2F35 链接、S2F37 启用'},
  {category:'SECS/GEM', question:'GEM 控制状态在 LOCAL 模式时,意味着?',
   options:JSON.stringify(['机台离线', '操作员在机台本地控制,主机命令受限', '主机完全控制', '通讯断开']),
   answer:1, explanation:'ONLINE 分 REMOTE(主机可控)和 LOCAL(本地优先)——排障时先看控制状态再查消息'},
  {category:'SECS/GEM', question:'配方下载通常用哪组消息?',
   options:JSON.stringify(['S1F1/F2', 'S5F1/F2', 'S7F3/F4(配合 S7F1/F2 加载请求)', 'S6F11/F12']),
   answer:2, explanation:'S7F1/F2 请求加载,S7F3/F4 发送配方体;大配方分块发送——RCMS 链路的核心消息'},
  {category:'CIM 业务', question:'FDC 和 SPC 的本质分工是?',
   options:JSON.stringify(['FDC 管配方,SPC 管报警', 'FDC 实时侦测拦截,SPC 事后统计判异', 'FDC 管搬运,SPC 管过站', '两者完全相同']),
   answer:1, explanation:'FDC 用 trace 数据实时侦测(秒级拦截),SPC 用控制图统计判异(批次级趋势)——时间尺度不同'},
  {category:'CIM 业务', question:'排障的第一步应该是?',
   options:JSON.stringify(['重启服务', '保留现场,建立时间线', '直接改代码', '问 AI 要答案']),
   answer:1, explanation:'先保现场和时间线(哪个系统哪个时刻发生了什么),否则根因证据就丢了——案例库五段法的核心'},
  {category:'CIM 业务', question:'配方版本不一致时,正确的机制是?',
   options:JSON.stringify(['机台自己决定跑哪个', '下载前校验拦截并报错,而不是跑完再查', 'MES 自动覆盖', '忽略,反正差不多']),
   answer:1, explanation:'校验必须在执行前(下载时比对版本/Checksum),这是 RCMS 存在的核心价值'},
  {category:'AI 工程', question:'RAG 为什么要建评测集?',
   options:JSON.stringify(['应付检查', '量化检索质量,让迭代有依据而不是凭感觉', '训练模型', '生成知识库']),
   answer:1, explanation:'没有评测集的 RAG 只是 demo;命中率/引用正确率可量化,才能定位是分块/嵌入/检索哪环的问题'},
  {category:'AI 工程', question:'RAG 分块(chunking)策略主要影响什么?',
   options:JSON.stringify(['模型温度', '检索命中率:块太大噪声多,太小丢上下文', 'API 价格', '前端样式']),
   answer:1, explanation:'按语义结构分块(如知识图谱的五段)通常优于固定长度——M2 要对比实验的正是这个'},
  {category:'AI 工程', question:'Semantic Kernel 里 ChatHistory 的作用是?',
   options:JSON.stringify(['存储向量', '维护多轮对话上下文(记忆)', '调用工具', '渲染页面']),
   answer:1, explanation:'ChatHistory 管理对话消息序列,是"多轮记忆"的载体;持久化它才能跨会话记忆'},
  {category:'AI 工程', question:'AI 打字机效果用 SSE 而不是 WebSocket,因为?',
   options:JSON.stringify(['SSE 更快', '只需服务端单向推送,SSE 更简单且走标准 HTTP', 'WebSocket 不支持流式', 'SSE 能双向通信']),
   answer:1, explanation:'生成式回答是单向流,SSE 基于 HTTP 更简单、易穿透代理;需要双向实时才上 WebSocket'},
  {category:'AI 工程', question:'多 Agent 协作什么时候真需要?',
   options:JSON.stringify(['任何时候,越多越聪明', '子任务可并行且需要独立上下文/专职分工时', '单 Agent 太便宜时', '领导要求时']),
   answer:1, explanation:'大多数场景单 Agent + 好工具就够;多 Agent 的代价是协调复杂度和错误传播——学会判断而不是跟风'},
  {category:'AI 工程', question:'为什么说领域知识是 AI 时代的护城河?',
   options:JSON.stringify(['AI 写代码慢', 'AI 不懂你厂消息的业务语义,懂协议+业务的人才能验证和驾驭 AI 产出', '领域知识不能写进文档', 'AI 即将取代所有工程师']),
   answer:1, explanation:'代码生成变便宜后,稀缺的是"知道什么是对的"——SECS/GEM 语义、产线业务规则正是你的优势'},
];

const insertRes = db.prepare(`INSERT INTO resources (category, title, author, url, description, duration, language, tags) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
const insertQuiz = db.prepare(`INSERT INTO quiz_questions (category, question, options, answer, explanation) VALUES (?, ?, ?, ?, ?)`);

const seedPromise = (async () => {
  await db.initDb();
  // 资源:增量补齐(按 title 去重)
  for (const r of resources) {
    const exist = db.prepare('SELECT id FROM resources WHERE title = ?').get(r.title);
    if (!exist) insertRes.run(r.category, r.title, r.author, r.url, r.description, r.duration || null, r.language, r.tags);
  }
  // 清理旧入门资源(占位链接时代的分类)
  db.exec("DELETE FROM resources WHERE category IN ('DSH','Codex','Copilot','Continue')");
  // 题库:v2 迁移(检测是否有 SECS/GEM 题)
  const v2 = db.prepare("SELECT COUNT(*) as c FROM quiz_questions WHERE category = 'SECS/GEM'").get();
  if (!v2 || v2.c === 0) {
    db.exec('DELETE FROM quiz_attempts');
    db.exec('DELETE FROM quiz_questions');
    for (const q of quizzes) insertQuiz.run(q.category, q.question, q.options, q.answer, q.explanation);
    console.log(`✓ v2 自检题:已插入 ${quizzes.length} 题(旧入门题已清理)`);
  }
  console.log(`✓ 资源库:${db.prepare('SELECT COUNT(*) as c FROM resources').get().c} 条`);
})();

module.exports = {};
module.exports.ready = seedPromise;