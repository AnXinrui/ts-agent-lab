# Step 04 · 结构化工具调用（Function Calling）

## 为什么需要这一步

Step 03 里工具参数只是一个字符串 `actionInput`，如果一个工具需要 3 个字段（比如 `city` + `unit` 或 `a` + `op` + `b`），靠字符串拼接很快就会解析崩溃。工程化做法是给每个工具声明明确的 **Schema + 参数校验器**。

## 核心原理

```text
工具注册表 (TOOLS)
  ├── 生成工具目录说明书 ──▶ 注入 System Prompt
  └── 运行时按 name 查找 ──▶ validate(args) ──▶ execute(typedArgs) ──▶ Observation
```

模型不再传一坨裸字符串，而是输出带字段名的 JSON 对象 `args`，程序在执行前先校验，校验失败把错误信息作为 Observation 返回给模型，让模型有机会自我修正。

## 地道 TS 实现要点

1. **泛型绑定校验与执行**：`ToolDefinition<TArgs>` 把 `validate: (raw: unknown) => TArgs` 和 `execute: (args: TArgs) => string` 关联在同一个泛型参数上，写工具时 `execute` 里的参数自动拥有精确类型，杜绝手写强转。
2. **用 `unknown` 守住外部边界**：模型输出永远是不可信的外部输入，用 `unknown` 接住后经 `validate` 收窄，而不是直接标成 `any`。
3. **`Map` 查找替代巨型 `switch`**：新增工具只需往 `TOOLS` 数组追加一项，主循环一行不用改（开闭原则）。

## 动手试一试

1. 点击「帮我查一下订单 ORD-1001 的状态」，观察模型如何输出 `{"orderId": "ORD-1001"}` 并命中 `lookup_order`。
2. 点击「计算 25 * 16」，观察 `args` 被拆成 `{ a: 25, op: "*", b: 16 }` 传给 `calculate`。

## TS vs Java 思路对照

- **Java**：通常用注解或 `interface Tool` + 多个独立实现类 + Jackson `ObjectMapper` 反序列化到 DTO 类。
- **TypeScript**：利用泛型辅助函数 `defineTool<TArgs>({ ... })` 即可在一个声明里同时完成 Schema、运行时收窄和强类型执行，非常轻盈。
