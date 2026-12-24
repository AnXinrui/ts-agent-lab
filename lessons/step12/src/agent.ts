import type { Emit, Model } from './model.js';

type State =
  | { node: 'idle' }
  | { node: 'approval_gate'; id: number; request: string };

type Risk = { category: 'normal' | 'high_risk'; summary: string };

const readOnly = /^(查询|查看)(今天|本周|上周)(支付|订单)?接口调用(统计|次数|量)[。？?]?$/;

async function classify(input: string, complete: Model): Promise<Risk> {
  if (!readOnly.test(input)) {
    return { category: 'high_risk', summary: '不在本地允许自动处理的只读查询范围内' };
  }
  const raw = await complete([
    {
      role: 'system',
      content: '你是需求分类器。支付等敏感指标标为 high_risk，其余普通统计标为 normal。'
        + '只返回 JSON：{"category":"normal","summary":"一句话原因"}。',
    },
    { role: 'user', content: input },
  ]);
  const fallback: Risk = { category: 'high_risk', summary: '无法确认分类结果，暂停自动处理' };
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return fallback;
  }
  if (typeof value !== 'object' || value === null) return fallback;
  if (!('category' in value) || !('summary' in value)) return fallback;
  const { category, summary } = value;
  if (category !== 'normal' && category !== 'high_risk') return fallback;
  if (typeof summary !== 'string' || !summary.trim()) return fallback;
  return { category, summary };
}

export function createSession(complete: Model) {
  let state: State = { node: 'idle' };
  let nextId = 1;

  return async (input: string, emit: Emit): Promise<string> => {
    const text = input.trim();
    if (state.node === 'approval_gate') {
      const { id, request } = state;
      if (text !== `批准 ${id}` && text !== `拒绝 ${id}`) {
        emit('guard', 'approval_gate', `申请 ${id} 仍在等待，未替换原申请。`);
        return `待审批：「${request}」。请输入“批准 ${id}”或“拒绝 ${id}”。`;
      }
      state = { node: 'idle' };
      if (text === `拒绝 ${id}`) {
        emit('state', 'approval_gate → end', `申请 ${id} 已拒绝。`);
        return `已拒绝「${request}」，未执行任何操作。`;
      }
      emit('state', 'approval_gate → simulate', `申请 ${id} 仅做本地演示。`);
      emit('state', 'simulate → end', '未调用模型或业务接口。');
      return `【本地模拟】已批准「${request}」，未执行任何真实操作。`;
    }
    if (/^(批准|拒绝)/.test(text)) {
      emit('guard', '无待审批申请', '忽略审批指令。');
      return '当前会话没有待审批申请。';
    }

    const risk = await classify(text, complete);
    emit('state', 'classify', `${risk.category}：${risk.summary}`);
    if (risk.category === 'high_risk') {
      const id = nextId++;
      state = { node: 'approval_gate', id, request: text };
      emit('guard', 'classify → approval_gate', `申请 ${id} 已挂起，跳过执行节点。`);
      return `「${text}」待审批：${risk.summary}。仅本地模拟，请输入“批准 ${id}”或“拒绝 ${id}”。`;
    }

    emit('state', 'classify → execute', '只读查询，使用本地样例数据。');
    const report = await complete([
      { role: 'system', content: '你是报表助手。只用给出的模拟数据写一句统计结果，不声称访问过真实系统。' },
      { role: 'user', content: `${text}\n模拟数据：共 1200 次，成功 1194 次，失败 6 次。` },
    ]);
    emit('state', 'execute → end', '模拟报表已生成。');
    return `【模拟报表】${report}`;
  };
}
