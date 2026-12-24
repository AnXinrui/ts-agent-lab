# Step 11 · 循环守卫：重试到哪一步该停？

服务返回 503，模型又发来一模一样的调用。第二次请求真的发出去了吗？数一下终端里有几条“调用”和“结果”就知道了。

## 先跑正常和重复两条路

用 Node.js 22.18 或更高版本，从仓库根目录执行。先用默认的本地 Mock，不需要密钥。

```bash
cd lessons/step11
npm ci
npm start
npm start -- "检查 payment-service 健康状态" "触发死循环测试一下熔断保护"
```

无参只跑第一题。第一题应得到 `UP`、P99 延迟 42ms 和错误率 0.01%。第二题只出现一次 503，接下来是“重复调用熔断”。这些数字是本地工具返回的样例，不代表真实服务状态。

## 再试三种停法

在本节目录继续跑，超时演示请照抄参数：

```bash
npm start -- "演示最大步数" "演示模型超时" "演示工具超时"
```

- 最大步数：每次换一个服务名，从 `service-1` 查到 `service-4`。没有重复，但不会再请求第五次模型。
- 模型超时：Mock 正在等 30 秒，约 500ms 后收到取消信号。没有工具调用。
- 工具超时：先看到“调用 unstable_api”，约 500ms 后中止，看不到“第 1 步结果”。

500ms 是这两个指定问题各自的运行预算，不包括 npm 启动和编译时间。其他问题每题有 15 秒，题内的多次模型和工具调用不会重新计时。

## 按数据流读代码

1. `src/main.ts` 把一条问题交给 `src/agent.ts` 的会话函数。注意 `messages`、`seen` 和 `signal` 都在处理单条问题时新建。
2. 在 `src/mock.ts` 找“死循环”。它每次都要求调用 `unstable_api`，连参数都没换。回到 `readDecision`，看代码如何检查 JSON、工具名和字符串参数。
3. 顺着 `createSession` 的 `for` 循环看 `seen.has`、`runTool` 和 `messages.push`。`Set` 记住已用过的调用，`messages` 负责给模型补充上下文，`emit` 只负责把过程展示给你。
4. 最后看 `src/model.ts` 的网络请求和两处 `delay`，找它们收到的 `signal`。

## 跟一次重复调用

```ts
const signature = `${decision.action}:${decision.actionInput}`;
if (seen.has(signature)) {
  emit('guard', '重复调用熔断', `拦截 ${signature}`);
  return '相同工具和参数已经用过，已停止重试，请先确认上游状态。';
}
seen.add(signature);
```

第一步，`seen` 为空，加入 `unstable_api:retry-same-payload`。工具返回 503，消息从两条变成四条：原来的系统规则、用户问题，加上模型的调用请求和 `Observation`。

第二步，模型仍提出相同调用。`seen.has` 这次是 `true`，函数直接返回，根本没走到 `runTool`。同一问题中即使隔了一步再重复，也会被拦住。

## 为什么卡在 await 也能停

```ts
const signal = AbortSignal.timeout(budget);
```

这一行在循环外。模型收到 `complete(messages, signal)`，工具收到 `runTool(decision, signal)`。两边的慢操作都把信号传给了可取消的等待。到点时等待会抛错，外层检查 `signal.aborted`，超时才降级，其他异常继续上抛。只在循环开头比较时间，卡在第一次 `await` 时就没机会做第二次检查。

## 自己动手验收

把 `maxSteps` 从 4 改成 2，重跑“演示最大步数”和“检查 payment-service 健康状态”。前者只应查两台服务；后者仍能完成，因为第一步查工具，第二步就返回答案。一“步”按模型调用次数算。试完改回 4。

## 换真实模型和本节局限

在本节目录执行 `cp .env.example .env`，填写 `LLM_BASE_URL`、`LLM_API_KEY`、`LLM_MODEL` 后重跑。真实模型自行决定下一步，不一定按 Mock 剧本重试或拖延。两个超时口令仍会缩短预算。工具始终在本地模拟。

取消需要被调用方配合，不能强制打断同步死循环，也不能撤销已经发生的操作。这里还会拦住合理的重复查询；真正做轮询时，需要单独约定间隔和允许次数。
