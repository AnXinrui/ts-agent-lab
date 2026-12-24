# Step 06 · 意图路由：先选专家，再回答

「类型报错怎么修」需要代码和报错原文，「退款没到账」需要订单状态。这里让模型先选一种处理方式，程序检查选择是否合法，再带着对应的提示词问第二遍。

## 跑三种问题

用 Node.js 22.18 或更高版本，从仓库根目录执行：

```sh
cd lessons/step06
npm ci
npm start
npm start -- "帮我看下这段 TypeScript 类型报错怎么修" "我的订单申请退款一直没到账" "咖啡为什么能提神？"
```

无参 `npm start` 只跑「帮我看下这段 TypeScript 类型报错怎么修」。最后一条命令会依次打印 `code`、`support`、`general` 三条路由和各自的回答。每个问题独立分类，不继承上一题的专家。

## 先从最后四行读起

1. 打开 `src/agent.ts`，先找 `createSession` 返回的函数。`complete` 调了两次，中间的 `emit` 只负责告诉你选了谁、为什么选。
2. 往上读 `context` 和 `experts`。`Intent` 是三个字符串任选一个的联合类型。`Record<Intent, string>` 要求每种意图都有提示词，少写一个就编译不过。
3. 看 `parseRoute`：`JSON.parse` 成功也可能只得到 `null`、数字或缺字段的对象。先把结果当 `unknown`，逐项检查，再允许它当路由表的键。
4. 到 `src/mock.ts` 找 `classify`。第一次根据问题选意图，第二次根据收到的专家提示词回答。最后看 `src/main.ts` 怎么选模型、打印结果。

## 跟着退款问题走一遍

```ts
const raw = await complete(context(router, input));
const { intent, reason } = parseRoute(raw);
emit('route', `命中路由 → ${intent}`, reason);
return complete(context(experts[intent], input));
```

第一遍，`input` 是「我的订单申请退款一直没到账」，Mock 返回字符串 `{"intent":"support","reason":"问题涉及订单或售后"}`。解析后 `intent` 是 `support`，理由只出现在终端的路由事件中。

第二遍，`experts[intent]` 取出订单售后提示词。模型收到的是这条提示词和原始问题，没有第一遍的 JSON。你应该看到核对退款进度和原支付账户的建议，程序并没有查询订单。

## 自己动手验收兜底

保持 Mock 模式，在 `src/mock.ts` 里把退款分支的 `intent: 'support'` 暂时改成 `intent: 'unknown'`，再运行 `npm start -- "我的订单申请退款一直没到账"`。

- 预期看到 `general` 和「意图或理由无效」，而不是售后回复。把意图改回去，但把 `reason` 改成空字符串，也应走同一条兜底。
- 把 `return JSON.stringify(classify(input));` 暂时改为 `return '不是 JSON';`，这次应看到「路由不是有效 JSON」。
- 恢复原代码，重新问咖啡问题。虽然也是 `general`，理由是没有命中关键词，不是校验失败。

## 换真实模型和注意事项

在本节目录执行 `cp .env.example .env`，配置 `LLM_BASE_URL`、`LLM_API_KEY`、`LLM_MODEL` 再重跑。默认 Mock 只认关键词，编程优先于售后；真实模型会结合语义判断，每题需要两次请求。三个专家用的是同一个模型，区别只在系统提示词。

校验能挡住坏格式，挡不住「把退款错分成代码」这类合法但错误的判断。每次只选一个专家；网络失败也不会被伪装成通用问答。
