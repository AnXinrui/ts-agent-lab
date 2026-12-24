import type { Model } from './model.js';

export const mock: Model = async (messages) => {
  const last = messages.at(-1)?.content ?? '';
  if (messages.at(-2)?.role === 'assistant' && last.startsWith('Observation: ')) {
    return JSON.stringify({ final: last.slice('Observation: '.length) });
  }

  const explicitTool = last.match(/调用工具\s+([\w.-]+)/)?.[1];
  if (explicitTool) {
    return JSON.stringify({ tool: explicitTool, arguments: {} });
  }
  if (/目录|文件/.test(last)) {
    const dir = last.match(/[\w./-]+\/[\w./-]*/)?.[0];
    if (!dir) {
      return JSON.stringify({ final: '请指定演示目录，例如 src/steps。' });
    }
    return JSON.stringify({ tool: 'fs.list_files', arguments: { dir } });
  }
  if (/仓库|项目|github/i.test(last) && /typescript|\bts\b/i.test(last)) {
    return JSON.stringify({ tool: 'github.search_repos', arguments: { query: 'typescript' } });
  }
  if (/文档|手册|规范/.test(last) && /typescript|\bts\b/i.test(last)) {
    return JSON.stringify({ tool: 'docs.read_doc', arguments: { topic: 'ts-style' } });
  }
  return JSON.stringify({ final: '本例可查 TypeScript 演示仓库、团队 TS 规范文档和 src/steps 目录快照。' });
};
