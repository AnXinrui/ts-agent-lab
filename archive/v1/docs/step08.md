# Step 08 · MCP 协议（工具标准化发现与调用）

## 为什么需要这一步

在 Step 04 里，所有工具都硬编码在智能体自己的 `TOOLS` 数组里。如果每个 AI 工具（Cursor、Claude、WorkBuddy、你自己的 Agent）都要重新写一遍 GitHub、数据库、文件系统的对接代码，就会变成 **M × N 重复适配**。**MCP（Model Context Protocol）** 用一套标准协议把工具生态解耦成 **M + N**。

## 核心原理

```text
Agent (MCP Host)
   ├── 启动/对话前调用 tools/list  ──▶ 动态发现各 MCP Server 提供的工具清单
   └── 运行时调用 tools/call(name, args) ──▶ 转发给对应 MCP Server 执行
```

智能体代码里完全不需要知道 `github.search_repos` 或 `docs.read_doc` 的具体实现，只要对接 `McpServer` 协议，挂上哪个 Server 就自动获得对应的能力。

## 地道 TS 实现要点

1. **用轻量结构契约表达协议**：`type McpServer = { serverName; listTools(); callTool(name, args) }`，后续把本地 Mock Server 替换成基于 `stdio` 或 HTTP/SSE 的真实 MCP Client 时，Agent 主循环一行不用改。
2. **`flatMap` 聚合多服务工具**：一行 `mockMcpServers.flatMap(...)` 就能把多个 Server 的工具统一摊平为全局目录。

## 动手试一试

分别测试 3 条示例问题（搜索 GitHub 仓库 / 查团队 TS 文档 / 列出 `src/steps` 文件），观察轨迹里先执行 `MCP tools/list` 发现工具，再动态调用对应 Server 的 `MCP tools/call`。

## TS vs Java 思路对照

- **Java**：多采用 SPI / Spring Bean 列表注入 `List<McpServer>`，每个 Server 单独建类注册进容器。
- **TypeScript**：直接通过数组组合符合 `McpServer` 形状的对象字面量或模块导出，无需 DI 容器即可实现插件式挂载。
