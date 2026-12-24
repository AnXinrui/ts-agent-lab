# Step 09 · Skills 技能编排：选中再读说明书

用户只想写周报，为什么要让模型先读完 SQL 和 TypeScript 审查清单？这节把三份说明书放进本地文件。先让模型看短目录选一项，再由程序把选中的正文交给模型。你可以改一行 Markdown，直接观察回复有什么变化。

## 先跑三种任务和一句闲聊

准备 Node.js 22.18 或更高版本。从仓库根目录执行：

```bash
cd lessons/step09
npm ci
npm start
npm start -- "帮我整理本周研发周报" "对这个 TS PR 做一次 code review"
npm start -- "你好"
```

无参时默认问「帮我做一下这条 SQL 的性能审查」。离线 Mock 会请你补充 SQL、表结构和索引，然后列出检查项。问题里没附 SQL，所以这里看不到真实的审查结论。

看终端里的 `L0 技能目录` 和 `L1 按需加载`。前三个问题分别加载 `sql-review`、`weekly-report`、`ts-code-review`。「你好」只看到目录和未命中提示，不应加载任何技能文件。每条问题都重新选择，不沿用上次结果。

## 按什么顺序读

1. 从 `src/main.ts` 的 `startSession` 进入 `src/agent.ts`。`skills` 既是目录，也是允许读取的技能白名单。L0 只有名字和一句摘要，没有文件正文。
2. 读第一次 `complete`，再看 `src/mock.ts` 的路由分支。这里借鉴 OpenClaw 的 `system-prompt-skills.ts`：先扫目录，明确匹配时最多选一项，不编造名称或路径。本节用一次独立的模型请求完成选择。
3. 回到 `parseSelection` 和 `find`。前者检查模型有没有交回两个字符串，后者检查名称是否真的存在。格式正确不代表有权读文件。
4. 打开 `skills/sql-review/SKILL.md`，对照第二次 `complete`：这一轮系统消息里是选中的完整说明，用户消息仍是原问题。再看 Mock 怎么从正文提取 `- ` 开头的条目。

## 跟一次周报请求

输入「帮我整理本周研发周报」，第一次调用收到三条摘要，Mock 返回：

```json
{"skillId":"weekly-report","reason":"需要整理本周成果和计划"}
```

最关键的是从本地数组取回对象，而不是把模型输出直接当文件名：

```ts
const skill = skills.find(item => item.id === selection?.skillId);
```

`selection?.skillId` 在解析失败时是 `undefined`。`find` 找不到匹配也返回 `undefined`，所以只有进入 `if (skill)` 后才执行：

```ts
const file = new URL(`../skills/${skill.id}/SKILL.md`, import.meta.url);
```

`import.meta.url` 指向当前模块。独立运行时从 `dist/agent.js` 往上一级就能找到 `skills/weekly-report/SKILL.md`，不依赖终端当前路径。`await readFile(file, 'utf8')` 读到的正文就是 L1。第二次请求不再带三条摘要，Mock 从这份正文取出「本周完成、风险阻塞、下周计划」三段。

如果模型选 `none`，程序走通用回答。若返回陌生名称、路径或错误格式，会提示忽略无效选择，连一次文件读取都不会发生。已选中的文件缺失或为空时则明确报错，停止本轮。

## 自己动手验收

在 `skills/weekly-report/SKILL.md` 的「本周完成」那行末尾追加「附上交付链接。」保留开头的 `- `，不用改 TS。离线运行：

```bash
npm start -- "帮我整理本周研发周报" "帮我做一下这条 SQL 的性能审查"
```

周报应出现新增的句子，SQL 清单不变。想验证第二份文件确实没被读取，可以在 `readFile` 那一行打断点，单独运行「你好」应当不停，单独运行周报只停一次，查看 `file.href` 是否指向周报。

## 换真实模型与本节边界

本节目录执行 `cp .env.example .env`，填写 `LLM_BASE_URL`（兼容 OpenAI 的接口地址）、`LLM_API_KEY` 和 `LLM_MODEL`，再运行 `npm start`。密钥留空且环境中也没有密钥时使用离线 Mock。Mock 靠关键词选技能，展示模板和清单，不会真正分析 SQL 或 PR。真实模型会收到用户输入和命中的技能正文，练习时请用脱敏素材。

正常每题调用模型两次，即使没选技能也会调用通用助手。按需加载减少了无关正文，但多了一次路由请求，不保证更快或更便宜。这三个文件只提供工作方法，不会连接数据库、拉取 PR 或查询工作记录。目录是手工维护的；只增加文件不会自动注册技能。
