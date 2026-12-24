import { cpSync } from 'node:fs';

// 单节运行时文件就在 dist 的上一级，合并编译后保持同样的相对路径。
cpSync('lessons/step09/skills', 'dist/lessons/step09/skills', {
  recursive: true,
  filter: (file) => !file.includes('/.'),
});
