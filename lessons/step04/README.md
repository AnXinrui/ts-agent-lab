# Step 04 · 原生工具调用：两张订单，两个调用 ID

用户一次问两张订单，模型可能一次请求调用同一个工具两次。怎么让它知道哪条物流信息属于哪一次调用？答案在 `tool_call_id`。

## 先跑一个批次

Node.js 22.18+。单独下载项目的同学跳过第一行。

```bash
cd lessons/step04
npm ci
npm start -- "查 ORD-1001 和 ORD-1002"
```

`npm start` 默认只查第一张订单。上面的命令在 Mock 模式会产生 `call_1` 和 `call_2`，分别返回配送中和已签收。订单和气温都是示例数据，切到真实模型也不会访问真实业务系统。

## 模型怎么知道有哪些工具

读 `src/tools.ts` 的 `lookup`。每个工具由名称、描述、参数说明、解析函数和执行函数组成。`tool` 把前面三项整理成 JSON Schema，交给 `src/model.ts` 随 `tools` 发送。执行函数只留在本地。

`parse` 把未知参数转换成具体的值，`execute` 接收的正是这个值。查订单时得到的是字符串，算术工具得到的则是带 `a`、`op`、`b` 的对象。泛型 `T` 把两个函数连在一起，运行时仍要检查字段。

## 为什么不能只回传结果

在 `src/agent.ts` 找到 `messages.push(reply)`。它先保存完整的 assistant 请求，再遍历 `reply.tool_calls`，为每次调用追加一条消息：

```ts
messages.push({ role: 'tool', tool_call_id: call.id, content });
```

第二次请求带上四条消息：用户问题、含两次调用的模型消息、两条工具结果。即使其中一次失败，它也要有对应的结果。这里参考 Pi 将工具事件与工具结果消息分开的做法，用 OpenAI Chat Completions 的字段表达。

## 试一次失败

```bash
npm start -- "计算 25 * 16" "计算 8 / 0" "上海现在多少度？"
```

第二轮应该能看见「除数不能为 0」，第三轮仍能拿到示例气温。再去 `src/mock.ts` 把 `a` 故意改成字符串，观察请求为何在 `parse` 就被拒绝。

复制 `.env.example` 为 `.env`，填写 `LLM_BASE_URL`、`LLM_MODEL`、`LLM_API_KEY`。真实接口必须支持 `tools` 和 `tool_calls`；返回的 ID 和调用次数不一定与 Mock 一样。只有文本输出能力的模型可以先用第 03 节。
