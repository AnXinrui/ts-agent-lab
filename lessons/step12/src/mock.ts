import type { Model } from './model.js';

export const mock: Model = async (messages, signal) => {
  signal?.throwIfAborted();
  const role = messages[0]?.content ?? '';
  const text = messages.at(-1)?.content ?? '';
  if (role.includes('需求分类器')) {
    if (text.includes('支付')) {
      return JSON.stringify({ category: 'high_risk', summary: '涉及支付接口指标，需要人工确认' });
    }
    return JSON.stringify({ category: 'normal', summary: '普通接口调用统计' });
  }

  const [query, data] = text.split('\n模拟数据：');
  if (!query || !data) return '缺少模拟数据，无法生成报表。';
  return `${query}：${data}`;
};
