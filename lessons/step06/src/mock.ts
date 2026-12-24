import type { Model } from './model.js';

function classify(input: string) {
  if (/代码|\b(ts|typescript|bug)\b|报错|函数|类型/i.test(input)) {
    return { intent: 'code', reason: '问题包含编程关键词' };
  }
  if (/订单|退款|发票|售后|配送/.test(input)) {
    return { intent: 'support', reason: '问题涉及订单或售后' };
  }
  return { intent: 'general', reason: '没有匹配到编程或售后关键词' };
}

export const mock: Model = async (messages) => {
  const system = messages[0]?.content ?? '';
  const input = messages.at(-1)?.content ?? '';
  if (system.includes('意图路由器')) {
    return JSON.stringify(classify(input));
  }
  if (system.includes('代码专家')) {
    return '请贴出报错全文和对应代码。先对照期望类型与实际类型，若值可能是 undefined，先判空再使用。';
  }
  if (system.includes('售后专家')) {
    return input.includes('退款')
      ? '请先核对订单里的退款进度和原支付账户流水。若已超过页面预计到账时间，请凭订单号联系售后核查。'
      : '请提供订单号和当前订单状态，方便核对下一步处理方式。';
  }
  if (input.includes('咖啡') && input.includes('提神')) {
    return '咖啡因会占据腺苷受体，暂时减弱困意，但不能代替睡眠。';
  }
  return `关于「${input}」，请补充一点背景和你最想了解的部分。`;
};
