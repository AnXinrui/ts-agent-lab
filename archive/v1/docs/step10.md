# Step 10 · 多智能体协作（Planner → Executor → Reviewer）

## 为什么需要这一步

面对复杂任务（比如设计一个架构方案），让单个 Prompt 既做拆解、又写细节、还要自我挑刺，往往顾此失彼。把职责拆成多个专注的智能体角色串联协作，输出质量会明显跃升。

## 核心原理

```text
用户需求 ─▶ [Planner 规划师] ─▶ 结构化步骤 Plan
                                      │
                                      ▼
           [Reviewer 审查专家] ◀─ 初稿 Draft ◀─ [Executor 执行工程师]
                    │
                    ▼
               最终可交付方案
```

每个角色只看自己需要的上下文、只做一件事，边界清晰且每一步结果都可以独立观测和评测。

## 地道 TS 实现要点

1. **子角色直接用内部 `async` 函数表达**：`runPlanner`、`runExecutor`、`runReviewer` 直接共享闭包里的 `model`，不需要新建 3 个文件、3 个类。
2. **结构化交接协议**：Planner 与 Executor 之间用强类型 `Plan` 交接，而不是靠自然语言猜测拆解结果。

## 动手试一试

点击「设计一个本机 API 调用监控代理方案」，展开轨迹里的三段记录，对比 `Planner · 拆解规划`、`Executor · 产出初稿`、`Reviewer · 审查定稿` 的逐步演进。

## TS vs Java 思路对照

- **Java**：往往需要定义 `PlannerAgent`、`ExecutorAgent`、`ReviewerAgent` 三个类加上编排类 `MultiAgentOrchestrator`。
- **TypeScript**：在同一模块内用三个小 `async` 函数组合出流水线，结构紧致，等角色真正膨胀需要复用时再拆文件（YAGNI）。
