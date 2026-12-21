# TS Agent Lab · 用 12 个渐进步骤掌握 AI Agent 与现代 TypeScript

> 核心公式：**智能体 = 大模型（大脑） + 控制循环与工具策略（骨架）**

这个教学工程用**零运行时依赖的现代 TypeScript**，从最简单的 10 行对话函数出发，每一步只引入一个核心能力，演进到带守卫和状态机的工作流智能体。

## 为什么这套代码不像「Java 翻译版 TS」

很多从 Java 转来写 TS 的示例，会把 `interface + abstract class BaseAgent + static class Models + config.properties` 原样搬进 TypeScript。这套工程坚持地道现代 TS 惯用法：

- **函数优先，少写空壳类**：`ChatModel` 直接定义为 `(messages: readonly Message[]) => Promise<string>`；每个智能体用 `createXxxAgent(model)` 工厂函数返回对象字面量。
- **用闭包封装私有状态**：像 Step05 的记忆窗口与摘要，直接放在函数作用域里，比 `private` 字段更简洁。
- **用可辨识联合类型建模分支**：像 Step03 的 `ReActStep`、Step04 的 `ModelDecision`，让 TypeScript 编译器在 `if ('final' in parsed)` 时自动收窄类型。
- **标准 `.env` + 原生 `fetch`**：无需 `config.properties` 解析，也不引入任何第三方 SDK。

## 12 步学习路线

| 分组 | 步骤 | 核心能力 | 解决什么问题 |
|---|---|---|---|
| 基础内核 | Step 01 | 对话智能体 | 最小闭环：输入 → 模型 → 输出 |
| 基础内核 | Step 02 | 提示词工程 | 用三层 System Prompt 稳住角色与格式 |
| 基础内核 | Step 03 | ReAct 循环 | 让模型边想边调工具，把结果喂回继续推理 |
| 基础内核 | Step 04 | 工具调用 | 用泛型 Schema 约束工具参数并做边界校验 |
| 记忆与路由 | Step 05 | 记忆系统 | 多轮对话上下文 + 超限自动摘要压缩 |
| 记忆与路由 | Step 06 | 意图路由 | 先分类，再交给不同专家 Prompt 处理 |
| 知识与扩展 | Step 07 | RAG 检索增强 | 查本地知识库再回答，防止模型胡编 |
| 知识与扩展 | Step 08 | MCP 协议 | 通过 `tools/list` 和 `tools/call` 解耦外部能力 |
| 知识与扩展 | Step 09 | Skills 编排 | L0 目录常驻，L1 规范按需加载省 Token |
| 协作与生产化 | Step 10 | 多智能体协作 | 拆成 Planner / Executor / Reviewer 流水线 |
| 协作与生产化 | Step 11 | Loop 守卫 | 最大步数、超时、重复调用熔断保险丝 |
| 协作与生产化 | Step 12 | 工作流状态机 | 用显式节点与条件边拦截高风险动作 |

## 两种运行方式

- **Web 三栏教学台**：运行 `npm start`，打开 `http://127.0.0.1:3099`，左侧选步骤、中间发消息看执行轨迹、右侧对照阅读教程和真实源码。
- **命令行 CLI**：运行 `npm run cli -- run step03 "北京天气怎么样"`，或直接 `npm run cli` 进入交互模式。
- **切换真实模型**：复制 `.env.example` 为 `.env`，填入任意 OpenAI 兼容接口（也可以直接指向你本机的 `llm-proxy-monitor`，一边跑 Agent 一边抓包看完整请求）。
