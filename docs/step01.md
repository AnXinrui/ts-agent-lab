# Step 01 · 对话智能体（最小 MVP）

## 为什么需要这一步

所有复杂的智能体框架（LangChain、AutoGen、Claude Code）剥掉外壳后，起点都只有一句话：**把用户的输入交给模型，再把模型的输出还给用户**。先把最小闭环跑通，后面每一步你才能看清「到底多加了什么」。

## 核心原理

```text
用户输入 ─▶ [{ role: 'user', content: input }] ─▶ ChatModel ─▶ 回复文本
```

此时没有任何系统提示词、工具或记忆，每一轮都是完全独立的无状态调用。

## 地道 TS 实现要点

1. **模型本身就是一个函数类型**：`type ChatModel = (messages: readonly Message[]) => Promise<string>`。不需要为了一个方法建 `interface ChatModel` 再写 `implements`。
2. **用工厂函数代替抽象基类**：`createChatAgent(model)` 返回一个满足 `Agent` 结构类型的对象字面量，TypeScript 采用结构类型系统（Structural Typing），只要形状匹配即合法。
3. **只读数据流**：`readonly Message[]` 在编译期防止下游意外修改调用方传入的消息数组。

## 动手试一试

1. 点击中间栏的示例问题发送，观察下方「执行轨迹」只有「直连模型 → 模型回复」两步。
2. 连续发两句「我叫小明」「我叫什么」，确认它此时完全记不住上一轮说了什么。

## TS vs Java 思路对照

- **Java**：通常定义 `interface Agent`（带 `default` 方法）+ `class ChatAgent implements Agent`，再用 `private final ChatModel model` 注入依赖。
- **TypeScript**：直接通过函数参数 `model` 形成闭包依赖注入，返回字面量对象，代码量砍半且零继承层次。
