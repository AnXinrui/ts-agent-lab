import type { Model } from './model.js';

export const mock: Model = async (messages) => {
  const question = messages.at(-1)?.content ?? '';
  const system = messages[0]?.content ?? '';
  const excerpts = system.split('\n').filter(line => line.startsWith('['));
  if (excerpts.length === 0) {
    return '没有可引用的资料，无法确定答案。';
  }
  return `关于「${question}」，资料原文如下：\n${excerpts.join('\n')}`;
};
