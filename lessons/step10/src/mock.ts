import type { Model } from './model.js';

export const mock: Model = async (messages, signal) => {
  signal?.throwIfAborted();
  const role = messages[0]?.content ?? '';
  const text = messages.at(-1)?.content ?? '';
  const training = /TypeScript|新人|上手/i.test(text);
  const monitor = /API|监控/i.test(text);

  if (role.includes('Planner')) {
    let steps = ['界定需求范围', '做一个最小版本', '收集反馈'];
    if (training) steps = ['搭好环境', '练习类型收窄', '交付一个小程序'];
    else if (monitor) steps = ['限定监听范围', '采集指标', '验证告警'];
    return JSON.stringify({ goal: text, steps });
  }

  if (role.includes('Executor')) {
    let details = ['确定一个目标用户', '先走通最常用的流程', '请用户试用并记录卡点'];
    if (training) {
      details = ['第 1 天运行 tsc', '第 2～4 天用 typeof 校验输入', '第 5～7 天写一个命令行记账本'];
    } else if (monitor) {
      details = ['代理只监听 127.0.0.1', '按路由记录状态码和耗时', '连续三次 5xx 时提示'];
    }
    const steps = text.split('\n步骤：\n').at(-1) ?? '';
    return steps.split('\n').map((step, i) => `${step}：${details[i] ?? '确认交付物'}`).join('\n');
  }

  const draft = text.split('\n初稿：\n').at(-1) ?? '';
  let check = '请一位新用户独立完成核心流程，记录用时和失败点。';
  if (training) check = '第 7 天演示一次正常记账和一次非法金额输入，确认后者不会写入。';
  else if (monitor) check = '模拟三次 503，确认触发告警；检查日志不含请求正文和令牌。';
  return `${draft}\n验收：${check}`;
};
