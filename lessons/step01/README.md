# Step 01 · 用 TypeScript 发出第一条消息

先做一件能验证的事：在终端输入两句话，看看模型第二次收到了几条消息。本节只有一次请求和一次回复，没有历史记录，也不调用工具。

## 跑起来

使用 Node.js 22.18+ 或 24 LTS。下载单节 ZIP 的同学直接进入解压后的 step01 目录。克隆整个仓库的同学先执行第一行。

```bash
cd lessons/step01
npm ci
npm start -- "我叫小明" "我叫什么？"
```

`npm ci` 按锁文件装好编译器和 Node 类型。`npm start` 先用 `tsc` 把 `src` 编译到 `dist`，再启动 `dist/main.js`。`--` 后每个带引号的参数算一轮。不传参数就用内置问题。

离线时第二轮会打印 `收到 1 条消息。最后一条是「我叫什么？」。`。两句都在同一个进程里执行，第二次却只有一条消息。为什么？

## 从空目录自己写一遍

如果你想亲手搭项目，在另一个空目录执行下面的命令。已经下载项目就跳过这一步。

```bash
npm init -y
npm pkg set type=module
npm install -D typescript@5 @types/node@22
mkdir src
npm pkg set 'scripts.start=tsc && node --env-file-if-exists=.env dist/main.js'
```

先照本节的 `tsconfig.json` 配置 `NodeNext`、`strict`、`rootDir` 和 `outDir`。源码里导入 `./model.js` 是为了让编译后的 Node 找到同名 JS 文件。然后按这个顺序写：

1. `src/model.ts`：先写 `Message` 和 `Model`。把模型看作一个函数：输入一组消息，异步返回文本。先别碰网络。
2. `src/mock.ts`：实现这个函数，打印消息条数和最后一条内容。这是一个可以验证输入的替身。
3. `src/agent.ts`：接收模型函数，把每次的 `input` 包成一条 `user` 消息。`emit` 只给终端报告事件。
4. `src/main.ts`：先用 `createSession(mock)` 取得 `chat`，再用 `await chat(input, console.log)` 运行。跑通后补齐 `openModel` 和 `startSession`，通过配置选择模型。

## 消息和事件有什么区别

```ts
emit('system', '发给模型', `user: ${input}`);
return complete([{ role: 'user', content: input }]);
```

第一行把发生的事告诉观察者，第二行才是模型输入。把观察者换成空函数不会改变模型回复。每次调用都新建数组，这就解释了开头的结果。到第 05 节再让会话保留历史。

`import.meta.main` 只在直接执行当前文件时为真。教学台导入本节的 `startSession` 时，不会顺带在终端里问一次默认问题。

## 接入真实模型

复制 `.env.example` 为 `.env`，填写 `LLM_BASE_URL`、`LLM_MODEL`、`LLM_API_KEY`。使用 OpenAI 兼容的 Chat Completions 接口。没有 Key 就走 Mock。不要把 `.env` 提交到 Git。

`openModel` 将 `model` 和 `messages` 作为 JSON 发送。`fetch` 返回的是 HTTP 响应，先检查 `response.ok`，再解码 JSON，最后从 `choices[0].message.content` 取文本。直接序列化 Response 并不能取到回复。

用 `npm start -- "用一句话介绍你自己"` 再跑一次。真实模型会生成回答；离线模式只回显。先看终端第一行确认当前模式，再排查模型、地址和认证头。
