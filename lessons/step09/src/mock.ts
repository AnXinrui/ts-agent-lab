import type { Model } from './model.js';

export const mock: Model = async (messages) => {
  const system = messages.find(message => message.role === 'system')?.content ?? '';
  const input = messages.at(-1)?.content ?? '';

  if (system.includes('技能路由器')) {
    if (/周报|汇报|总结/.test(input)) {
      return JSON.stringify({ skillId: 'weekly-report', reason: '需要整理本周成果和计划' });
    }
    if (/sql|数据库|索引|慢查询/i.test(input)) {
      return JSON.stringify({ skillId: 'sql-review', reason: '需要检查 SQL 或索引' });
    }
    if (/code review|代码审查|\bpr\b|重构/i.test(input)) {
      return JSON.stringify({ skillId: 'ts-code-review', reason: '需要审查 TypeScript 代码' });
    }
    return JSON.stringify({ skillId: 'none', reason: '没有匹配的专项任务' });
  }

  // 从本轮实际加载的 Markdown 提取条目，修改技能文件后能直接看到差异。
  const items = system.split('\n').filter(line => line.startsWith('- ')).join('\n');
  if (system.includes('# SQL 审查规范')) {
    return `请提供 SQL 原文、表结构和索引定义，方便逐项核对：\n${items}`;
  }
  if (system.includes('# 周报输出模板')) {
    return `请按以下三段补充本周素材：\n${items}`;
  }
  if (system.includes('# TS 代码审查清单')) {
    return `请贴出 PR 的代码差异，审查时会重点看：\n${items}`;
  }
  return `收到「${input}」。本轮没有使用专项技能。你可以试试 SQL 审查、研发周报或 TS 代码审查。`;
};
