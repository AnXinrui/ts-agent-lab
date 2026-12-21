# Step 02 · 提示词工程（三层 System Prompt）

## 为什么需要这一步

Step 01 的模型什么都能答，但语气飘忽、长度失控、输出结构不可预测。在真正上工具之前，第一步工程化手段是用 `system` 消息给模型立规矩。

## 核心原理

把混乱的一整段提示词拆成稳定的三层结构：

```text
System Prompt
├── 1. 角色层（Role）：你是谁、擅长什么
├── 2. 规则层（Rules）：能做什么、不能编造什么
└── 3. 格式层（Output Format）：固定按【结论】【要点】【下一步】输出
```

每次请求都把组装好的 `system` 放在 `messages[0]`，用户问题放在 `messages[1]`。

## 地道 TS 实现要点

1. **数据与拼接分离**：先用 `type PromptLayers` 把提示词建模成强类型只读对象，再交给纯函数 `composeSystemPrompt` 渲染，比直接拼一大坨多行字符串更易维护与版本对比。
2. **预计算静态 Prompt**：`const systemPrompt = composeSystemPrompt(PROMPT_LAYERS)` 在工厂初始化时计算一次，每次 `chat()` 直接复用闭包变量。

## 动手试一试

1. 提问「interface 和 type 应该怎么选？」，展开轨迹里的「组装 System Prompt」，观察注入给模型的三层约束。
2. 修改 `src/steps/step02-prompt.ts` 里的 `outputFormat` 为 JSON 格式，重新编译体验输出变化。

## TS vs Java 思路对照

- **Java**：常见写法是类里的 `private static final String SYSTEM_PROMPT = """..."""` 静态常量。
- **TypeScript**：更倾向用模块级只读对象字面量（`const PROMPT_LAYERS: PromptLayers`）配合纯函数组合，方便后续按场景动态覆写某一个层级（例如 `{ ...PROMPT_LAYERS, outputFormat: '...' }`）。
