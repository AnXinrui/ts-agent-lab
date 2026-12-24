import type { Model } from './model.js';

export const mock: Model = async (messages) => {
  const results = messages.filter((message) => message.role === 'tool');
  if (results.length) {
    return { role: 'assistant', content: results.map((result) => result.content).join('\n') };
  }
  const input = messages[0]?.content ?? '';
  const calls = [];
  for (const [orderId] of input.matchAll(/ORD-\d+/gi)) {
    calls.push({ name: 'lookup_order', arguments: JSON.stringify({ orderId }) });
  }
  const city = input.match(/北京|上海|杭州|深圳/)?.[0];
  if (city) {
    const unit = input.includes('华氏') ? 'fahrenheit' : 'celsius';
    calls.push({ name: 'query_weather', arguments: JSON.stringify({ city, unit }) });
  }
  const expr = input.replace(/ORD-\d+/gi, '').match(/(\d+(?:\.\d+)?)\s*([+\-*/])\s*(\d+(?:\.\d+)?)/);
  if (expr) {
    const args = { a: Number(expr[1]), op: expr[2], b: Number(expr[3]) };
    calls.push({ name: 'calculate', arguments: JSON.stringify(args) });
  }
  if (!calls.length) return { role: 'assistant', content: '试试「查 ORD-1001 和 ORD-1002」。' };
  return {
    role: 'assistant',
    content: null,
    tool_calls: calls.map((fn, index) => ({ id: `call_${index + 1}`, type: 'function', function: fn })),
  };
};
