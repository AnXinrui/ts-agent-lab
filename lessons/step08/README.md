# Step 08 · MCP 协议：先看工具清单，再发起调用

假如团队把文档查询从 `topic` 改成了 `keyword`，Agent 怎么知道？服务端先通过 `tools/list` 发一份带参数说明的目录，Agent 再用 `tools/call` 提交工具名和参数。本节用同一个进程里的两个函数扮演客户端和服务端，来回传的都是 JSON 字符串。

## 先跑三条问题

准备 Node.js 22.18 或更高版本。从仓库根目录执行：

```bash
cd lessons/step08
npm ci
npm start
npm start -- "查一下团队 TS 规范文档" "列出 src/steps 目录下有哪些文件"
```

无参时默认问「帮我搜索 github 上的 typescript 仓库」。第二条 `npm start` 接着演示另两个工具。每个引号里是一条独立问题。

先确认终端显示「离线 Mock」。每次都应该先看到 `MCP tools/list`，再看到 `MCP tools/call`，但工具名依次是 `github.search_repos`、`docs.read_doc` 和 `fs.list_files`。仓库、文档和 `src/steps` 文件清单都是固定样本；即使本机没有 `src/steps`，结果也一样。

## 按什么顺序读

1. 看 `src/main.ts` 的 `startSession`：它选择模型，把函数传给 `createSession`。
2. 看 `src/agent.ts`：先拿目录，再问模型。`parseDecision` 把模型返回的字符串当作未知输入校验。`'final' in decision` 成立就直接返回，否则 TypeScript 知道剩下的是带 `tool` 和 `arguments` 的分支。
3. 看 `src/mock.ts`：第一次根据问题生成工具请求，下一次根据 `Observation:` 后面的文本生成答案。Mock 只替代模型，没有跳过协议。
4. 对照 `src/mcp.ts` 的 `request` 和 `src/server.ts` 的 `handleRequest`。前者负责发请求、验响应；后者只接收字符串，查自己的工具表。`tools/list` 只发 `spec`，不会把答案一起交出去。

## 跟一次文档查询

单独跑 `npm start -- "查一下团队 TS 规范文档"`。从一个新进程开始，第一笔请求的 `id` 是 1，拿到的目录里写着 `docs.read_doc` 需要参数 `topic`。Mock 返回的是给 Agent 看的决策：

```json
{"tool":"docs.read_doc","arguments":{"topic":"ts-style"}}
```

这还不是 MCP 消息。`client.callTool` 把 `tool` 换成 `params.name`，`request` 再补上版本、编号和方法。可以在这一行打断点看发出去的字符串：

```ts
const raw = send(JSON.stringify({ jsonrpc: '2.0', id, method, params }));
```

```json
{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"docs.read_doc","arguments":{"topic":"ts-style"}}}
```

这里的 `send` 就是传入的 `handleRequest`。服务端核对参数，把文档放进 `result.content[0].text`，原样带回 `id: 2`。客户端检查编号、`result` 和 `error` 是否恰有一个，以及返回的内容是不是非空文本。Agent 把文本作为 `Observation:` 追加到消息中，第二次问模型才拿到 `final`。

## 自己动手验收

```bash
npm start -- "列出 src/private 目录下有哪些文件" "调用工具 demo.missing"
```

Mock 会把这两次请求交给服务端。第一条应提示 `dir 只支持：src/steps`，第二条应提示 `-32602: 未知工具：demo.missing`。两条都不应出现成功的工具结果。这里方法仍是合法的 `tools/call`，错的是参数中的工具名，所以不是「未知方法」。

再把 `src/server.ts` 里 `ts-style` 文档的一句话换掉，重新问文档。验收标准：不用改 Agent 或 Mock，观察结果和最终回答都跟着变。

## 换真实模型与本节边界

在本节目录执行 `cp .env.example .env`，填写 `LLM_BASE_URL`（兼容 OpenAI 的接口地址）、`LLM_API_KEY` 和 `LLM_MODEL`，再运行 `npm start`。留空密钥且环境中也没有密钥时使用 Mock。真实模式会把问题、工具目录和后续观察发送给模型；它可以直接回答，也可能返回不合格式的 JSON。每个问题最多请求模型 3 次。

切换模型不会连接 GitHub、团队文档站或本机文件系统。本节只实现 MCP 的两个工具方法和文本结果，使用内存传输，未实现初始化握手、能力协商、分页、stdio 或 HTTP。它不能直接接入外部 MCP 客户端。
