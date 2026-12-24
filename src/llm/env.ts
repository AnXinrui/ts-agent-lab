import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseEnv } from 'node:util';

export type LlmConfig = {
  baseUrl: string;
  apiKey: string;
  model: string;
  authHeader: string;
  authPrefix: string;
};

export function loadEnvFile(dir = process.cwd()) {
  const file = join(dir, '.env');
  return existsSync(file) ? parseEnv(readFileSync(file, 'utf8')) : {};
}

export function readLlmConfig(override: Partial<LlmConfig> = {}): LlmConfig {
  const env = { ...loadEnvFile(), ...process.env };
  return {
    baseUrl: override.baseUrl ?? (env.LLM_BASE_URL || 'https://api.deepseek.com/v1'),
    apiKey: override.apiKey ?? (env.LLM_API_KEY || env.OPENAI_API_KEY || '').trim(),
    model: override.model ?? (env.LLM_MODEL || 'deepseek-chat'),
    authHeader: override.authHeader ?? (env.LLM_AUTH_HEADER || 'Authorization'),
    authPrefix: override.authPrefix ?? env.LLM_AUTH_PREFIX ?? 'Bearer ',
  };
}

export function isRealModelEnabled(config: LlmConfig) {
  return Boolean(config.apiKey);
}
