import type { Emit, Message, Model } from './model.js';

const documents = [
  {
    id: 'doc-1',
    title: 'TypeScript 类型建模规范',
    text: `TypeScript（TS）规范建议优先用 type 声明数据形状与可辨识联合类型。

接口边界处做运行时校验，内部逻辑依赖编译器收窄类型。`,
  },
  {
    id: 'doc-2',
    title: 'RAG 检索增强原理',
    text: `RAG 先把知识库文档切块，给切片建索引，再按问题检索 Top-K 片段。可用关键词或向量检索。

RAG 把检索片段作为参考资料交给模型，要求只依据资料作答，证据不足时明确说明，从而减少幻觉。`,
  },
  {
    id: 'doc-3',
    title: '报销与差旅制度',
    text: `市内加班打车报销：21:00 后可实报实销。

跨城差旅住宿：一线城市上限 500 元/晚，需在行程结束后 15 个工作日内提交电子发票。`,
  },
  {
    id: 'doc-4',
    title: '发布回滚应急流程',
    text: `线上发布出现故障或异常时，应急处理优先切流或回滚至上一稳定版本，禁止直接在线上修改配置。

回滚完成后 30 分钟内拉群同步根因与影响范围。`,
  },
];

const vocabulary = [
  '规范', '类型', '联合类型', '接口', '校验', '知识库', '检索', '切块', '切片', '向量', '幻觉',
  '加班', '打车', '报销', '差旅', '住宿', '发票', '线上', '发布', '故障', '异常',
  '应急', '切流', '回滚', '配置', '根因',
];

function terms(text: string) {
  const chinese = vocabulary.filter(word => text.includes(word));
  const english = text.toLowerCase().match(/[a-z]+/g) ?? [];
  return new Set([...chinese, ...english]);
}

function splitDocument(doc: { id: string; title: string; text: string }) {
  return doc.text.trim().split(/\n\s*\n/).map((content, index) => ({
    id: `${doc.id}#${index + 1}`,
    title: doc.title,
    content,
    words: terms(content),
  }));
}

const chunks = documents.flatMap(splitDocument);

function retrieveTopK(input: string, k: number) {
  const query = [...terms(input)];
  return chunks
    .map(chunk => ({ ...chunk, score: query.filter(word => chunk.words.has(word)).length }))
    .filter(hit => hit.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

function context(input: string, evidence: string): Message[] {
  return [
    {
      role: 'system',
      content: `只根据以下片段回答，每条结论标注对应的方括号编号。资料未覆盖的部分请说明无法确定。\n${evidence}`,
    },
    { role: 'user', content: input },
  ];
}

export function createSession(complete: Model) {
  return async (input: string, emit: Emit): Promise<string> => {
    const hits = retrieveTopK(input, 2);
    if (hits.length === 0) {
      emit('retrieval', '知识检索（命中 0 条）', '没有匹配的片段，跳过模型调用');
      return '当前知识库未找到相关资料，无法确定答案。';
    }

    const sources = hits.map(hit => `[${hit.id}] ${hit.title}`);
    const scores = hits.map(hit => `${hit.id} score=${hit.score}`);
    emit('retrieval', `知识检索（命中 ${hits.length} 条）`, scores.join('；'));
    const evidence = hits.map(hit => `[${hit.id}] ${hit.content}`).join('\n');
    const reply = await complete(context(input, evidence));
    return `${reply}\n参考来源：${sources.join('；')}`;
  };
}
