# Step 09 · Skills 技能编排（渐进式披露）

## 为什么需要这一步

团队沉淀了几十份专业 SOP（SQL 审查规范、周报模板、发版检查清单、代码审查标准）。如果每次对话都把全部 30 份说明书拼进 System Prompt，不仅每次白花上万 Token，还会稀释模型的注意力。**Skills（技能）** 的核心思想是 **渐进式披露（Progressive Disclosure）**。

## 核心原理

```text
L0 目录层（极短，几十字）─▶ 每次先让路由器判断是否命中某个 Skill
                                │
                          命中才加载
                                ▼
L1 详细指令层（完整 SOP）──▶ 按需注入当前这一轮的 System Prompt 执行
```

平时只暴露极简摘要（L0），真正用到 SQL 审查时才把 SQL 审查清单（L1）塞进去，既专业又省 Token。

## 地道 TS 实现要点

1. **清晰的领域类型建模**：`type Skill = { readonly id: string; readonly summary: string; readonly instructions: string }` 把 L0 与 L1 的边界直接体现在数据结构里。
2. **`Map` 索引 + 安全兜底**：`skillMap.get(selection.skillId)` 返回 `Skill | undefined`，配合 `noUncheckedIndexedAccess` 和 `if (skill)` 收窄，杜绝空指针风险。

## 动手试一试

1. 点击「帮我做一下这条 SQL 的性能审查」，观察轨迹中「L0 技能目录扫描 → L1 按需加载 `sql-review`」。
2. 再试「帮我整理本周研发周报」和普通闲聊，对比命中专项技能与未命中时的行为差异。

## TS vs Java 思路对照

- **Java**：常把技能做成 YAML/Markdown 资源文件 + `SkillLoader` + `Optional<Skill>` 包装返回值。
- **TypeScript**：直接用 `Skill | undefined` 联合类型替代 `Optional<T>`，无需 `.map().orElse()` 样板包装。
