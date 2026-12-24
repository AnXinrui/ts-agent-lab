import type { ChatModel, Message } from '../core/types.js';

function lastContent(messages: readonly Message[], role?: Message['role']): string {
  for (let i = messages.length - 1; i >= 0; i--) {
    const msg = messages[i];
    if (msg && (!role || msg.role === role)) return msg.content;
  }
  return '';
}

function systemContent(messages: readonly Message[]): string {
  return messages
    .filter((m) => m.role === 'system')
    .map((m) => m.content)
    .join('\n');
}

function extractCity(text: string): string {
  const cities = ['北京', '上海', '广州', '深圳', '杭州', '成都'];
  return cities.find((c) => text.includes(c)) ?? '北京';
}

function extractExpression(text: string): string | null {
  const m = text.match(/(\d+(?:\.\d+)?\s*[+\-*/]\s*\d+(?:\.\d+)?)/);
  return m?.[1]?.replace(/\s+/g, '') ?? null;
}

/**
 * 教学用 Mock 模型：按场景与上下文返回确定性结构化结果，
 * 零 API Key 也能完整观察 12 步智能体的每一步执行轨迹。
 */
export function createMockModel(stepId: string): ChatModel {
  return async (messages: readonly Message[]): Promise<string> => {
    const sys = systemContent(messages);
    const lastUser = lastContent(messages, 'user');
    const allText = messages.map((m) => m.content).join('\n');
    const obsCount = messages.filter(
      (m) => m.role === 'user' && m.content.startsWith('Observation:')
    ).length;

    switch (stepId) {
      case 'step01':
        return `你好！这是 Step01 最小对话智能体（Mock 模式）。你刚刚说的是：「${lastUser}」。\n这一步没有任何工具、记忆或策略，仅仅把消息交给模型并返回结果。`;

      case 'step02':
        return [
          `【结论】已按三层系统提示词约束处理你的问题：「${lastUser}」`,
          '【要点】',
          '1. 角色层：限定为 TypeScript 架构导师；',
          '2. 规则层：拒绝编造事实，优先给可执行示例；',
          '3. 格式层：强制输出「结论 → 要点 → 下一步」。',
          '【下一步】试着换成真实大模型，观察同样的提示词如何约束输出结构。',
        ].join('\n');

      case 'step03': {
        if (obsCount === 0) {
          const expr = extractExpression(lastUser);
          if (expr) {
            return JSON.stringify({
              thought: `用户需要精确计算 ${expr}，不能心算，应调用 calculator 工具。`,
              action: 'calculator',
              actionInput: expr,
            });
          }
          if (lastUser.includes('天气')) {
            const city = extractCity(lastUser);
            return JSON.stringify({
              thought: `用户询问${city}天气，需要调用实时天气工具获取 Observation。`,
              action: 'get_weather',
              actionInput: city,
            });
          }
          if (lastUser.includes('时间') || lastUser.includes('几点')) {
            return JSON.stringify({
              thought: '用户询问当前时间，调用 get_time 工具查询。',
              action: 'get_time',
              actionInput: '',
            });
          }
          return JSON.stringify({
            thought: '这个问题不需要外部工具，可以直接作答。',
            final: `（ReAct 直答）关于「${lastUser}」，我已思考完毕：你可以试试问我「北京天气怎么样」或「计算 128*36」来观察完整循环。`,
          });
        }
        const obs = lastUser.replace(/^Observation:\s*/, '');
        return JSON.stringify({
          thought: `已拿到工具返回的观察结果（${obs}），信息足够，可以给最终回答。`,
          final: `根据工具查询结果：${obs}。`,
        });
      }

      case 'step04': {
        if (obsCount === 0) {
          const expr = extractExpression(lastUser);
          if (expr) {
            const m = expr.match(/^(\d+(?:\.\d+)?)([+\-*/])(\d+(?:\.\d+)?)$/);
            if (m) {
              return JSON.stringify({
                type: 'tool_call',
                thought: '解析出结构化算术参数，按 schema 调用 calculate。',
                tool: 'calculate',
                args: { a: Number(m[1]), op: m[2], b: Number(m[3]) },
              });
            }
          }
          if (lastUser.includes('天气')) {
            return JSON.stringify({
              type: 'tool_call',
              thought: '按 JSON Schema 提取 city 参数，调用 query_weather。',
              tool: 'query_weather',
              args: { city: extractCity(lastUser), unit: 'celsius' },
            });
          }
          if (lastUser.includes('订单') || lastUser.includes('ORD')) {
            const orderId = lastUser.match(/ORD-\d+/i)?.[0]?.toUpperCase() ?? 'ORD-1001';
            return JSON.stringify({
              type: 'tool_call',
              thought: `提取到订单号 ${orderId}，调用 lookup_order。`,
              tool: 'lookup_order',
              args: { orderId },
            });
          }
          return JSON.stringify({
            type: 'final',
            thought: '无需调用注册工具，直接回复。',
            answer: `已理解你的请求：「${lastUser}」。你可以试试「查订单 ORD-1001」或「计算 25 * 16」。`,
          });
        }
        const obs = lastUser.replace(/^Observation:\s*/, '');
        return JSON.stringify({
          type: 'final',
          thought: '工具执行成功，整理结构化结果为自然语言回答。',
          answer: `已完成工具调用，结果如下：${obs}`,
        });
      }

      case 'step05': {
        const extractName = (text: string): string | null => {
          const fromSummary = text.match(/用户姓名[：:]\s*([^\s；，。！？,!.\n]{1,12})/);
          if (fromSummary?.[1]) {
            return fromSummary[1];
          }
          const fromIntro = text.match(/我叫(?!什么)([^\s，。！？,!.?？吗呢呀]{1,12})/);
          return fromIntro?.[1] ?? null;
        };
        if (sys.includes('压缩历史对话为简短摘要')) {
          const name = extractName(allText);
          const preferMatch = allText.match(/喜欢([^\s，。！？,!.]{1,16})/);
          const facts = [
            name ? `用户姓名：${name}` : null,
            preferMatch ? `用户偏好：喜欢${preferMatch[1]}` : null,
          ].filter(Boolean);
          return facts.length > 0 ? facts.join('；') : '用户进行了多轮日常自我介绍与测试。';
        }
        const rememberedName = extractName(allText);
        if (lastUser.includes('我叫什么') || lastUser.includes('我是谁')) {
          return rememberedName
            ? `我记得！你之前告诉我你叫「${rememberedName}」。`
            : '当前记忆里还没有你的名字，你可以先告诉我「我叫xxx」。';
        }
        const introName = extractName(lastUser);
        if (introName) {
          return `好的 ${introName}，我已经记住你的信息了。你可以继续多聊几轮触发记忆压缩，再问我「我叫什么」。`;
        }
        return `已记录本轮对话：「${lastUser}」。多聊几轮后，早期对话会自动压缩成摘要保留在上下文里。`;
      }

      case 'step06': {
        if (sys.includes('意图路由器')) {
          if (/代码|ts|typescript|bug|报错|函数|类型/i.test(lastUser)) {
            return JSON.stringify({ intent: 'code', reason: '包含编程或 TypeScript 关键词' });
          }
          if (/订单|退款|发票|售后|配送/i.test(lastUser)) {
            return JSON.stringify({ intent: 'support', reason: '涉及订单与售后咨询' });
          }
          return JSON.stringify({ intent: 'general', reason: '属于通用知识问答' });
        }
        if (sys.includes('TypeScript 工程师')) {
          return `[代码专家回复] 针对「${lastUser}」：建议优先使用 \`type\` 联合类型和纯函数工厂建模，把运行时校验放在边界层。`;
        }
        if (sys.includes('售后客服专家')) {
          return `[售后专家回复] 关于「${lastUser}」：请提供订单号，我会按 7 天无理由 / 物流异常流程为你优先核查处理。`;
        }
        return `[通用顾问回复] 收到你的问题「${lastUser}」，已由通用专家路由处理。`;
      }

      case 'step07': {
        const refBlock = lastUser.match(/\[参考知识\]\n([\s\S]*?)\n\[用户问题\]/)?.[1]?.trim();
        const question = lastUser.match(/\[用户问题\]\n([\s\S]*)$/)?.[1]?.trim() ?? lastUser;
        if (!refBlock || refBlock.includes('未检索到')) {
          return `根据当前本地知识库，未找到与「${question}」直接匹配的文档片段，因此不进行编造。`;
        }
        return `基于检索到的知识片段，为你整理关于「${question}」的回答：\n\n${refBlock}\n\n（以上结论严格来源于检索命中的文档，避免模型凭空幻觉。）`;
      }

      case 'step08': {
        if (obsCount === 0) {
          if (lastUser.includes('仓库') || lastUser.includes('项目') || lastUser.includes('github')) {
            return JSON.stringify({
              thought: '从 MCP 工具清单中发现 github.search_repos，发起标准 MCP tools/call。',
              tool: 'github.search_repos',
              arguments: { query: 'typescript-agent' },
            });
          }
          if (lastUser.includes('文档') || lastUser.includes('手册') || lastUser.includes('规范')) {
            return JSON.stringify({
              thought: '从 MCP 工具清单中发现 docs.read_doc，发起标准 MCP tools/call。',
              tool: 'docs.read_doc',
              arguments: { topic: 'ts-style' },
            });
          }
          return JSON.stringify({
            thought: '调用本地文件系统 MCP Server 的 fs.list_files 查看目录。',
            tool: 'fs.list_files',
            arguments: { dir: 'src/steps' },
          });
        }
        const obs = lastUser.replace(/^Observation:\s*/, '');
        return JSON.stringify({
          thought: '已收到 MCP Server 返回结果，整理回答。',
          final: `通过 MCP 标准协议调用完成，返回内容：\n${obs}`,
        });
      }

      case 'step09': {
        if (sys.includes('技能路由器')) {
          if (/sql|数据库|索引|慢查询/i.test(lastUser)) {
            return JSON.stringify({ skillId: 'sql-review', reason: '匹配数据库与 SQL 审查技能' });
          }
          if (/周报|汇报|总结/i.test(lastUser)) {
            return JSON.stringify({ skillId: 'weekly-report', reason: '匹配周报撰写规范技能' });
          }
          if (/code review|代码审查|pr|重构/i.test(lastUser)) {
            return JSON.stringify({ skillId: 'ts-code-review', reason: '匹配 TypeScript 代码审查技能' });
          }
          return JSON.stringify({ skillId: 'none', reason: '无需加载专项技能' });
        }
        if (sys.includes('SQL 审查规范')) {
          return '【已加载技能：sql-review】\n1. 检查是否包含 SELECT *；\n2. 核对 WHERE 条件字段是否命中联合索引最左前缀；\n3. 避免在索引列上做函数运算。';
        }
        if (sys.includes('周报输出模板')) {
          return '【已加载技能：weekly-report】\n- 本周完成：按「成果 + 量化指标」列出 3 项\n- 风险阻塞：标明责任人与截止时间\n- 下周计划：聚焦最高优先级事项';
        }
        if (sys.includes('TS 代码审查清单')) {
          return '【已加载技能：ts-code-review】\n1. 禁止滥用 any，边界入参做运行时收窄；\n2. 优先用可辨识联合类型表达状态机；\n3. 异步链路必须有超时与错误处理。';
        }
        return `未命中专项技能，按默认通用能力回复：「${lastUser}」。你可以试试问「帮我审查这条 SQL」或「帮我写本周周报」。`;
      }

      case 'step10': {
        if (sys.includes('Planner')) {
          return JSON.stringify({
            goal: lastUser,
            steps: [
              '明确核心目标与边界条件',
              '拆解最小可落地实现方案',
              '给出验证清单与常见坑点',
            ],
          });
        }
        if (sys.includes('Executor')) {
          return `按规划产出方案初稿：\n1. 目标边界：围绕「${lastUser}」聚焦最小闭环；\n2. 核心方案：采用模块化 TypeScript 函数工厂 + 严格类型校验；\n3. 验证步骤：先跑静态类型检查，再做端到端样例回归。`;
        }
        if (sys.includes('Reviewer')) {
          return `【审核通过 · 精炼定稿】\n${lastUser.replace(/^请审核以下初稿：\n?/, '')}\n\n【审查补充】已补齐异常处理、超时控制与脱敏检查，可直接用于落地。`;
        }
        return '多智能体协作完成。';
      }

      case 'step11': {
        if (lastUser.includes('死循环') || allText.includes('死循环')) {
          return JSON.stringify({
            thought: '继续重复尝试同一个有问题的工具调用...',
            action: 'unstable_api',
            actionInput: 'retry-same-payload',
          });
        }
        if (obsCount === 0) {
          return JSON.stringify({
            thought: '在守卫保护下调用 health_check 工具。',
            action: 'health_check',
            actionInput: 'payment-service',
          });
        }
        const obs = lastUser.replace(/^Observation:\s*/, '');
        return JSON.stringify({
          thought: '健康检查结果已返回，正常收尾。',
          final: `守卫监控下执行正常：${obs}`,
        });
      }

      case 'step12': {
        if (sys.includes('需求分类器')) {
          const needApproval = /删除|生产|发布|转账|退款|清空/.test(lastUser);
          return JSON.stringify({
            category: needApproval ? 'high_risk' : 'normal',
            summary: needApproval ? '涉及高风险变更操作，需进入审批分支' : '常规只读/咨询任务，走快速通道',
          });
        }
        if (sys.includes('执行节点')) {
          return `工作流已执行完成：针对「${lastUser}」生成了标准处理结果与审计记录。`;
        }
        return `工作流节点处理完毕：「${lastUser}」`;
      }

      default:
        return `Mock 回复（${stepId}）：${lastUser}`;
    }
  };
}
