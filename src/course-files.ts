import fs from 'node:fs';
import path from 'node:path';
import type { Step } from './catalog.js';

export const root = path.resolve(import.meta.dirname, '../..');

export function readOverview() {
  return fs.readFileSync(path.join(root, 'docs/00-overview.md'), 'utf8');
}

export function describeStep({ id, stepNumber, group, title, subtitle, samples }: Step) {
  return {
    id, stepNumber, group, title, subtitle, samples,
    docFile: `lessons/${id}/README.md`,
    sourceFile: `lessons/${id}/src/agent.ts`,
  };
}

export function readProject(step: Step) {
  const dir = path.join(root, 'lessons', step.id);
  const read = (file: string) => fs.readFileSync(path.join(dir, file), 'utf8');
  // 只发布教学源文件和明确列出的配置，不递归打包工作目录或 .env。
  const files = ['src/main.ts', 'src/agent.ts'];
  for (const file of fs.readdirSync(path.join(dir, 'src'), { withFileTypes: true })) {
    if (file.isFile() && /^[\w-]+\.ts$/.test(file.name) && !files.includes(`src/${file.name}`)) {
      files.push(`src/${file.name}`);
    }
  }
  if (fs.existsSync(path.join(dir, 'skills'))) {
    for (const skill of fs.readdirSync(path.join(dir, 'skills'), { withFileTypes: true })) {
      if (skill.isDirectory()) files.push(`skills/${skill.name}/SKILL.md`);
    }
  }
  files.push('package.json', 'tsconfig.json', '.env.example', '.gitignore');
  const sources = files.map((file) => ({ file, content: read(file) }));
  return {
    ...describeStep(step),
    doc: read('README.md'),
    source: read('src/agent.ts'),
    sources,
  };
}
