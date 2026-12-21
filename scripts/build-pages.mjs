import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const siteDir = path.join(root, 'site');

function read(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

function parseSteps(source) {
  const steps = [];
  const re = /id: '([^']+)',\s*stepNumber: '([^']+)',\s*group: '([^']+)',\s*title: '([^']+)',\s*subtitle: '([^']+)',[\s\S]*?docFile: '([^']+)',\s*sourceFile: '([^']+)'/g;
  let match;
  while ((match = re.exec(source))) {
    steps.push({
      id: match[1],
      stepNumber: match[2],
      group: match[3],
      title: match[4],
      subtitle: match[5],
      docFile: match[6],
      sourceFile: match[7],
      doc: read(match[6]),
      source: read(match[7]),
    });
  }
  if (steps.length !== 12) {
    throw new Error(`解析步骤失败，期望 12 步，实际 ${steps.length} 步`);
  }
  return steps;
}

const payload = {
  overviewDoc: read('docs/00-overview.md'),
  steps: parseSteps(read('src/steps/index.ts')),
};

const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>TS Agent Lab · 教学文档</title>
  <style>
    :root {
      --bg-base: #f6f7f9;
      --bg-surface: #ffffff;
      --bg-subtle: #f8f9fb;
      --bg-hover: #f1f3f6;
      --bg-active: #eef4ff;
      --border: #e5e7eb;
      --text-primary: #111827;
      --text-secondary: #4b5563;
      --text-muted: #8b95a5;
      --accent: #2563eb;
      --accent-soft: #eff6ff;
      --mono: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Monaco, Consolas, monospace;
      --sans: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", "PingFang SC", "Hiragino Sans GB", sans-serif;
    }
    * { box-sizing: border-box; }
    html, body { margin: 0; height: 100%; background: var(--bg-base); color: var(--text-primary); font-family: var(--sans); font-size: 13.5px; }
    .layout { display: flex; height: 100vh; overflow: hidden; }
    .sidebar { width: 254px; flex-shrink: 0; background: var(--bg-surface); border-right: 1px solid var(--border); display: flex; flex-direction: column; }
    .brand { padding: 16px 16px 12px; border-bottom: 1px solid var(--border); cursor: pointer; }
    .brand-row { display: flex; align-items: center; gap: 10px; margin-bottom: 6px; }
    .brand-logo { width: 28px; height: 28px; border-radius: 8px; background: #111827; color: #fff; font-family: var(--mono); font-size: 12px; font-weight: 700; display: grid; place-items: center; }
    .brand h1 { margin: 0; font-size: 14.5px; font-weight: 600; }
    .brand p { margin: 0; font-size: 11.5px; color: var(--text-muted); }
    .note { margin: 10px 12px 4px; padding: 8px 10px; border: 1px solid var(--border); border-radius: 9px; background: var(--bg-subtle); color: var(--text-secondary); font-size: 12px; line-height: 1.5; }
    .nav { flex: 1; overflow-y: auto; padding: 6px 10px 18px; }
    .nav-group-title { padding: 12px 8px 5px; font-size: 11px; font-weight: 600; color: var(--text-muted); }
    .nav-item { display: flex; align-items: center; gap: 9px; width: 100%; text-align: left; padding: 8px 10px; margin-bottom: 2px; border-radius: 8px; border: 1px solid transparent; background: transparent; color: var(--text-secondary); cursor: pointer; }
    .nav-item:hover { background: var(--bg-hover); color: var(--text-primary); }
    .nav-item.active { background: var(--bg-active); border-color: #bfdbfe; color: var(--accent); font-weight: 600; }
    .nav-num { font-family: var(--mono); font-size: 11px; padding: 1px 5px; border-radius: 5px; background: #f1f3f6; color: var(--text-secondary); }
    .nav-item.active .nav-num { background: #dbeafe; color: var(--accent); }
    .nav-name { font-size: 12.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .main { flex: 1; min-width: 0; display: flex; flex-direction: column; background: var(--bg-surface); }
    .doc-tabs { height: 58px; padding: 0 16px; border-bottom: 1px solid var(--border); display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .seg { display: inline-flex; padding: 3px; border-radius: 9px; background: #f1f3f6; border: 1px solid var(--border); gap: 2px; }
    .seg-btn { padding: 5px 12px; border: none; border-radius: 6px; background: transparent; color: var(--text-secondary); font-size: 12px; font-weight: 500; cursor: pointer; }
    .seg-btn.active { background: #fff; color: var(--text-primary); box-shadow: 0 1px 2px rgba(15, 23, 42, 0.07); }
    .file-path { font-family: var(--mono); font-size: 11px; color: var(--text-muted); }
    .doc-body { flex: 1; overflow-y: auto; padding: 22px 28px 40px; max-width: 920px; }
    .md h1 { font-size: 22px; margin: 0 0 12px; line-height: 1.35; }
    .md h2 { font-size: 15px; margin: 22px 0 8px; padding-bottom: 6px; border-bottom: 1px solid var(--border); }
    .md p { margin: 8px 0; line-height: 1.75; color: #374151; }
    .md blockquote { margin: 10px 0; padding: 8px 12px; border-left: 3px solid var(--accent); background: var(--accent-soft); border-radius: 0 8px 8px 0; color: #1e3a8a; }
    .md ul, .md ol { margin: 8px 0; padding-left: 20px; color: #374151; line-height: 1.75; }
    .md li { margin: 4px 0; }
    .md code { font-family: var(--mono); font-size: 12px; padding: 1px 5px; border-radius: 5px; background: #f1f5f9; border: 1px solid #e2e8f0; color: #0f172a; }
    .md pre { margin: 10px 0; padding: 12px 14px; border-radius: 9px; background: #f8fafc; border: 1px solid var(--border); overflow-x: auto; font-family: var(--mono); font-size: 12px; line-height: 1.6; color: #1f2937; }
    .md pre code { background: none; border: none; padding: 0; }
    .md table { width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 12.5px; }
    .md th, .md td { padding: 7px 9px; border: 1px solid var(--border); text-align: left; }
    .md th { background: var(--bg-subtle); color: var(--text-secondary); font-weight: 600; }
    .source-wrap { border: 1px solid var(--border); border-radius: 10px; overflow: hidden; background: #f8fafc; }
    .source-bar { display: flex; justify-content: space-between; align-items: center; padding: 7px 12px; background: #f1f5f9; border-bottom: 1px solid var(--border); font-family: var(--mono); font-size: 11px; color: var(--text-secondary); }
    pre.ts-code { margin: 0; padding: 14px; overflow-x: auto; font-family: var(--mono); font-size: 12px; line-height: 1.65; color: #1f2937; white-space: pre; }
    .ts-kw { color: #cf222e; font-weight: 500; }
    .ts-ty { color: #0550ae; }
    .ts-st { color: #116329; }
    .ts-cm { color: #6e7781; font-style: italic; }
    .btn { border: 1px solid var(--border); background: #fff; border-radius: 7px; padding: 4px 8px; font-size: 12px; cursor: pointer; }
    @media (max-width: 800px) {
      .layout { flex-direction: column; }
      .sidebar { width: 100%; height: 42vh; border-right: none; border-bottom: 1px solid var(--border); }
      .doc-body { padding: 16px; }
    }
  </style>
</head>
<body>
  <div class="layout">
    <aside class="sidebar">
      <div class="brand" id="brandHome">
        <div class="brand-row">
          <div class="brand-logo">TS</div>
          <h1>TS Agent Lab</h1>
        </div>
        <p>12 步现代 TypeScript 智能体教学文档</p>
      </div>
      <div class="note">这是静态教学文档站。对话实验台需要在本地运行 <code>npm start</code>。</div>
      <nav class="nav" id="nav"></nav>
    </aside>
    <main class="main">
      <div class="doc-tabs">
        <div class="seg">
          <button class="seg-btn active" data-rtab="doc">教学文档</button>
          <button class="seg-btn" data-rtab="source" id="sourceTab">TS 源码</button>
        </div>
        <span id="filePathText" class="file-path">docs/00-overview.md</span>
      </div>
      <div id="docBody" class="doc-body"></div>
    </main>
  </div>
  <script>
    const DATA = ${JSON.stringify(payload)};
    const state = { currentId: 'overview', rightTab: 'doc' };
    const navEl = document.getElementById('nav');
    const docBody = document.getElementById('docBody');
    const filePathText = document.getElementById('filePathText');
    const sourceTab = document.getElementById('sourceTab');

    function esc(s) {
      return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
    function inlineMd(text) {
      return esc(text).replace(/\`([^\`]+)\`/g, '<code>$1</code>').replace(/\\*\\*([^*]+)\\*\\*/g, '<strong>$1</strong>');
    }
    function renderMarkdown(md) {
      const lines = String(md || '').split(/\\r?\\n/);
      const out = [];
      let inCode = false, codeBuf = [], inList = null, inTable = false, tableRows = [];
      const flushList = () => { if (inList) { out.push('</' + inList + '>'); inList = null; } };
      const flushTable = () => {
        if (!inTable) return;
        const rows = tableRows.filter((r) => !/^\\|[\\s\\-:|]+\\|$/.test(r.trim()));
        if (rows.length) {
          const cells = (row) => row.trim().replace(/^\\|/, '').replace(/\\|$/, '').split('|').map((c) => c.trim());
          const head = cells(rows[0]).map((c) => '<th>' + inlineMd(c) + '</th>').join('');
          const body = rows.slice(1).map((r) => '<tr>' + cells(r).map((c) => '<td>' + inlineMd(c) + '</td>').join('') + '</tr>').join('');
          out.push('<table><thead><tr>' + head + '</tr></thead><tbody>' + body + '</tbody></table>');
        }
        inTable = false; tableRows = [];
      };
      for (const line of lines) {
        if (line.trim().startsWith('\`\`\`')) {
          flushList(); flushTable();
          if (inCode) { out.push('<pre><code>' + esc(codeBuf.join('\\n')) + '</code></pre>'); codeBuf = []; inCode = false; }
          else inCode = true;
          continue;
        }
        if (inCode) { codeBuf.push(line); continue; }
        if (line.trim().startsWith('|') && line.trim().endsWith('|')) { flushList(); inTable = true; tableRows.push(line); continue; }
        flushTable();
        if (!line.trim()) { flushList(); continue; }
        if (line.startsWith('# ')) { flushList(); out.push('<h1>' + inlineMd(line.slice(2)) + '</h1>'); }
        else if (line.startsWith('## ')) { flushList(); out.push('<h2>' + inlineMd(line.slice(3)) + '</h2>'); }
        else if (line.startsWith('> ')) { flushList(); out.push('<blockquote>' + inlineMd(line.slice(2)) + '</blockquote>'); }
        else if (/^[-*]\\s+/.test(line)) {
          if (inList !== 'ul') { flushList(); inList = 'ul'; out.push('<ul>'); }
          out.push('<li>' + inlineMd(line.replace(/^[-*]\\s+/, '')) + '</li>');
        } else if (/^(\\d+)\\.\\s+/.test(line)) {
          const m = line.match(/^(\\d+)\\.\\s+(.*)$/);
          if (inList !== 'ol') { flushList(); inList = 'ol'; out.push('<ol start="' + m[1] + '">'); }
          out.push('<li>' + inlineMd(m[2]) + '</li>');
        } else { flushList(); out.push('<p>' + inlineMd(line) + '</p>'); }
      }
      flushList(); flushTable();
      return '<div class="md">' + out.join('') + '</div>';
    }
    function highlightTs(code) {
      const escaped = esc(code);
      const tokenRe = /(\\/\\*[\\s\\S]*?\\*\\/|\\/\\/[^\\n]*)|('(?:\\\\.|[^'\\\\])*'|"(?:\\\\.|[^"\\\\])*"|\\\`(?:\\\\.|[^\\\`\\\\])*\\\`)|\\b(import|export|from|type|const|let|async|await|function|return|if|else|for|while|switch|case|default|try|catch|throw|new|readonly|in|of|continue|break)\\b|\\b(Promise|string|number|boolean|unknown|void|Record|Map|Agent|ChatModel|Message|TraceEntry)\\b/g;
      return escaped.replace(tokenRe, (m, cm, st, kw, ty) => {
        if (cm) return '<span class="ts-cm">' + cm + '</span>';
        if (st) return '<span class="ts-st">' + st + '</span>';
        if (kw) return '<span class="ts-kw">' + kw + '</span>';
        if (ty) return '<span class="ts-ty">' + ty + '</span>';
        return m;
      });
    }
    function currentStep() {
      return DATA.steps.find((s) => s.id === state.currentId);
    }
    function renderNav() {
      const items = ['<button class="nav-item ' + (state.currentId === 'overview' ? 'active' : '') + '" data-id="overview"><span class="nav-num">00</span><span class="nav-name">总览与学习地图</span></button>'];
      let lastGroup = '';
      for (const s of DATA.steps) {
        if (s.group !== lastGroup) { lastGroup = s.group; items.push('<div class="nav-group-title">' + esc(s.group) + '</div>'); }
        items.push('<button class="nav-item ' + (state.currentId === s.id ? 'active' : '') + '" data-id="' + s.id + '"><span class="nav-num">' + esc(s.stepNumber) + '</span><span class="nav-name">' + esc(s.title) + '</span></button>');
      }
      navEl.innerHTML = items.join('');
      navEl.querySelectorAll('.nav-item').forEach((btn) => btn.addEventListener('click', () => select(btn.dataset.id)));
    }
    function renderDoc() {
      const step = currentStep();
      sourceTab.style.display = step ? '' : 'none';
      if (!step) {
        state.rightTab = 'doc';
        filePathText.textContent = 'docs/00-overview.md';
        docBody.innerHTML = renderMarkdown(DATA.overviewDoc);
        document.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b.dataset.rtab === 'doc'));
        return;
      }
      document.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b.dataset.rtab === state.rightTab));
      if (state.rightTab === 'doc') {
        filePathText.textContent = step.docFile;
        docBody.innerHTML = renderMarkdown(step.doc);
      } else {
        filePathText.textContent = step.sourceFile;
        docBody.innerHTML = '<div class="source-wrap"><div class="source-bar"><span>' + esc(step.sourceFile) + '</span><button class="btn" id="copySrcBtn">复制源码</button></div><pre class="ts-code">' + highlightTs(step.source) + '</pre></div>';
        document.getElementById('copySrcBtn')?.addEventListener('click', async (e) => {
          await navigator.clipboard.writeText(step.source);
          e.target.textContent = '已复制';
          setTimeout(() => { e.target.textContent = '复制源码'; }, 1200);
        });
      }
    }
    function select(id) {
      state.currentId = id;
      if (id === 'overview') state.rightTab = 'doc';
      location.hash = id === 'overview' ? '' : id;
      renderNav();
      renderDoc();
    }
    document.getElementById('brandHome').addEventListener('click', () => select('overview'));
    document.querySelectorAll('.seg-btn').forEach((btn) => btn.addEventListener('click', () => {
      state.rightTab = btn.dataset.rtab;
      renderDoc();
    }));
    const hash = location.hash.replace('#', '');
    if (DATA.steps.some((s) => s.id === hash)) state.currentId = hash;
    renderNav();
    renderDoc();
  </script>
</body>
</html>
`;

fs.rmSync(siteDir, { recursive: true, force: true });
fs.mkdirSync(siteDir, { recursive: true });
fs.writeFileSync(path.join(siteDir, 'index.html'), html);
fs.writeFileSync(path.join(siteDir, '.nojekyll'), '');
console.log(`已生成静态教学文档：${path.join(siteDir, 'index.html')}`);
