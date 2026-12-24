import { readFile } from 'node:fs/promises';
import type { Emit, Model } from './model.js';

const skills = [
  { id: 'sql-review', summary: '审查 MySQL 查询性能、索引和 SELECT * 风险' },
  { id: 'weekly-report', summary: '按成果、风险和下周计划整理研发周报' },
  { id: 'ts-code-review', summary: '审查 TypeScript PR 的类型安全、状态建模和异常处理' },
];

const catalog = skills.map(skill => `- ${skill.id}: ${skill.summary}`).join('\n');

function parseSelection(raw: string) {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return undefined;
  }
  if (typeof value !== 'object' || value === null
    || !('skillId' in value) || typeof value.skillId !== 'string'
    || !('reason' in value) || typeof value.reason !== 'string') {
    return undefined;
  }
  return { skillId: value.skillId, reason: value.reason };
}

export function createSession(complete: Model) {
  return async (input: string, emit: Emit): Promise<string> => {
    emit('skill', 'L0 技能目录', catalog);
    const raw = await complete([
      {
        role: 'system',
        content: [
          '你是技能路由器。扫描目录，最多选一个明确匹配且最具体的技能。无匹配选 none，不编造名称或路径。',
          catalog,
          '只返回 JSON：{"skillId":"目录中的原名或 none","reason":"简短理由"}',
        ].join('\n'),
      },
      { role: 'user', content: input },
    ]);
    const selection = parseSelection(raw);
    const skill = skills.find(item => item.id === selection?.skillId);

    let system = '你是一名通用助手，简洁准确地回答问题。';
    if (skill) {
      // 文件名只来自本地目录，不拼接模型返回的路径。
      const file = new URL(`../skills/${skill.id}/SKILL.md`, import.meta.url);
      let instructions: string;
      try {
        instructions = (await readFile(file, 'utf8')).trim();
      } catch (error) {
        emit('guard', '技能读取失败', String(error));
        return `无法读取 ${skill.id} 的 SKILL.md，请检查技能文件。`;
      }
      if (!instructions) {
        emit('guard', '技能文件为空', skill.id);
        return `请补全 ${skill.id} 的 SKILL.md。`;
      }
      emit('skill', `L1 按需加载 → ${skill.id}`, selection?.reason ?? skill.summary);
      system = `请按以下技能说明处理用户问题：\n${instructions}`;
    } else if (selection?.skillId === 'none') {
      emit('skill', '未命中专项技能', selection.reason);
    } else {
      emit('guard', '忽略无效选择', '路由格式有误或名称不在白名单内，改用通用助手。');
    }

    return complete([
      { role: 'system', content: system },
      { role: 'user', content: input },
    ]);
  };
}
