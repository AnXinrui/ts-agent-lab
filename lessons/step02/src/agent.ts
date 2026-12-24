import type { Emit, Model } from './model.js';

const sections = {
  角色: '你是 TypeScript 导师，读者刚学会用 Node 运行第一个程序。',
  约束: '先给一个具体例子。信息不足时指出缺什么，不猜测运行结果。限 200 字。',
  格式: '用【结论】【例子】【下一步】三段回答。',
};

export function createSession(complete: Model) {
  const system = Object.entries(sections)
    .map(([title, text]) => `# ${title}\n${text}`)
    .join('\n\n');

  return async (input: string, emit: Emit) => {
    emit('system', '本轮系统提示词', system);
    return complete([
      { role: 'system', content: system },
      { role: 'user', content: input },
    ]);
  };
}
