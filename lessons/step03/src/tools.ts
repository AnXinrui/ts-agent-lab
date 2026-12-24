const weather = new Map([
  ['北京', '晴，26℃'], ['上海', '多云，28℃'], ['广州', '雷阵雨，31℃'],
  ['深圳', '阵雨，30℃'], ['杭州', '晴，27℃'], ['成都', '阴，22℃'],
]);

function calculate(expression: string) {
  const parts = expression.trim().match(/^(\d+(?:\.\d+)?)\s*([+\-*/])\s*(\d+(?:\.\d+)?)$/);
  if (!parts) return '只支持两个非负数的四则运算';
  const a = Number(parts[1]);
  const b = Number(parts[3]);
  const op = parts[2];
  if (op === '/' && b === 0) return '除数不能为 0';
  const result = op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : a / b;
  return `${expression} = ${result}`;
}

export function execute(name: string, input: string) {
  switch (name) {
    case 'calculator':
      return calculate(input);
    case 'get_weather':
      return `${input}（示例）：${weather.get(input) ?? '未收录'}`;
    case 'get_time':
      return new Date().toLocaleString('zh-CN', { hour12: false });
    default:
      return `未知工具：${name}`;
  }
}
