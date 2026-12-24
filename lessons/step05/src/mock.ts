import type { Model } from './model.js';

function readFacts(text: string) {
  const latest = (pattern: RegExp) => [...text.matchAll(pattern)].at(-1)?.[1]?.trim();
  return {
    name: latest(/(?:姓名：|我叫|我的名字是)\s*(?!什么|啥|谁)([^\s，。；！？,;!?]+)/g),
    preference: latest(/(?:偏好：|喜欢|偏好是)(?!什么|啥|哪|的)([^，。；！？,;!?\n]+)/g),
    language: latest(/(?:常用语言：|主要写|主要用)\s*(?!什么|啥|哪)([\w+#.-]+)/g),
  };
}

export const mock: Model = async (messages) => {
  const system = messages[0]?.content ?? '';
  const input = messages.at(-1)?.content ?? '';
  const past = messages.slice(1, -1)
    .filter(message => message.role === 'user')
    .map(message => message.content);
  const summary = system.split('\n历史摘要：')[1] ?? '';
  const { name, preference, language } = readFacts([summary, ...past].join('\n'));
  const facts = [
    name && `姓名：${name}`,
    preference && `偏好：${preference}`,
    language && `常用语言：${language}`,
  ].filter(Boolean).join('；');

  if (system.startsWith('你是记忆压缩器')) {
    return facts || '暂无个人信息';
  }
  const answers: string[] = [];
  if (/我叫什么|我叫啥|我是谁|名字是什么|记得我的名字/.test(input)) {
    answers.push(name ? `你叫${name}。` : '我还不知道你的名字。');
  }
  if (/喜欢什么|喜欢啥|偏好是什么|我偏好什么|记得我的偏好|名字和偏好/.test(input)) {
    answers.push(preference ? `你喜欢${preference}。` : '你还没有告诉我你的偏好。');
  }
  if (/主要写什么|主要用什么|什么语言/.test(input)) {
    answers.push(language ? `你平时主要写 ${language}。` : '我还不知道你常用的语言。');
  }
  if (answers.length > 0) {
    return answers.join('');
  }
  if (/记得什么|记住了什么/.test(input)) {
    return facts || '暂时没有记住个人信息。';
  }
  return `好的，记下了：「${input}」。`;
};
