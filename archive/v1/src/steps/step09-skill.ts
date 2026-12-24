import { safeParseJson } from '../core/json.js';
import { createTraceCollector, type Agent, type ChatModel } from '../core/types.js';

/**
 * 技能采用 L0（元数据目录）+ L1（按需加载的完整 SOP 指令）两层渐进披露，
 * 避免一次性把所有技能说明书塞进 System Prompt 浪费 Token。
 */
type Skill = {
  readonly id: string;
  readonly summary: string; // L0: 始终可见的简短描述
  readonly instructions: string; // L1: 命中后才按需注入的详细指令
};

const SKILLS: readonly Skill[] = [
  {
    id: 'sql-review',
    summary: '审查 MySQL SQL 性能、索引命中与 SELECT * 风险',
    instructions:
      '【SQL 审查规范】逐项检查：1) 是否使用了 SELECT *；2) WHERE 条件是否命中联合索引最左前缀；3) 是否存在隐式类型转换或函数导致索引失效。',
  },
  {
    id: 'weekly-report',
    summary: '按「成果 + 风险 + 下周计划」模板生成研发周报',
    instructions:
      '【周报输出模板】输出固定三段：本周完成（量化成果）、风险阻塞（含责任人与截止日）、下周计划（按优先级排序）。',
  },
  {
    id: 'ts-code-review',
    summary: '审查 TypeScript 类型安全、状态建模与异常处理',
    instructions:
      '【TS 代码审查清单】重点看：1) 禁止无理由 any；2) 状态流转用可辨识联合类型；3) 网络调用有超时和错误兜底。',
  },
];

type SkillSelection = {
  readonly skillId: string;
  readonly reason: string;
};

/**
 * Step 09 · Skills 技能编排（L0 目录路由 → L1 按需披露）
 */
export function createSkillAgent(model: ChatModel): Agent {
  const skillMap = new Map(SKILLS.map((s) => [s.id, s]));
  const l0Catalog = SKILLS.map((s) => `- ${s.id}: ${s.summary}`).join('\n');

  return {
    id: 'step09',
    title: 'Skills 编排（渐进式披露）',

    async chat(input: string) {
      const trace = createTraceCollector();
      trace.push('skill', 'L0 技能目录扫描', `仅注入 ${SKILLS.length} 条摘要，节省上下文 Token`);

      const pickRaw = await model([
        {
          role: 'system',
          content: `你是技能路由器，根据用户需求从下列 L0 目录决定是否加载专项技能：\n${l0Catalog}\n只输出 JSON：{"skillId":"技能id或none","reason":"理由"}`,
        },
        { role: 'user', content: input },
      ]);

      const selection = safeParseJson<SkillSelection>(pickRaw);
      const skill = selection ? skillMap.get(selection.skillId) : undefined;

      if (skill) {
        trace.push('skill', `L1 按需加载 → ${skill.id}`, selection?.reason ?? '命中专项技能');
      } else {
        trace.push('skill', '未命中专项技能', selection?.reason ?? '按默认通用助手处理');
      }

      const reply = await model([
        {
          role: 'system',
          content: skill
            ? `请严格遵循以下已加载技能指令完成任务：\n${skill.instructions}`
            : '你是一名通用助手，简洁准确回答用户问题。',
        },
        { role: 'user', content: input },
      ]);
      trace.push('final', '按技能执行完成', reply);

      return { reply, trace: trace.snapshot() };
    },

    reset() {},
  };
}
