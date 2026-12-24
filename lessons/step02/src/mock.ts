import type { Model } from './model.js';

export const mock: Model = async (messages) => {
  const system = messages.find((message) => message.role === 'system');
  if (!system) return '没有收到角色说明。';
  if (messages.at(-1)?.content.includes('interface')) {
    return [
      '【结论】对象结构两者都能写，联合类型用 type。',
      '【例子】type Role = "user" | "assistant";',
      '【下一步】给 Message 的 role 属性标上 Role。',
    ].join('\n');
  }
  return `收到 ${messages.length} 条消息。请检查轨迹中的格式要求：${system.content.split('# 格式\n').at(-1)}`;
};
