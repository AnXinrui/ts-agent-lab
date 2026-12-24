# Step 06 · 意图路由（多专家分发）

## 为什么需要这一步

随着业务变多，往同一个 System Prompt 里塞满「写代码规范 + 售后退款话术 + 通用问答」会导致指令互相打架、Token 浪费且效果下降。正确做法是**先用一次轻量调用做分类，再路由给专属专家**。

## 核心原理

```text
用户输入 ─▶ 意图路由器 (code | support | general)
              ├── code    ─▶ TypeScript 代码专家
              ├── support ─▶ 订单售后专家
              └── general ─▶ 通用知识顾问
```

## 地道 TS 实现要点

1. **字面量联合类型 + `Record` 完备性检查**：
   ```ts
   type Intent = 'code' | 'support' | 'general';
   const EXPERT_PROMPTS: Record<Intent, { label: string; prompt: string }> = { ... };
   ```
   以后只要给 `Intent` 加一个新分支，编译器会强制要求你在 `EXPERT_PROMPTS` 里补齐配置，绝不会漏掉路由目标。
2. **兜底策略**：模型返回非法意图时安全回退到 `'general'`，保证服务可用性。

## 动手试一试

分别点击 3 条不同领域的示例问题（TS 报错 / 订单退款 / 咖啡提神），观察轨迹里「命中路由」如何自动切换到不同专家。

## TS vs Java 思路对照

- **Java**：一般定义 `enum Intent` + `Map<Intent, ExpertHandler>` 或策略模式（`StrategyFactory` + 多个实现类）。
- **TypeScript**：`type Intent = 'code' | 'support' | 'general'` 搭配 `Record<Intent, ...>` 一张静态配置表就能搞定，省去枚举和工厂类样板代码。
