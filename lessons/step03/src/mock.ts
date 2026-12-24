import type { Model } from './model.js';

export const mock: Model = async (messages) => {
  const text = messages.at(-1)?.content ?? '';
  if (messages.at(-2)?.role === 'assistant') {
    return JSON.stringify({ answer: text.replace(/^Observation: /, '') });
  }
  const expression = text.match(/\d+(?:\.\d+)?\s*[+\-*/]\s*\d+(?:\.\d+)?/)?.[0];
  if (expression) return JSON.stringify({ tool: 'calculator', input: expression });
  if (text.includes('天气')) {
    const city = text.match(/北京|上海|广州|深圳|杭州|成都/)?.[0];
    if (city) return JSON.stringify({ tool: 'get_weather', input: city });
    return JSON.stringify({ answer: '请提供一个示例城市，例如北京或杭州。' });
  }
  if (/时间|几点/.test(text)) return JSON.stringify({ tool: 'get_time', input: '' });
  return JSON.stringify({ answer: `收到「${text}」，本轮不需要工具。` });
};
