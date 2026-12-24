export type Role = 'system' | 'user' | 'assistant';

export type Message = {
  readonly role: Role;
  readonly content: string;
};

export type TraceKind =
  | 'system'
  | 'thought'
  | 'action'
  | 'observation'
  | 'route'
  | 'memory'
  | 'retrieval'
  | 'skill'
  | 'agent'
  | 'guard'
  | 'state'
  | 'final';

export type TraceEntry = {
  readonly kind: TraceKind;
  readonly label: string;
  readonly detail: string;
};

export type AgentTurnResult = {
  readonly reply: string;
  readonly trace: readonly TraceEntry[];
};

/**
 * 地道 TS 风格的模型抽象：只是一个函数类型，而不是单方法接口 + 实现类。
 */
export type ChatModel = (messages: readonly Message[]) => Promise<string>;

/**
 * 智能体最小契约：只读元数据 + 异步对话 + 可选状态重置。
 * 用函数工厂返回对象字面量即可满足契约，无需 abstract class BaseAgent。
 */
export type Agent = {
  readonly id: string;
  readonly title: string;
  chat(input: string): Promise<AgentTurnResult>;
  reset(): void;
};

export type StepGroup =
  | '基础内核'
  | '记忆与路由'
  | '知识与扩展'
  | '协作与生产化';

export type StepDescriptor = {
  readonly id: string;
  readonly stepNumber: string;
  readonly group: StepGroup;
  readonly title: string;
  readonly subtitle: string;
  readonly samples: readonly string[];
  readonly docFile: string;
  readonly sourceFile: string;
  readonly create: (model: ChatModel) => Agent;
};

export function createTraceCollector() {
  const entries: TraceEntry[] = [];
  return {
    push(kind: TraceKind, label: string, detail: string) {
      entries.push({ kind, label, detail });
    },
    snapshot(): readonly TraceEntry[] {
      return [...entries];
    },
  };
}
