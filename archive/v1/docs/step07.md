# Step 07 · RAG（检索增强生成）

## 为什么需要这一步

大模型在训练截止日之后就不知道你公司的报销制度、内部架构和最新文档。硬把几百页资料全塞进 Prompt 不现实，直接问又容易产生幻觉。**RAG（Retrieval-Augmented Generation）** 让模型先「开卷查资料」，再「照着资料答」。

## 核心原理

```text
用户问题 ─▶ 检索器 (Retrieval) ──▶ 从知识库召回 Top-K 文档片段
                                          │
                                          ▼
                           把片段注入 Prompt ─▶ 模型严格依据证据作答
```

生产环境一般用 Embedding 向量检索 + BM25 混合召回；教学版用纯 TS 关键词加权打分清晰展示核心链路，检索函数随时可以替换成向量数据库查询。

## 地道 TS 实现要点

1. **函数式管道做召回排序**：`KNOWLEDGE_BASE.map(...).filter(...).sort(...).slice(0, k)` 保持原知识库不可变，逻辑一眼读完。
2. **明确区分「未命中」与「已命中」**：当 `hits.length === 0` 时直接给出未覆盖提示，在 System Prompt 里明确禁止编造。

## 动手试一试

1. 提问「加班打车和差旅住宿怎么报销？」，观察轨迹里命中 `doc-3` 并准确给出 21:00 与 500 元上限。
2. 问一个知识库里不存在的问题（如「公司年假有几天？」），看它如何诚实拒答而不是胡编。

## TS vs Java 思路对照

- **Java**：通过 `stream().map(...).filter(...).sorted(Comparator.comparingInt(...).reversed()).limit(k).toList()` 完成集合管道，并常额外定义 `ScoredDoc` 类。
- **TypeScript**：直接用对象展开 `{ ...chunk, score }` 搭配交集类型 `DocChunk & { score: number }`，无需为中间结果新建 DTO 类。
