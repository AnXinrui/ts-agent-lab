# TS Agent Lab · 12 个可以单独运行的智能体项目

想看模型如何回复一句话，从第 01 节开始。想知道工具结果怎么回到模型，对照第 03 和 04 节。想写一个能记住你名字的助手，直接打开第 05 节。

## 三分钟跑一次

准备 Node.js 22.18+ 或 24 LTS 和 npm。打开任意一节，点击「下载本节 ZIP」，解压并进入项目目录。若你已经克隆了整个仓库，先进入对应的 `lessons/stepXX` 目录。

```bash
npm ci
npm start
```

第一次安装后，每次改完代码只需要 `npm start`。不填 Key 就在本机运行 Mock。想自己出题，试试在第 03 节执行 `npm start -- "计算 128 * 36"`，看计算器返回的 4608 怎样变成回答。

## 学习地图

| 主题 | 项目 | 读代码时要回答的问题 |
|---|---|---|
| 对话 | Step 01 | 用户的一句话怎样变成 HTTP 请求？ |
| 提示词 | Step 02 | 怎样只改输出格式，保持角色不变？ |
| ReAct | Step 03 | 为什么执行完工具还要再问一次模型？ |
| 工具 | Step 04 | 同时查两张订单，怎样配对请求和结果？ |
| 记忆 | Step 05 | 原消息离开窗口后，名字存在哪里？ |
| 路由 | Step 06 | 分类结果不合法时让谁回答？ |
| RAG | Step 07 | 哪些段落得分最高？没证据时怎么办？ |
| MCP | Step 08 | 如何用两次 JSON-RPC 请求发现并调用工具？ |
| Skills | Step 09 | 为什么只读取一个 SKILL.md？ |
| 协作 | Step 10 | 规划、执行和评审分别能看到哪些消息？ |
| 守卫 | Step 11 | 如何中断还在等待的模型请求和工具调用？ |
| 工作流 | Step 12 | 如何挂起申请并在下一轮核对审批编号？ |

## 每节都是完整工程

在「项目源码」切换文件。先读 `src/main.ts` 看启动和参数，再读 `src/agent.ts` 看一次请求。`src/mock.ts` 是本地模型替身，`src/model.ts` 是真实接口。每节有自己的 `package.json`、锁文件、`tsconfig.json`、`.env.example` 和教程，不引用父目录的代码。

每个带引号的参数是一轮输入。输入能否跨轮保留，取决于会话函数保存了什么。`messages` 发给模型；`emit` 发给终端或教学台。打印一条事件并不会让模型自动记住它。

复制本节 `.env.example` 为 `.env`，填入 `LLM_BASE_URL`、`LLM_MODEL`、`LLM_API_KEY`，即可使用 OpenAI 兼容接口。第 04 节还需要原生工具调用能力。真实请求可能产生费用，请用脱敏数据。切换模型不会把演示订单、MCP 内存服务或模拟审批变成真实业务系统。

## 和 Pi、OpenClaw 对照阅读

- [Pi 的 agent-loop.ts](https://github.com/earendil-works/pi/blob/main/packages/agent/src/agent-loop.ts)：找 `runLoop`、工具执行事件和工具结果消息。对照第 03、04、11 节，区分「给模型的数据」「给界面的事件」「终止执行的信号」。
- [OpenClaw 的 system-prompt.ts](https://github.com/openclaw/openclaw/blob/main/src/agents/system-prompt.ts)：看不同来源的上下文怎样分段组合，再对照第 02 节。
- [OpenClaw 的技能提示词](https://github.com/openclaw/openclaw/blob/main/src/agents/system-prompt-skills.ts)：对照第 09 节，追踪从简短目录到实际说明书的过程。

这里用小项目复现这些机制，没有依赖两个框架，也没有实现它们完整的模型适配、并发调度或权限体系。各节突出一个问题，不要求把前几节复制进来。

## 一次运行全部课程

在仓库根目录执行 `npm ci` 和 `npm start`，打开 `http://127.0.0.1:3099`，可以边对话边看轨迹。根目录使用自己的 `.env`，不会读取各节的私有配置。

终端方式：在根目录执行 `npm run build`，再执行 `npm run cli -- run step05 "我叫阿瑞" "我喜欢咖啡" "我叫什么？"`。只运行 `npm run cli` 会进入交互模式，可用 `/step03` 切换课程、`/reset` 新建会话。
