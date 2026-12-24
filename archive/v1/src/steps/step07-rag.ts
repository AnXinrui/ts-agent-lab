import { createTraceCollector, type Agent, type ChatModel } from '../core/types.js';

type DocChunk = {
  readonly id: string;
  readonly title: string;
  readonly content: string;
  readonly keywords: readonly string[];
};

const KNOWLEDGE_BASE: readonly DocChunk[] = [
  {
    id: 'doc-1',
    title: 'TypeScript 类型建模规范',
    content:
      '优先使用 type 声明数据形状与可辨识联合类型（Discriminated Unions）；接口边界处做运行时校验，内部逻辑依赖编译器收窄类型。',
    keywords: ['typescript', 'ts', '类型', '联合类型', 'type', '规范'],
  },
  {
    id: 'doc-2',
    title: 'RAG 检索增强原理',
    content:
      'RAG 分三步：文档切块建索引 → 按用户问题检索 Top-K 片段 → 把片段注入 Prompt 要求模型仅依据参考资料作答，显著降低幻觉。',
    keywords: ['rag', '检索', '知识库', '幻觉', '切片', '向量'],
  },
  {
    id: 'doc-3',
    title: '报销与差旅制度',
    content:
      '市内加班打车 21:00 后可实报实销；跨城差旅住宿一线城市上限 500 元/晚，需在行程结束后 15 个工作日内提交电子发票。',
    keywords: ['报销', '差旅', '打车', '住宿', '发票', '加班'],
  },
  {
    id: 'doc-4',
    title: '发布回滚应急流程',
    content:
      '线上发布异常时优先切流或回滚至上一稳定版本，禁止直接在线上修改配置；回滚完成后 30 分钟内拉群同步根因与影响范围。',
    keywords: ['发布', '回滚', '故障', '应急', '线上', '异常'],
  },
];

function scoreChunk(query: string, chunk: DocChunk): number {
  const lower = query.toLowerCase();
  let score = 0;
  for (const kw of chunk.keywords) {
    if (lower.includes(kw.toLowerCase())) score += 2;
  }
  const tokens = lower.split(/[\s，。！？,?!]+/).filter((t) => t.length >= 2);
  for (const tok of tokens) {
    if (chunk.content.toLowerCase().includes(tok)) score += 1;
  }
  return score;
}

function retrieveTopK(query: string, k = 2): readonly (DocChunk & { score: number })[] {
  return KNOWLEDGE_BASE
    .map((chunk) => ({ ...chunk, score: scoreChunk(query, chunk) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

/**
 * Step 07 · RAG（检索增强生成）
 */
export function createRagAgent(model: ChatModel): Agent {
  return {
    id: 'step07',
    title: 'RAG（检索增强生成）',

    async chat(input: string) {
      const trace = createTraceCollector();
      const hits = retrieveTopK(input, 2);

      const refText =
        hits.length > 0
          ? hits.map((h, i) => `${i + 1}. 【${h.title}】${h.content}`).join('\n')
          : '未检索到相关知识片段。';

      trace.push(
        'retrieval',
        `知识检索（命中 ${hits.length} 条）`,
        hits.length > 0
          ? hits.map((h) => `${h.id} ${h.title} (score=${h.score})`).join(' | ')
          : '无命中片段，防止幻觉将拒答'
      );

      const reply = await model([
        {
          role: 'system',
          content: '请严格依据[参考知识]回答[用户问题]。如果参考知识未覆盖，明确告知无法确定，不要编造。',
        },
        {
          role: 'user',
          content: `[参考知识]\n${refText}\n[用户问题]\n${input}`,
        },
      ]);
      trace.push('final', '基于证据生成', reply);

      return { reply, trace: trace.snapshot() };
    },

    reset() {},
  };
}
