import { safeParseJson } from '../core/json.js';
import { createTraceCollector, type Agent, type ChatModel } from '../core/types.js';

type NodeId = 'classify' | 'approval_gate' | 'execute' | 'end';

type WorkflowState = {
  readonly input: string;
  category: 'normal' | 'high_risk';
  summary: string;
  approved: boolean;
  output: string;
};

type ClassifyResult = {
  readonly category: 'normal' | 'high_risk';
  readonly summary: string;
};

/**
 * Step 12 · 工作流状态机（显式节点 + 条件边 + 可观测流转）
 *
 * 把「不确定的自由循环」收束为「确定性的有向图状态机」，高风险分支自动走向人工审批拦截。
 */
export function createWorkflowAgent(model: ChatModel): Agent {
  return {
    id: 'step12',
    title: '工作流状态机（图编排）',

    async chat(input: string) {
      const trace = createTraceCollector();
      const state: WorkflowState = {
        input,
        category: 'normal',
        summary: '',
        approved: false,
        output: '',
      };

      let current: NodeId = 'classify';

      while (current !== 'end') {
        if (current === 'classify') {
          const raw = await model([
            {
              role: 'system',
              content:
                '你是需求分类器，判断是否涉及删除/发布/退款等高风险变更，只返回 JSON：{"category":"normal|high_risk","summary":"一句话说明"}',
            },
            { role: 'user', content: state.input },
          ]);
          const parsed = safeParseJson<ClassifyResult>(raw);
          state.category = parsed?.category === 'high_risk' ? 'high_risk' : 'normal';
          state.summary = parsed?.summary ?? '按常规路径处理';

          trace.push('state', '节点 classify', `分类=${state.category}（${state.summary}）`);
          current = state.category === 'high_risk' ? 'approval_gate' : 'execute';
          continue;
        }

        if (current === 'approval_gate') {
          state.approved = false;
          state.output = `【工作流已挂起待审批】检测到高风险操作：「${state.input}」。\n原因：${state.summary}。\n请经管理员确认后再放行执行节点。`;
          trace.push('guard', '节点 approval_gate', '条件边命中高风险分支 → 拦截并挂起，跳过自动执行');
          current = 'end';
          continue;
        }

        if (current === 'execute') {
          state.output = await model([
            { role: 'system', content: '你是工作流执行节点，请简洁给出执行结果。' },
            { role: 'user', content: state.input },
          ]);
          trace.push('state', '节点 execute', '低风险快速通道 → 执行完成');
          current = 'end';
        }
      }

      trace.push('final', '状态机结束 (end)', state.output);
      return { reply: state.output, trace: trace.snapshot() };
    },

    reset() {},
  };
}
