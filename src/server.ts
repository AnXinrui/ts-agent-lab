import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isRealModelEnabled, loadEnvFile, readLlmConfig, type LlmConfig } from './llm/env.js';
import { createMockModel } from './llm/mock-model.js';
import { createOpenAiModel } from './llm/openai-model.js';
import { findStep, STEPS } from './steps/index.js';
import type { Agent } from './core/types.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_HTML = path.join(ROOT_DIR, 'public', 'index.html');

let activeConfig: LlmConfig = readLlmConfig();
const agentInstances = new Map<string, Agent>();

function getOrCreateAgent(stepId: string): Agent | null {
  const cached = agentInstances.get(stepId);
  if (cached) return cached;
  const desc = findStep(stepId);
  if (!desc) return null;
  const model = isRealModelEnabled(activeConfig)
    ? createOpenAiModel(activeConfig)
    : createMockModel(stepId);
  const agent = desc.create(model);
  agentInstances.set(stepId, agent);
  return agent;
}

function getSafeModelStatus() {
  const real = isRealModelEnabled(activeConfig);
  return {
    mode: real ? 'real' : 'mock',
    model: real ? activeConfig.model : 'Mock 教学剧本',
    baseUrl: activeConfig.baseUrl,
    authHeader: activeConfig.authHeader,
    authPrefix: activeConfig.authPrefix,
    hasApiKey: real,
  };
}

function sendJson(res: http.ServerResponse, status: number, payload: unknown) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(payload));
}

function readJsonBody<T>(req: http.IncomingMessage): Promise<T> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8') || '{}';
        resolve(JSON.parse(text) as T);
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function readProjectFile(relPath: string): string {
  const full = path.join(ROOT_DIR, relPath);
  return fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : '';
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? '/', `http://${req.headers.host ?? '127.0.0.1'}`);
    const pathname = url.pathname;

    if (req.method === 'GET' && (pathname === '/' || pathname === '/index.html')) {
      const html = fs.readFileSync(PUBLIC_HTML, 'utf8');
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(html);
      return;
    }

    if (req.method === 'GET' && pathname === '/api/overview') {
      sendJson(res, 200, {
        model: getSafeModelStatus(),
        overviewDoc: readProjectFile('docs/00-overview.md'),
        steps: STEPS.map((s) => ({
          id: s.id,
          stepNumber: s.stepNumber,
          group: s.group,
          title: s.title,
          subtitle: s.subtitle,
          samples: s.samples,
          sourceFile: s.sourceFile,
          docFile: s.docFile,
        })),
      });
      return;
    }

    const stepMatch = pathname.match(/^\/api\/steps\/(step\d{2})$/);
    if (req.method === 'GET' && stepMatch && stepMatch[1]) {
      const desc = findStep(stepMatch[1]);
      if (!desc) {
        sendJson(res, 404, { error: '场景不存在' });
        return;
      }
      sendJson(res, 200, {
        id: desc.id,
        stepNumber: desc.stepNumber,
        group: desc.group,
        title: desc.title,
        subtitle: desc.subtitle,
        samples: desc.samples,
        docFile: desc.docFile,
        sourceFile: desc.sourceFile,
        doc: readProjectFile(desc.docFile),
        source: readProjectFile(desc.sourceFile),
      });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/chat') {
      const body = await readJsonBody<{ stepId?: string; input?: string }>(req);
      const stepId = String(body.stepId ?? '');
      const input = String(body.input ?? '').trim();
      if (!stepId || !input) {
        sendJson(res, 400, { error: '缺少 stepId 或 input' });
        return;
      }
      const agent = getOrCreateAgent(stepId);
      if (!agent) {
        sendJson(res, 404, { error: `未知场景: ${stepId}` });
        return;
      }
      const startedAt = Date.now();
      const result = await agent.chat(input);
      sendJson(res, 200, {
        reply: result.reply,
        trace: result.trace,
        durationMs: Date.now() - startedAt,
        model: getSafeModelStatus(),
      });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/reset') {
      const body = await readJsonBody<{ stepId?: string }>(req);
      const stepId = String(body.stepId ?? '');
      const agent = agentInstances.get(stepId);
      agent?.reset();
      sendJson(res, 200, { ok: true });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/config') {
      const body = await readJsonBody<Partial<LlmConfig> & { useMock?: boolean }>(req);
      if (body.useMock) {
        activeConfig = readLlmConfig({ apiKey: '' });
      } else {
        activeConfig = readLlmConfig({
          baseUrl: body.baseUrl?.trim() || activeConfig.baseUrl,
          apiKey: body.apiKey !== undefined ? body.apiKey.trim() : activeConfig.apiKey,
          model: body.model?.trim() || activeConfig.model,
          authHeader: body.authHeader?.trim() || activeConfig.authHeader,
          authPrefix: body.authPrefix !== undefined ? body.authPrefix : activeConfig.authPrefix,
        });
      }
      agentInstances.clear();
      sendJson(res, 200, { ok: true, model: getSafeModelStatus() });
      return;
    }

    sendJson(res, 404, { error: 'Not Found' });
  } catch (err) {
    sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) });
  }
});

const fileEnv = loadEnvFile(ROOT_DIR);
const port = Number(process.env.PORT || fileEnv.PORT || 3099);
const host = '127.0.0.1';

server.listen(port, host, () => {
  console.log(`TS Agent Lab 教学台已启动: http://${host}:${port}`);
  console.log(`当前模型模式: ${getSafeModelStatus().mode === 'real' ? activeConfig.model : 'Mock 教学剧本'}`);
});
