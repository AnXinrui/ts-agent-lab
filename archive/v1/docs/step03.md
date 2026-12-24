# Step 03 · ReAct 循环（Thought → Action → Observation）

## 为什么需要这一步

纯文本模型不知道今天的实时天气、算不准大数乘除，也查不到你的内部数据库。想让模型真正「干活」，不能只调一次模型，而要把模型放进一个**循环**里：让它思考 → 决定调用工具 → 我们执行工具并把结果喂回去 → 它再继续思考，直到给出最终答案。

## 核心原理

```text
┌───────────────────────────────────────────────────┐
│                                                   ▼
用户输入 ─▶ 模型思考 (Thought) ─▶ 是 Final? ─(是)─▶ 返回答案
                                     │
                                    (否)
                                     ▼
                           执行工具 (Action) ─▶ 喂回 Observation
```

这就是 **ReAct（Reasoning + Acting）**，也是几乎所有 Agent Runtime 的心脏。

## 地道 TS 实现要点

1. **可辨识联合类型描述协议分支**：
   ```ts
   type ReActStep =
     | { readonly thought: string; readonly final: string }
     | { readonly thought: string; readonly action: string; readonly actionInput?: string };
   ```
   写 `if ('final' in parsed)` 时，TypeScript 会自动把 `else` 分支收窄为带 `action` 的类型，避免到处写非空断言。
2. **必须设置 `MAX_STEPS` 循环上限**：任何 `while`/`for` Agent Loop 都必须有退出条件，防止模型抽风无限烧 Token。
3. **容错降级**：如果真实模型偶尔没输出合法 JSON，`safeParseJson` 返回 `null` 后直接把原文当作回答返回，不让整个请求崩溃。

## 动手试一试

1. 点击「北京天气怎么样？」或「帮我算一下 128 * 36」，观察轨迹中完整的 `Thought 1 → Action 1 → Observation 1 → Thought 2 → Final Answer`。
2. 问一个不需要工具的问题（如「你好」），看模型如何直接跳过工具走 `Final Answer`。

## TS vs Java 思路对照

- **Java**：因为没有联合类型，解析 JSON 后往往得到 `Map<String, Object>`，再不断 `jsonStr(parsed, "final")` 手动判空。
- **TypeScript**：直接用联合类型 + `in` 类型守卫表达「二选一」响应，分支含义在编译期一目了然。
