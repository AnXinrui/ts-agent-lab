# Step 05 · 记忆系统（滑动窗口 + 摘要压缩）

## 为什么需要这一步

大模型 API 本身是**无状态**的，所谓「多轮对话」本质上是客户端每次把历史 `messages` 重新发一遍。但历史越攒越长会遇到两个问题：Token 费用飙升、超出上下文窗口。解决思路就是**短期滑动窗口 + 长期摘要压缩**。

## 核心原理

```text
[System: 长期摘要 summary] + [最近 N 条 history] + [本轮 user 输入]
                ▲
                │ 当 history 超出窗口上限时
      把最旧的一轮交给模型压缩并合并进 summary
```

既保留最近几轮的完整细节，又把更早期的关键事实（姓名、偏好、约束）浓缩成几十字常驻上下文。

## 地道 TS 实现要点

1. **闭包天然承载实例状态**：`let summary = ''` 和 `let history: Message[] = []` 直接声明在 `createMemoryAgent` 函数体内，外部无法直接篡改，只能通过 `chat()` 和 `reset()` 交互。
2. **不可变拼接请求上下文**：每次调用用展开语法 `[systemMsg, ...history, userMsg]` 组装新数组，避免误把临时的 `system` 写进 `history`。

## 动手试一试

1. 依次发送 3 条示例消息：「你好，我叫阿瑞，我喜欢简洁的代码」→「帮我记住我平时主要写 TypeScript」→「你还记得我叫什么吗？」。
2. 观察第 3 轮时轨迹中出现「触发记忆压缩」，早期消息被浓缩进 `summary`，但模型依然记得你的名字。
3. 点击顶部「重置」按钮，再问「你还记得我叫什么吗？」，确认状态已被清空。

## TS vs Java 思路对照

- **Java**：必须定义带状态的类字段 `private String summary`、`private final List<Message> history = new ArrayList<>()`。
- **TypeScript**：工厂函数闭包直接替代成员变量，不需要到处写 `this.history`、`this.summary`，也不存在 `this` 指向丢失问题。
