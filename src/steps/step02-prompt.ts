import { createTraceCollector, type Agent, type ChatModel } from '../core/types.js';

type PromptLayers = {
  readonly role: string;
  readonly rules: readonly string[];
  readonly outputFormat: string;
};

const PROMPT_LAYERS: PromptLayers = {
  role: '你是一位务实的 TypeScript 架构导师，擅长用最小可运行示例解释复杂概念。',
  rules: [
    '不编造未知事实，拿不准就直接说明边界。',
    '优先给出类型安全、无冗余抽象的现代 TS 建议。',
    '回答控制在 200 字以内，直奔重点。',
  ],
  outputFormat: '固定按三段输出：【结论】、【要点】、【下一步】。',
};

function composeSystemPrompt(layers: PromptLayers): string {
  const rulesText = layers.rules.map((r, i) => `${i + 1}. ${r}`).join('\n');
  return [
    `# 角色\n${layers.role}`,
    `# 约束规则\n${rulesText}`,
    `# 输出格式\n${layers.outputFormat}`,
  ].join('\n\n');
}

/**
 * Step 02 · 提示词工程（三层系统提示词）
 */
export function createPromptAgent(model: ChatModel): Agent {
  const systemPrompt = composeSystemPrompt(PROMPT_LAYERS);

  return {
    id: 'step02',
    title: '提示词工程（三层结构）',

    async chat(input: string) {
      const trace = createTraceCollector();
      trace.push('system', '组装 System Prompt', systemPrompt);

      const reply = await model([
        { role: 'system', content: systemPrompt },
        { role: 'user', content: input },
      ]);
      trace.push('final', '结构化输出', reply);

      return { reply, trace: trace.snapshot() };
    },

    reset() {},
  };
}
