import * as readline from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { isRealModelEnabled, readLlmConfig } from './llm/env.js';
import { createMockModel } from './llm/mock-model.js';
import { createOpenAiModel } from './llm/openai-model.js';
import { findStep, STEPS } from './steps/index.js';
import type { Agent, TraceEntry } from './core/types.js';

const llmConfig = readLlmConfig();
const useReal = isRealModelEnabled(llmConfig);

function createModelFor(stepId: string) {
  return useReal ? createOpenAiModel(llmConfig) : createMockModel(stepId);
}

function printBanner() {
  console.log('====================================================');
  console.log('  TS Agent Lab · 12 步地道 TypeScript 智能体教学工程');
  console.log(`  模型模式: ${useReal ? `真实模型 (${llmConfig.model} @ ${llmConfig.baseUrl})` : '内置 Mock 模型（零 Key 可跑完 12 步）'}`);
  console.log('====================================================');
}

function printStepList() {
  let currentGroup = '';
  for (const step of STEPS) {
    if (step.group !== currentGroup) {
      currentGroup = step.group;
      console.log(`\n[${currentGroup}]`);
    }
    console.log(`  ${step.id}  ${step.title} — ${step.subtitle}`);
  }
  console.log('');
}

function printTrace(trace: readonly TraceEntry[]) {
  for (const item of trace) {
    console.log(`  · [${item.label}] ${item.detail.replace(/\n/g, ' ')}`);
  }
}

async function runOneTurn(agent: Agent, input: string) {
  const start = Date.now();
  const result = await agent.chat(input);
  const ms = Date.now() - start;
  console.log(`\n你> ${input}`);
  console.log(`Agent> ${result.reply}`);
  if (result.trace.length > 0) {
    console.log('执行轨迹:');
    printTrace(result.trace);
  }
  console.log(`耗时: ${ms}ms`);
}

async function startRepl() {
  printBanner();
  printStepList();

  const rl = readline.createInterface({ input: stdin, output: stdout });
  let activeStepId = 'step01';
  let activeAgent = findStep(activeStepId)!.create(createModelFor(activeStepId));
  console.log(`当前默认进入 ${activeStepId} (${activeAgent.title})。输入 /step03 切换，/reset 重置，/list 查目录，/exit 退出。\n`);

  try {
    while (true) {
      const raw = await rl.question(`[${activeStepId}] 你> `);
      const line = raw.trim();
      if (!line) continue;
      if (line === '/exit' || line === 'exit' || line === 'quit') break;
      if (line === '/list') {
        printStepList();
        continue;
      }
      if (line === '/reset') {
        activeAgent.reset();
        console.log(`已重置 ${activeStepId} 的内部状态。\n`);
        continue;
      }
      if (line.startsWith('/step')) {
        const nextId = line.slice(1);
        const desc = findStep(nextId);
        if (!desc) {
          console.log(`未找到场景 ${nextId}，输入 /list 查看可用编号。\n`);
          continue;
        }
        activeStepId = desc.id;
        activeAgent = desc.create(createModelFor(desc.id));
        console.log(`已切换到 ${desc.id} · ${desc.title}（${desc.subtitle}）\n`);
        continue;
      }

      try {
        await runOneTurn(activeAgent, line);
        console.log('');
      } catch (err) {
        console.error(`执行失败: ${err instanceof Error ? err.message : String(err)}\n`);
      }
    }
  } finally {
    rl.close();
  }
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);

  if (!cmd) {
    await startRepl();
    return;
  }

  if (cmd === 'list' || cmd === 'help') {
    printBanner();
    printStepList();
    console.log('用法:');
    console.log('  npm run cli                                # 启动交互 REPL');
    console.log('  npm run cli -- list                        # 查看 12 步清单');
    console.log('  npm run cli -- run step03 "北京天气怎么样"  # 单轮/多轮执行');
    return;
  }

  if (cmd === 'run') {
    const [stepId, ...inputs] = rest;
    if (!stepId || inputs.length === 0) {
      console.error('用法: npm run cli -- run <stepId> "<消息1>" ["<消息2>" ...]');
      process.exitCode = 1;
      return;
    }
    const desc = findStep(stepId);
    if (!desc) {
      console.error(`未知场景: ${stepId}`);
      process.exitCode = 1;
      return;
    }
    printBanner();
    const agent = desc.create(createModelFor(desc.id));
    console.log(`场景: ${desc.id} · ${desc.title}`);
    for (const input of inputs) {
      await runOneTurn(agent, input);
    }
    return;
  }

  console.error(`未知命令: ${cmd}（支持 list / run / 无参数交互模式）`);
  process.exitCode = 1;
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
});
