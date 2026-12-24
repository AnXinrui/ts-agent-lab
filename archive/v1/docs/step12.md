# Step 12 · 工作流状态机（图编排与高风险拦截）

## 为什么需要这一步

自由的 ReAct 循环擅长探索，但在生产业务（比如删库、转账、线上发布）里，你绝不希望模型「自由发挥」跳过审批。**工作流状态机（LangGraph 思想）** 把不可控的自由循环收束为**显式节点 + 确定性条件边**。

## 核心原理

```text
                   ┌── high_risk ──▶ [approval_gate 审批挂起] ──▶ [end]
用户输入 ─▶ [classify]
                   └── normal    ──▶ [execute 自动执行]       ──▶ [end]
```

模型只在 `classify` 节点负责理解语义做分类；**走哪条边由确定性代码拍板**，确保高风险动作 100% 经过审批门禁，不可能被 Prompt 注入绕过。

## 地道 TS 实现要点

1. **用字符串字面量联合类型锁定合法节点**：
   ```ts
   type NodeId = 'classify' | 'approval_gate' | 'execute' | 'end';
   ```
   任何拼写错误（比如把 `approval_gate` 写成 `approve_gate`）都会在 `tsc` 编译阶段直接报错。
2. **集中式 `WorkflowState` 对象**：所有节点读写同一份结构化状态，每一步流转都可打印、落库或断点续跑。

## 动手试一试

1. 点击「查询本周接口调用统计」，观察状态机流转 `classify (normal) → execute → end`。
2. 点击「删除生产环境全部历史订单数据」，观察状态机自动切入 `classify (high_risk) → approval_gate` 并挂起拦截，跳过自动执行。

## TS vs Java 思路对照

- **Java**：通常会用 Spring StateMachine 或 `enum NodeId` + `interface WorkflowNode` + 状态转换表类。
- **TypeScript**：用联合类型 `NodeId` + 显式 `while (current !== 'end')` 分发就能在 60 行内把图编排核心讲清，没有任何框架黑盒。
