type Field = { type: 'number' | 'string'; enum?: readonly string[] };
type Args = Record<string, unknown>;

function tool<T>(name: string, description: string, properties: Record<string, Field>,
  parse: (args: Args) => T, execute: (args: T) => string) {
  const parameters = {
    type: 'object', properties, required: Object.keys(properties), additionalProperties: false,
  };
  return {
    schema: { type: 'function', function: { name, description, parameters } },
    run(text: string) {
      const data: unknown = JSON.parse(text);
      if (!data || typeof data !== 'object' || Array.isArray(data) ||
          Object.keys(data).some((key) => !Object.hasOwn(properties, key))) {
        throw new Error('工具参数必须是只包含声明字段的对象');
      }
      return execute(parse({ ...data }));
    },
  };
}

const orders = new Map([
  ['ORD-1001', '配送中，金额 ¥129，今日 19:00 前送达'],
  ['ORD-1002', '已签收，金额 ¥58'],
]);
const temperatures = new Map([['上海', 28], ['北京', 26], ['杭州', 27], ['深圳', 30]]);

const lookup = tool('lookup_order', '查询示例订单', { orderId: { type: 'string' } },
  ({ orderId }) => {
    if (typeof orderId !== 'string' || !/^ORD-\d+$/i.test(orderId)) throw new Error('需要 ORD-数字');
    return orderId.toUpperCase();
  },
  (id) => `${id}：${orders.get(id) ?? '未找到订单'}`,
);

const weather = tool('query_weather', '查询示例气温，默认传 celsius', {
  city: { type: 'string' }, unit: { type: 'string', enum: ['celsius', 'fahrenheit'] },
}, ({ city, unit }) => {
  if (typeof city !== 'string' || !city.trim()) throw new Error('缺少城市名');
  if (unit !== 'celsius' && unit !== 'fahrenheit') throw new Error('温度单位不正确');
  return { city: city.trim(), unit };
}, ({ city, unit }) => {
  const c = temperatures.get(city);
  if (c === undefined) return `暂无 ${city} 的气温数据`;
  return `${city}：${unit === 'celsius' ? `${c}℃` : `${Math.round(c * 1.8 + 32)}℉`}`;
});

const calculate = tool('calculate', '执行四则运算', {
  a: { type: 'number' }, op: { type: 'string', enum: ['+', '-', '*', '/'] }, b: { type: 'number' },
}, ({ a, op, b }) => {
  if (typeof a !== 'number' || typeof b !== 'number' || !Number.isFinite(a) || !Number.isFinite(b)) {
    throw new Error('a 和 b 必须是有限数字');
  }
  if (op !== '+' && op !== '-' && op !== '*' && op !== '/') throw new Error('运算符不支持');
  return { a, op, b };
}, ({ a, op, b }) => {
  if (op === '/' && b === 0) throw new Error('除数不能为 0');
  const value = op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : a / b;
  return `${a} ${op} ${b} = ${value}`;
});

export const tools = [lookup, weather, calculate];
