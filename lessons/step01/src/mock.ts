import type { Model } from './model.js';

export const mock: Model = async (messages) => {
  return `收到 ${messages.length} 条消息。最后一条是「${messages.at(-1)?.content}」。`;
};
