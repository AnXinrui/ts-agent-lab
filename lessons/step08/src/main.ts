import { createSession } from './agent.js';
import { mock } from './mock.js';
import { openModel, type ModelConfig } from './model.js';

export function startSession(config: ModelConfig) {
  return createSession(config.apiKey ? openModel(config) : mock);
}

if (import.meta.main) {
  const env = process.env;
  const apiKey = env.LLM_API_KEY?.trim() ?? '';
  const chat = startSession({
    baseUrl: env.LLM_BASE_URL || 'https://api.deepseek.com/v1',
    model: env.LLM_MODEL || 'deepseek-chat',
    apiKey,
    authHeader: env.LLM_AUTH_HEADER || 'Authorization',
    authPrefix: env.LLM_AUTH_PREFIX ?? 'Bearer ',
  });

  const inputs = process.argv.slice(2);
  if (!inputs.length) inputs.push('帮我搜索 github 上的 typescript 仓库');
  console.log(apiKey ? '真实模型' : '离线 Mock');
  for (const input of inputs) {
    console.log(`\n你> ${input}`);
    const reply = await chat(input, (_, label, detail) => console.log(`[${label}] ${detail}`));
    console.log(`Agent> ${reply}`);
  }
}
