# Step 11 · Loop 运行时守卫（熔断与兜底）

## 为什么需要这一步

Demo 阶段的 ReAct 循环跑起来很酷，但一上生产最容易翻车：上游接口报 503 时，模型可能不断用同一组参数重试直到把预算烧穿；或者某个工具卡死导致整个请求无响应。生产级 Agent Loop 必须装上**保险丝**。

## 核心原理

在每一轮循环前后挂上三道运行时守卫：

```text
每轮循环前：
  1. 步数守卫：step <= maxSteps
  2. 超时守卫：elapsed <= timeoutMs
执行工具前：
  3. 重复调用熔断：同一 (action + args) 连续触发 >= maxDuplicateCalls 立即熔断降级
```

守卫触发时不是抛出 500 白屏，而是给出清晰可读的降级说明并记录熔断轨迹。

## 地道 TS 实现要点

1. **默认参数 + 不可变配置**：`createLoopGuardAgent(model, guard = DEFAULT_GUARD)` 让调用方零配置开箱即用，测试时又能轻松传入 `{ maxSteps: 2, maxDuplicateCalls: 2, timeoutMs: 1000 }`。
2. **用 `Map<string, number>` 追踪调用签名**：以 `${action}:${actionInput}` 作为键统计重复调用次数，几行代码就能拦截最常见的 Agent 死循环。

## 动手试一试

1. 点击「检查 payment-service 健康状态」，观察守卫放行并正常完成闭环。
2. 点击「触发死循环测试一下熔断保护」，观察模型连续调用 `unstable_api` 到第 2 次时，轨迹立刻触发红色/橙色「重复调用熔断」保险丝并安全退出。

## TS vs Java 思路对照

- **Java**：常引入 AOP 切面、Interceptor 链或 `CircuitBreaker` 框架类。
- **TypeScript**：直接在运行时循环内用纯逻辑与显式状态对象表达守卫，控制流一目了然，调试时不需要在代理层和切面之间跳转。
