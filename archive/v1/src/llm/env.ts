import fs from 'node:fs';
import path from 'node:path';

export type LlmConfig = {
  readonly baseUrl: string;
  readonly apiKey: string;
  readonly model: string;
  readonly authHeader: string;
  readonly authPrefix: string;
};

function parseDotEnv(content: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let val = line.slice(eqIndex + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    result[key] = val;
  }
  return result;
}

export function loadEnvFile(cwd = process.cwd()): Record<string, string> {
  const envPath = path.join(cwd, '.env');
  if (!fs.existsSync(envPath)) return {};
  return parseDotEnv(fs.readFileSync(envPath, 'utf8'));
}

export function readLlmConfig(override?: Partial<LlmConfig>): LlmConfig {
  const fileEnv = loadEnvFile();
  const pick = (key: string, fallback = '') =>
    process.env[key]?.trim() || fileEnv[key]?.trim() || fallback;

  return {
    baseUrl: (override?.baseUrl ?? pick('LLM_BASE_URL', 'https://api.deepseek.com/v1')).replace(/\/+$/, ''),
    apiKey: override?.apiKey ?? pick('LLM_API_KEY', pick('OPENAI_API_KEY', '')),
    model: override?.model ?? pick('LLM_MODEL', 'deepseek-chat'),
    authHeader: override?.authHeader ?? pick('LLM_AUTH_HEADER', 'Authorization'),
    authPrefix:
      override?.authPrefix !== undefined
        ? override.authPrefix
        : process.env.LLM_AUTH_PREFIX ?? fileEnv.LLM_AUTH_PREFIX ?? 'Bearer ',
  };
}

export function isRealModelEnabled(cfg: LlmConfig): boolean {
  return cfg.apiKey.trim().length > 0;
}
