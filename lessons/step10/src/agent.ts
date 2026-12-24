import type { Emit, Model } from './model.js';

type Plan = { goal: string; steps: string[] };

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function readPlan(raw: string): Plan | undefined {
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return;
    if (!('goal' in value) || !isText(value.goal) || !('steps' in value)) return;
    const steps: unknown = value.steps;
    if (Array.isArray(steps) && steps.length === 3 && steps.every(isText)) {
      return { goal: value.goal, steps };
    }
  } catch {
    return undefined;
  }
}

export function createSession(complete: Model) {
  return async (input: string, emit: Emit): Promise<string> => {
    const raw = await complete([
      { role: 'system', content: '你是 Planner。把需求拆成三步，只输出 JSON：{"goal":"目标","steps":["第一步","第二步","第三步"]}。' },
      { role: 'user', content: input },
    ]);
    const parsed = readPlan(raw);
    if (!parsed) emit('guard', '规划格式不符', '改用本地三步计划。');
    const plan = parsed ?? { goal: input, steps: ['明确边界', '设计最小方案', '列出验收方法'] };
    const steps = plan.steps.map((step, i) => `${i + 1}. ${step}`).join('\n');
    emit('agent', 'Planner · 规划', `${plan.goal}\n${steps}`);

    const draft = await complete([
      { role: 'system', content: '你是 Executor。围绕原始需求，按计划为每一步写出具体做法，产出初稿。' },
      { role: 'user', content: `需求：${input}\n目标：${plan.goal}\n步骤：\n${steps}` },
    ]);
    emit('agent', 'Executor · 初稿', draft);

    emit('agent', 'Reviewer · 评审', '对照原始需求检查初稿，补齐验收条件。');
    return complete([
      { role: 'system', content: '你是 Reviewer。对照原始需求修正初稿，补充遗漏和可验证的验收条件，直接输出定稿。' },
      { role: 'user', content: `需求：${input}\n初稿：\n${draft}` },
    ]);
  };
}
