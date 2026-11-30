import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as yaml from 'js-yaml';
import katex from 'katex';
import {
  DEFAULT_KATEX_MACROS,
  inspectScriptLine,
  loadMergedDictionary,
  parseInlineMath,
} from './lib/text-reading.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const PRESET_TAGS = [
  'メタ発言',
  '根拠不足',
  '比喩過多',
  '前提ズレ',
  '唐突/Why不足',
  '表現不自然',
  '数式/正確性',
];

function parseArgs(argv) {
  let episodeArg = null;
  let outArg = null;

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out' && argv[i + 1]) {
      outArg = argv[++i];
    } else if (a.startsWith('--out=')) {
      outArg = a.slice('--out='.length);
    } else if (!a.startsWith('-') && !episodeArg) {
      episodeArg = a;
    }
  }

  if (!episodeArg) {
    console.error('Usage: node tools/generate-review-html.mjs <episodeDir> [--out <htmlPath>]');
    process.exit(1);
  }

  const episodeDir = path.isAbsolute(episodeArg) ? episodeArg : path.resolve(rootDir, episodeArg);
  const outPath = outArg
    ? (path.isAbsolute(outArg) ? outArg : path.resolve(rootDir, outArg))
    : path.join(episodeDir, 'output', 'script-review.html');

  return { episodeDir, outPath };
}

async function fileExists(targetPath) {
  try {
    await fs.access(targetPath);
    return true;
  } catch {
    return false;
  }
}

async function readTextIfExists(targetPath) {
  try {
    return await fs.readFile(targetPath, 'utf8');
  } catch {
    return null;
  }
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderInlineMarkdown(text) {
  let out = escapeHtml(text);
  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => `<span class="md-link">${label} <small>(${url})</small></span>`);
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  return out;
}

/**
 * Contract や outline.md を見やすく表示するための軽量 Markdown → HTML 変換。
 */
function markdownToHtml(md) {
  if (!md) return '';
  const lines = String(md).split(/\r?\n/);
  const out = [];
  let inList = false;
  let inTable = false;
  let inCode = false;

  const closeList = () => {
    if (inList) {
      out.push('</ul>');
      inList = false;
    }
  };
  const closeTable = () => {
    if (inTable) {
      out.push('</tbody></table></div>');
      inTable = false;
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const trimmed = raw.trim();

    if (trimmed.startsWith('```')) {
      closeList();
      closeTable();
      if (!inCode) {
        inCode = true;
        out.push('<pre class="md-pre"><code>');
      } else {
        inCode = false;
        out.push('</code></pre>');
      }
      continue;
    }
    if (inCode) {
      out.push(`${escapeHtml(raw)}\n`);
      continue;
    }

    if (!trimmed) {
      closeList();
      closeTable();
      continue;
    }

    if (/^---+$/.test(trimmed)) {
      closeList();
      closeTable();
      out.push('<hr class="md-hr" />');
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      closeList();
      closeTable();
      const level = headingMatch[1].length;
      out.push(`<h${level} class="md-h${level}">${renderInlineMarkdown(headingMatch[2])}</h${level}>`);
      continue;
    }

    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      closeList();
      const cells = trimmed.slice(1, -1).split('|').map((c) => c.trim());
      if (!inTable) {
        const nextTrim = (lines[i + 1] || '').trim();
        const isSep = /^\|[\s:|-]+\|$/.test(nextTrim);
        out.push('<div class="md-table-wrap"><table class="md-table">');
        if (isSep) {
          out.push(`<thead><tr>${cells.map((c) => `<th>${renderInlineMarkdown(c.replace(/<br\s*\/?>/gi, ' / '))}</th>`).join('')}</tr></thead><tbody>`);
          i++;
        } else {
          out.push(`<tbody><tr>${cells.map((c) => `<td>${renderInlineMarkdown(c.replace(/<br\s*\/?>/gi, ' / '))}</td>`).join('')}</tr>`);
        }
        inTable = true;
      } else {
        out.push(`<tr>${cells.map((c) => `<td>${renderInlineMarkdown(c.replace(/<br\s*\/?>/gi, '<br>'))}</td>`).join('')}</tr>`);
      }
      continue;
    }
    closeTable();

    const quoteMatch = trimmed.match(/^>\s?(.*)$/);
    if (quoteMatch) {
      closeList();
      out.push(`<blockquote class="md-quote">${renderInlineMarkdown(quoteMatch[1])}</blockquote>`);
      continue;
    }

    const listMatch = raw.match(/^\s*(?:[-*]|\d+\.)\s+(.+)$/);
    if (listMatch) {
      if (!inList) {
        out.push('<ul class="md-list">');
        inList = true;
      }
      out.push(`<li>${renderInlineMarkdown(listMatch[1])}</li>`);
      continue;
    }

    closeList();
    out.push(`<p class="md-p">${renderInlineMarkdown(trimmed)}</p>`);
  }

  closeList();
  closeTable();
  if (inCode) out.push('</code></pre>');
  return out.join('\n');
}

/**
 * 生 script.yaml テキストを走査し、各チャプター・各セリフの 1-based YAML 行番号を対応付ける。
 */
function extractYamlLineNumbers(rawYaml) {
  const lines = String(rawYaml || '').split(/\r?\n/);
  const result = new Map();
  let inChapters = false;
  let currentChapterId = null;
  let inLines = false;
  let itemDashIndent = -1;

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const lineNum = i + 1;
    if (!raw.trim() || raw.trim().startsWith('#')) continue;

    if (!inChapters) {
      if (/^chapters:\s*(#.*)?$/.test(raw)) {
        inChapters = true;
      }
      continue;
    }

    if (/^[A-Za-z0-9_]+:\s*/.test(raw)) {
      break;
    }

    const chIdMatch = raw.match(/^(\s*)-\s*id:\s*["']?([^"'\s#]+)["']?/);
    if (chIdMatch && chIdMatch[1].length <= 4) {
      currentChapterId = chIdMatch[2];
      result.set(currentChapterId, []);
      inLines = false;
      itemDashIndent = -1;
      continue;
    }

    if (!currentChapterId) continue;

    if (/^\s*lines:\s*(#.*)?$/.test(raw)) {
      inLines = true;
      itemDashIndent = -1;
      continue;
    }

    if (inLines) {
      const dashMatch = raw.match(/^(\s*)-\s+(.*)$/);
      if (dashMatch) {
        const indent = dashMatch[1].length;
        if (itemDashIndent === -1) {
          itemDashIndent = indent;
        }
        if (indent === itemDashIndent) {
          result.get(currentChapterId).push(lineNum);
        }
      }
    }
  }

  return result;
}

function renderCaptionWithKatex(captionText) {
  const segs = parseInlineMath(captionText);
  return segs
    .map((seg) => {
      if (seg.type === 'text') {
        return escapeHtml(seg.value);
      }
      try {
        const rendered = katex.renderToString(seg.value, {
          displayMode: false,
          throwOnError: false,
          strict: false,
          output: 'html',
          macros: DEFAULT_KATEX_MACROS,
        });
        return `<span class="math-inline" title="${escapeHtml(seg.value)}">${rendered}</span>`;
      } catch {
        return `<code class="math-fallback">$${escapeHtml(seg.value)}$</code>`;
      }
    })
    .join('');
}

function formatTime(sec) {
  const s = Math.max(0, Number(sec) || 0);
  const mins = Math.floor(s / 60);
  const rem = s - mins * 60;
  return `${mins}:${rem.toFixed(1).padStart(4, '0')}`;
}

function resolveEstimatedTimings(chapters) {
  let globalCursor = 0;
  const chTimings = [];

  for (const ch of chapters) {
    const chStart = globalCursor;
    let localCursor = 0.45;
    const rawLines = Array.isArray(ch.lines) ? ch.lines : [];
    const lineTimings = [];

    for (let i = 0; i < rawLines.length; i++) {
      const l = rawLines[i];
      const estDuration = Math.max(2.0, String(l.caption || '').length / 6.2);
      const start = localCursor;
      const end = start + estDuration;
      const nextLine = rawLines[i + 1];
      let pauseAfter = 0;
      if (nextLine) {
        if (typeof l.pause_after === 'number') pauseAfter = l.pause_after;
        else if (nextLine.mode === 'cutin' || nextLine.speaker === 'tsumugi') pauseAfter = 0.45;
        else if (nextLine.speaker !== l.speaker) pauseAfter = 0.35;
        else pauseAfter = 0.22;
      }

      lineTimings.push({
        start,
        end,
        globalStart: chStart + start,
        globalEnd: chStart + end,
        duration: estDuration,
        pauseAfter,
      });
      localCursor = end + pauseAfter;
    }

    const chDur = localCursor + 0.75;
    chTimings.push({
      start: chStart,
      duration: chDur,
      lines: lineTimings,
    });
    globalCursor += chDur;
  }

  return { mode: 'estimated', totalDuration: globalCursor, chapters: chTimings };
}

async function resolvePortraitMap(characters, chapters, outDir) {
  const portraitCache = new Map();
  const relMap = {};

  for (const ch of chapters) {
    for (const l of ch.lines || []) {
      const sp = l.speaker;
      const charDef = characters?.[sp];
      if (!charDef) continue;
      const emo = l.emotion || charDef.default_emotion || 'normal';
      const key = `${sp}:${emo}`;
      if (portraitCache.has(key)) continue;

      const baseDir = charDef.portraits_dir
        ? path.resolve(rootDir, charDef.portraits_dir)
        : path.join(rootDir, 'assets', 'characters', 'exported', sp);
      const primary = path.join(baseDir, `${emo}_closed.png`);
      const fallback = path.join(baseDir, `${charDef.default_emotion || 'normal'}_closed.png`);
      let chosen = null;
      if (await fileExists(primary)) chosen = primary;
      else if (await fileExists(fallback)) chosen = fallback;

      const rel = chosen ? path.relative(outDir, chosen).replace(/\\/g, '/') : '';
      portraitCache.set(key, rel);
      relMap[key] = rel;
    }
  }
  return relMap;
}

const CLIENT_SCRIPT = String.raw`
    (function () {
      const data = JSON.parse(document.getElementById('review-data').textContent || '{}');
      const STORAGE_KEY = 'learnvideo-review:' + (data.episodeDir || 'default');
      const THEME_KEY = 'learnvideo-review-theme';
      const BT = String.fromCharCode(96);

      function loadState() {
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            return {
              overallComment: parsed.overallComment || '',
              chapters: parsed.chapters || {},
              lines: parsed.lines || {},
            };
          }
        } catch (e) {}
        return { overallComment: '', chapters: {}, lines: {} };
      }

      function saveState() {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (e) {}
      }

      let state = loadState();
      const bodyEl = document.body;
      const overallEl = document.getElementById('overall-comment');
      const summaryEl = document.getElementById('review-summary');
      const toastEl = document.getElementById('toast');
      let activeSpeaker = 'all';
      let flaggedOnly = false;

      function showToast(msg) {
        toastEl.textContent = msg;
        toastEl.classList.add('show');
        clearTimeout(showToast._timer);
        showToast._timer = setTimeout(function () {
          toastEl.classList.remove('show');
        }, 2200);
      }

      try {
        if (localStorage.getItem(THEME_KEY) === 'dark') {
          document.documentElement.setAttribute('data-theme', 'dark');
          document.getElementById('toggle-theme').classList.add('active');
        }
      } catch (e) {}

      const tplHtml = document.getElementById('preset-tags-tpl').innerHTML;
      const lineCards = Array.from(document.querySelectorAll('.line-card'));
      for (const card of lineCards) {
        const key = card.getAttribute('data-key');
        const actions = card.querySelector('.line-actions');
        const toggleBtn = actions.querySelector('.note-toggle-btn');
        const holder = document.createElement('span');
        holder.innerHTML = tplHtml;
        while (holder.firstChild) {
          actions.insertBefore(holder.firstChild, toggleBtn);
        }

        const noteWrap = card.querySelector('.line-note-wrap');
        const noteInput = noteWrap.querySelector('textarea');
        const entry = state.lines[key] || { tags: [], comment: '' };
        noteInput.value = entry.comment || '';
        for (const btn of actions.querySelectorAll('.tag-btn')) {
          if ((entry.tags || []).includes(btn.getAttribute('data-tag'))) {
            btn.classList.add('selected');
          }
        }
        if ((entry.tags && entry.tags.length) || entry.comment) {
          card.classList.add('has-flag');
          noteWrap.classList.add('open');
        }

        actions.addEventListener('click', function (ev) {
          const tagBtn = ev.target.closest('.tag-btn');
          if (tagBtn) {
            const tag = tagBtn.getAttribute('data-tag');
            const cur = state.lines[key] || { tags: [], comment: '' };
            const idx = cur.tags.indexOf(tag);
            if (idx >= 0) {
              cur.tags.splice(idx, 1);
              tagBtn.classList.remove('selected');
            } else {
              cur.tags.push(tag);
              tagBtn.classList.add('selected');
              noteWrap.classList.add('open');
            }
            if (cur.tags.length === 0 && !cur.comment.trim()) {
              delete state.lines[key];
            } else {
              state.lines[key] = cur;
            }
            syncCardAndSummary(card, key);
            return;
          }
          if (ev.target.closest('.note-toggle-btn')) {
            noteWrap.classList.toggle('open');
            if (noteWrap.classList.contains('open')) noteInput.focus();
          }
        });

        noteInput.addEventListener('input', function () {
          const cur = state.lines[key] || { tags: [], comment: '' };
          cur.comment = noteInput.value;
          if (cur.tags.length === 0 && !cur.comment.trim()) {
            delete state.lines[key];
          } else {
            state.lines[key] = cur;
          }
          syncCardAndSummary(card, key);
        });

        card.querySelector('.clear-line-btn').addEventListener('click', function () {
          delete state.lines[key];
          noteInput.value = '';
          for (const btn of actions.querySelectorAll('.tag-btn')) btn.classList.remove('selected');
          noteWrap.classList.remove('open');
          syncCardAndSummary(card, key);
        });
      }

      overallEl.value = state.overallComment || '';
      overallEl.addEventListener('input', function () {
        state.overallComment = overallEl.value;
        saveState();
        updateSummary();
      });

      const chapterSections = Array.from(document.querySelectorAll('.chapter-section'));
      for (const sec of chapterSections) {
        const chId = sec.getAttribute('data-chapter');
        const noteBox = sec.querySelector('.chapter-note-box');
        const textarea = noteBox.querySelector('textarea');
        const btn = sec.querySelector('.ch-note-btn');
        textarea.value = state.chapters[chId] || '';
        if (textarea.value.trim()) noteBox.classList.add('open');
        btn.addEventListener('click', function () {
          noteBox.classList.toggle('open');
          if (noteBox.classList.contains('open')) textarea.focus();
        });
        textarea.addEventListener('input', function () {
          if (textarea.value.trim()) state.chapters[chId] = textarea.value;
          else delete state.chapters[chId];
          saveState();
          updateSummary();
        });
      }

      function syncCardAndSummary(card, key) {
        const entry = state.lines[key];
        const hasFlag = Boolean(entry && ((entry.tags && entry.tags.length > 0) || (entry.comment || '').trim()));
        card.classList.toggle('has-flag', hasFlag);
        saveState();
        applyFilters();
        updateSummary();
      }

      function updateSummary() {
        const lineCount = Object.keys(state.lines).length;
        const chCount = Object.keys(state.chapters).filter(function (k) { return (state.chapters[k] || '').trim(); }).length;
        const ovCount = (state.overallComment || '').trim() ? 1 : 0;
        const total = lineCount + chCount + ovCount;
        summaryEl.textContent = '指摘: ' + total + ' 件（行: ' + lineCount + ' / 章: ' + chCount + ' / 全体: ' + ovCount + '）';
      }

      function applyFilters() {
        for (const card of lineCards) {
          const spOk = activeSpeaker === 'all' || card.getAttribute('data-speaker') === activeSpeaker;
          const flagOk = !flaggedOnly || card.classList.contains('has-flag');
          card.classList.toggle('hidden-line', !(spOk && flagOk));
        }
      }

      document.getElementById('toggle-voice').addEventListener('click', function () {
        this.classList.toggle('active');
        bodyEl.classList.toggle('show-voice', this.classList.contains('active'));
      });
      document.getElementById('toggle-specs').addEventListener('click', function () {
        this.classList.toggle('active');
        bodyEl.classList.toggle('hide-specs', !this.classList.contains('active'));
      });
      document.getElementById('toggle-flagged').addEventListener('click', function () {
        flaggedOnly = !flaggedOnly;
        this.classList.toggle('active', flaggedOnly);
        applyFilters();
      });
      document.getElementById('toggle-theme').addEventListener('click', function () {
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        if (isDark) {
          document.documentElement.removeAttribute('data-theme');
          this.classList.remove('active');
        } else {
          document.documentElement.setAttribute('data-theme', 'dark');
          this.classList.add('active');
        }
        try { localStorage.setItem(THEME_KEY, isDark ? 'light' : 'dark'); } catch (e) {}
      });
      for (const btn of document.querySelectorAll('.sp-filter')) {
        btn.addEventListener('click', function () {
          for (const b of document.querySelectorAll('.sp-filter')) b.classList.remove('active');
          this.classList.add('active');
          activeSpeaker = this.getAttribute('data-sp');
          applyFilters();
        });
      }

      function buildMarkdownReport() {
        const out = [];
        out.push('## 台本レビュー指摘: ' + (data.episodeDir || ''));
        out.push('');
        const ov = (state.overallComment || '').trim();
        if (ov) {
          out.push('### 全体コメント');
          out.push('- ' + ov.replace(/\r?\n/g, '\n  '));
          out.push('');
        }
        const chKeys = (data.chapterOrder || []).filter(function (id) { return (state.chapters[id] || '').trim(); });
        if (chKeys.length > 0) {
          out.push('### 章コメント');
          for (const id of chKeys) {
            out.push('- ' + BT + '[' + id + ']' + BT + ' ' + state.chapters[id].trim().replace(/\r?\n/g, '\n  '));
          }
          out.push('');
        }
        const lineMeta = data.lineMap || {};
        const orderedKeys = (data.lineOrder || []).filter(function (k) { return Boolean(state.lines[k]); });
        if (orderedKeys.length > 0) {
          out.push('### 各行への指摘');
          for (const key of orderedKeys) {
            const item = state.lines[key];
            const info = lineMeta[key] || {};
            const locParts = [info.chapterId || '', info.cue || ('line' + (info.index || '?'))].filter(Boolean).join(' / ');
            const lineTag = info.yamlLine ? ' (L' + info.yamlLine + ')' : '';
            const tagsStr = (item.tags && item.tags.length) ? ' ' + item.tags.map(function (t) { return '[' + t + ']'; }).join('') : '';
            out.push('- ' + BT + '[' + locParts + lineTag + ']' + BT + tagsStr);
            if (info.caption) out.push('  - 該当字幕: 「' + info.caption + '」');
            if ((item.comment || '').trim()) out.push('  - コメント: ' + item.comment.trim().replace(/\r?\n/g, '\n    '));
          }
          out.push('');
        }
        if (out.length <= 2) {
          out.push('指摘事項はありません（確認OK）。');
        }
        return out.join('\n');
      }

      document.getElementById('btn-copy-md').addEventListener('click', async function () {
        const md = buildMarkdownReport();
        let ok = false;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          try {
            await navigator.clipboard.writeText(md);
            ok = true;
          } catch (e) {}
        }
        if (!ok) {
          const ta = document.createElement('textarea');
          ta.value = md;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          try { ok = document.execCommand('copy'); } catch (e) {}
          document.body.removeChild(ta);
        }
        showToast(ok ? 'Markdown をクリップボードにコピーしました' : 'コピーに失敗しました（.md 保存をお試しください）');
      });

      document.getElementById('btn-download-md').addEventListener('click', function () {
        const md = buildMarkdownReport();
        const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'script-review-comments.md';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast('script-review-comments.md を保存しました');
      });

      document.getElementById('btn-clear-all').addEventListener('click', function () {
        if (!confirm('入力した指摘とコメントをすべてクリアしますか？')) return;
        state = { overallComment: '', chapters: {}, lines: {} };
        overallEl.value = '';
        for (const sec of chapterSections) {
          sec.querySelector('.chapter-note-box').classList.remove('open');
          sec.querySelector('.chapter-note-box textarea').value = '';
        }
        for (const card of lineCards) {
          card.classList.remove('has-flag');
          card.querySelector('.line-note-wrap').classList.remove('open');
          card.querySelector('.line-note-wrap textarea').value = '';
          for (const btn of card.querySelectorAll('.tag-btn')) btn.classList.remove('selected');
        }
        saveState();
        applyFilters();
        updateSummary();
        showToast('すべてクリアしました');
      });

      updateSummary();
    })();
`;

function buildHtmlDocument({
  relEpisodeDir,
  katexCssHref,
  meta,
  contractHtml,
  outlineHtml,
  stats,
  chaptersHtml,
  chapterNavHtml,
  clientData,
}) {
  const safeJson = JSON.stringify(clientData).replace(/</g, '\\u003c');
  const titleText = escapeHtml(meta.title || relEpisodeDir);
  const seriesText = meta.series ? escapeHtml(meta.series) : '';
  const badgeText = meta.badge ? escapeHtml(meta.badge) : '';
  const themeText = escapeHtml(meta.theme || 'clean-light');
  const timingLabel = stats.timingMode === 'actual' ? '音声実測' : '文字数推定';

  const presetButtonsHtml = PRESET_TAGS
    .map((tag) => `<button type="button" class="tag-btn" data-tag="${escapeHtml(tag)}">${escapeHtml(tag)}</button>`)
    .join('');

  return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>台本レビュー | ${titleText}</title>
  <link rel="stylesheet" href="${escapeHtml(katexCssHref)}" />
  <style>
    :root {
      --bg: #f4f6fb;
      --surface: #ffffff;
      --surface-alt: #f8fafc;
      --surface-toolbar: rgba(255, 255, 255, 0.92);
      --border: #dce3ef;
      --text: #0f172a;
      --text-sub: #475569;
      --text-muted: #64748b;
      --accent: #0f766e;
      --accent-soft: #ccfbf1;
      --warn-bg: #fef3c7;
      --warn-text: #92400e;
      --warn-border: #f59e0b;
      --err-bg: #fee2e2;
      --err-text: #991b1b;
      --err-border: #ef4444;
      --metan: #db2777;
      --metan-bg: #fdf2f8;
      --zunda: #16a34a;
      --zunda-bg: #f0fdf4;
      --tsumugi: #d97706;
      --tsumugi-bg: #fffbeb;
      --shadow: 0 2px 10px rgba(15, 23, 42, 0.06);
    }
    [data-theme="dark"] {
      --bg: #0b1120;
      --surface: #11192c;
      --surface-alt: #18233c;
      --surface-toolbar: rgba(11, 17, 32, 0.92);
      --border: #283552;
      --text: #e2e8f0;
      --text-sub: #cbd5e1;
      --text-muted: #94a3b8;
      --accent: #2dd4bf;
      --accent-soft: rgba(20, 184, 166, 0.16);
      --warn-bg: rgba(245, 158, 11, 0.16);
      --warn-text: #fcd34d;
      --warn-border: #d97706;
      --err-bg: rgba(239, 68, 68, 0.16);
      --err-text: #fca5a5;
      --err-border: #ef4444;
      --metan: #f472b6;
      --metan-bg: rgba(219, 39, 119, 0.12);
      --zunda: #4ade80;
      --zunda-bg: rgba(22, 163, 74, 0.12);
      --tsumugi: #fbbf24;
      --tsumugi-bg: rgba(217, 119, 6, 0.14);
      --shadow: 0 4px 18px rgba(0, 0, 0, 0.35);
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: "Noto Sans JP", "Yu Gothic UI", "Meiryo", sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.65;
      padding-bottom: 112px;
    }
    .katex { font-size: 1.04em; }
    .math-inline {
      display: inline-block;
      margin: 0 0.14em;
      vertical-align: baseline;
    }
    .sticky-header {
      position: sticky;
      top: 0;
      z-index: 40;
      background: var(--surface-toolbar);
      backdrop-filter: blur(10px);
      border-bottom: 1px solid var(--border);
      padding: 12px 20px 10px;
      box-shadow: var(--shadow);
    }
    .header-inner {
      max-width: 1120px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .title-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      justify-content: space-between;
    }
    .ep-title {
      font-size: 18px;
      font-weight: 800;
      margin: 0;
    }
    .meta-pills, .stats-row, .controls-row, .chapter-nav {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
    }
    .pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 9px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
      background: var(--surface-alt);
      border: 1px solid var(--border);
      color: var(--text-sub);
    }
    .pill-accent {
      background: var(--accent-soft);
      border-color: var(--accent);
      color: var(--accent);
    }
    .pill-warn {
      background: var(--warn-bg);
      border-color: var(--warn-border);
      color: var(--warn-text);
    }
    .pill-err {
      background: var(--err-bg);
      border-color: var(--err-border);
      color: var(--err-text);
    }
    .toolbar-btn, .ch-jump {
      cursor: pointer;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text-sub);
      border-radius: 8px;
      padding: 4px 10px;
      font-size: 12px;
      font-weight: 700;
      text-decoration: none;
      transition: all 0.12s ease;
    }
    .toolbar-btn:hover, .ch-jump:hover {
      border-color: var(--accent);
      color: var(--accent);
    }
    .toolbar-btn.active {
      background: var(--accent);
      border-color: var(--accent);
      color: #ffffff;
    }
    .sep {
      width: 1px;
      height: 18px;
      background: var(--border);
      margin: 0 2px;
    }
    .container {
      max-width: 1120px;
      margin: 18px auto 0;
      padding: 0 20px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .ref-drawer {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 10px 16px;
      box-shadow: var(--shadow);
    }
    .ref-drawer summary {
      cursor: pointer;
      font-weight: 800;
      font-size: 14px;
      color: var(--text);
      list-style: none;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .ref-drawer summary::after {
      content: "開く ▾";
      font-size: 12px;
      color: var(--text-muted);
    }
    .ref-drawer[open] summary::after { content: "閉じる ▴"; }
    .ref-body {
      margin-top: 12px;
      padding-top: 12px;
      border-top: 1px solid var(--border);
      font-size: 13.5px;
      color: var(--text-sub);
    }
    .md-h1, .md-h2, .md-h3, .md-h4 { margin: 12px 0 6px; color: var(--text); }
    .md-h1 { font-size: 16px; }
    .md-h2 { font-size: 15px; border-bottom: 1px solid var(--border); padding-bottom: 4px; }
    .md-h3 { font-size: 14px; }
    .md-list { margin: 4px 0 10px; padding-left: 20px; }
    .md-table-wrap { overflow-x: auto; margin: 8px 0; }
    .md-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
    .md-table th, .md-table td { border: 1px solid var(--border); padding: 6px 8px; text-align: left; vertical-align: top; }
    .md-table th { background: var(--surface-alt); }
    .md-quote { margin: 8px 0; padding: 6px 12px; border-left: 3px solid var(--accent); background: var(--surface-alt); }
    .md-pre { background: var(--surface-alt); padding: 10px; border-radius: 8px; overflow-x: auto; font-size: 12px; }
    .overall-box {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 14px 16px;
      box-shadow: var(--shadow);
    }
    .overall-box label {
      display: block;
      font-size: 13px;
      font-weight: 800;
      margin-bottom: 6px;
      color: var(--text);
    }
    textarea.review-input {
      width: 100%;
      min-height: 64px;
      resize: vertical;
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 8px 10px;
      font-family: inherit;
      font-size: 13.5px;
      background: var(--surface-alt);
      color: var(--text);
    }
    textarea.review-input:focus {
      outline: 2px solid var(--accent);
      border-color: transparent;
    }
    .chapter-section {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 16px;
      box-shadow: var(--shadow);
      scroll-margin-top: 132px;
    }
    .chapter-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding-bottom: 10px;
      border-bottom: 2px solid var(--border);
    }
    .chapter-title {
      margin: 0;
      font-size: 17px;
      font-weight: 800;
    }
    .chapter-note-box {
      margin-top: 10px;
      display: none;
    }
    .chapter-note-box.open { display: block; }
    .spec-panel {
      margin-top: 12px;
      padding: 10px 14px;
      background: var(--surface-alt);
      border: 1px solid var(--border);
      border-radius: 10px;
      font-size: 12.5px;
      color: var(--text-sub);
    }
    body.hide-specs .spec-panel { display: none; }
    .spec-grid {
      display: grid;
      grid-template-columns: 1.4fr 1fr;
      gap: 12px;
      margin-top: 6px;
    }
    @media (max-width: 820px) {
      .spec-grid { grid-template-columns: 1fr; }
    }
    .spec-panel ul { margin: 4px 0 0; padding-left: 18px; }
    .phase-divider {
      display: flex;
      align-items: center;
      gap: 10px;
      margin: 14px 0 10px;
      color: var(--accent);
      font-size: 12px;
      font-weight: 800;
    }
    .phase-divider::before, .phase-divider::after {
      content: "";
      flex: 1;
      height: 1px;
      background: var(--accent);
      opacity: 0.45;
    }
    .lines-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin-top: 12px;
    }
    .line-card {
      display: flex;
      gap: 12px;
      padding: 12px 14px;
      border: 1px solid var(--border);
      border-left: 4px solid var(--border);
      border-radius: 10px;
      background: var(--surface);
      transition: border-color 0.12s ease, background 0.12s ease;
    }
    .line-card.sp-metan { border-left-color: var(--metan); }
    .line-card.sp-zundamon { border-left-color: var(--zunda); }
    .line-card.sp-tsumugi { border-left-color: var(--tsumugi); background: var(--tsumugi-bg); }
    .line-card.has-flag {
      box-shadow: inset 0 0 0 1.5px var(--warn-border);
      background: var(--warn-bg);
    }
    .line-card.hidden-line { display: none; }
    .avatar-box {
      flex: 0 0 46px;
      width: 46px;
      height: 46px;
      border-radius: 50%;
      overflow: hidden;
      border: 2px solid var(--border);
      background: var(--surface-alt);
    }
    .sp-metan .avatar-box { border-color: var(--metan); background: var(--metan-bg); }
    .sp-zundamon .avatar-box { border-color: var(--zunda); background: var(--zunda-bg); }
    .sp-tsumugi .avatar-box { border-color: var(--tsumugi); background: var(--tsumugi-bg); }
    .avatar-box img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: top center;
      display: block;
    }
    .line-main { flex: 1; min-width: 0; }
    .line-meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      margin-bottom: 5px;
    }
    .sp-name {
      font-weight: 800;
      padding: 1px 8px;
      border-radius: 6px;
    }
    .sp-metan .sp-name { color: var(--metan); background: var(--metan-bg); }
    .sp-zundamon .sp-name { color: var(--zunda); background: var(--zunda-bg); }
    .sp-tsumugi .sp-name { color: var(--tsumugi); background: var(--tsumugi-bg); border: 1px solid var(--tsumugi); }
    .mono { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: 11.5px; color: var(--text-muted); }
    .caption-text {
      font-size: 16.5px;
      font-weight: 500;
      color: var(--text);
      margin: 2px 0 6px;
      word-break: keep-all;
      overflow-wrap: anywhere;
    }
    .voice-row {
      display: none;
      font-size: 12.5px;
      color: var(--text-sub);
      background: var(--surface-alt);
      border-left: 3px solid var(--text-muted);
      padding: 4px 10px;
      border-radius: 4px;
      margin-bottom: 6px;
    }
    body.show-voice .voice-row, .line-card.has-voice-warn .voice-row { display: block; }
    .line-alerts {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
      margin-bottom: 6px;
    }
    .line-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 5px;
      margin-top: 4px;
    }
    .tag-btn {
      cursor: pointer;
      border: 1px solid var(--border);
      background: var(--surface-alt);
      color: var(--text-sub);
      border-radius: 999px;
      padding: 2px 9px;
      font-size: 11.5px;
      font-weight: 700;
      transition: all 0.1s ease;
    }
    .tag-btn:hover { border-color: var(--accent); color: var(--accent); }
    .tag-btn.selected {
      background: var(--err-border);
      border-color: var(--err-border);
      color: #ffffff;
    }
    .note-toggle-btn {
      margin-left: auto;
      cursor: pointer;
      border: 1px solid var(--border);
      background: transparent;
      color: var(--text-muted);
      border-radius: 6px;
      padding: 2px 8px;
      font-size: 11.5px;
      font-weight: 700;
    }
    .note-toggle-btn:hover { color: var(--accent); border-color: var(--accent); }
    .line-note-wrap {
      display: none;
      margin-top: 8px;
      gap: 6px;
      align-items: flex-start;
    }
    .line-note-wrap.open { display: flex; }
    .line-note-wrap textarea { min-height: 46px; }
    .clear-line-btn {
      cursor: pointer;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text-muted);
      border-radius: 6px;
      padding: 6px 8px;
      font-size: 11.5px;
    }
    .floating-bar {
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      z-index: 50;
      background: var(--surface-toolbar);
      backdrop-filter: blur(10px);
      border-top: 1px solid var(--border);
      padding: 10px 20px;
      box-shadow: 0 -2px 12px rgba(15, 23, 42, 0.08);
    }
    .floating-inner {
      max-width: 1120px;
      margin: 0 auto;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .bar-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    .btn-primary {
      cursor: pointer;
      border: none;
      background: var(--accent);
      color: #ffffff;
      border-radius: 8px;
      padding: 8px 14px;
      font-size: 13px;
      font-weight: 800;
    }
    .btn-secondary {
      cursor: pointer;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      border-radius: 8px;
      padding: 7px 12px;
      font-size: 13px;
      font-weight: 700;
    }
    .btn-danger {
      cursor: pointer;
      border: 1px solid var(--err-border);
      background: transparent;
      color: var(--err-text);
      border-radius: 8px;
      padding: 7px 11px;
      font-size: 12.5px;
      font-weight: 700;
    }
    .toast {
      position: fixed;
      right: 22px;
      bottom: 72px;
      z-index: 60;
      background: #0f172a;
      color: #f8fafc;
      padding: 9px 14px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 700;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.18s ease;
    }
    .toast.show { opacity: 1; }
  </style>
</head>
<body>
  <header class="sticky-header">
    <div class="header-inner">
      <div class="title-row">
        <h1 class="ep-title">${titleText}</h1>
        <div class="meta-pills">
          ${seriesText ? `<span class="pill pill-accent">${seriesText}</span>` : ''}
          ${badgeText ? `<span class="pill">${badgeText}</span>` : ''}
          <span class="pill">theme: ${themeText}</span>
          <span class="pill mono">${escapeHtml(relEpisodeDir)}</span>
        </div>
      </div>
      <div class="stats-row">
        <span class="pill">${stats.chapterCount} チャプター</span>
        <span class="pill">${stats.totalLines} セリフ</span>
        <span class="pill">${timingLabel}: ${formatTime(stats.totalDuration)}</span>
        <span class="pill">ずんだもん比率: ${stats.zundaRatioPct}%</span>
        <span class="pill">めたん最長連続: ${stats.maxMetanStreak} セリフ</span>
        <span class="pill ${stats.autoIssueCount > 0 ? 'pill-warn' : 'pill-accent'}">自動検証: ${stats.autoIssueCount} 件</span>
      </div>
      <div class="controls-row">
        <button type="button" id="toggle-voice" class="toolbar-btn">🎙️ 読み上げ (voice_text)</button>
        <button type="button" id="toggle-specs" class="toolbar-btn active">🎨 図解プラン</button>
        <button type="button" id="toggle-flagged" class="toolbar-btn">🚩 指摘済みのみ</button>
        <button type="button" id="toggle-theme" class="toolbar-btn">🌙 ダークモード</button>
        <span class="sep"></span>
        <button type="button" class="toolbar-btn sp-filter active" data-sp="all">全員</button>
        <button type="button" class="toolbar-btn sp-filter" data-sp="metan">めたん</button>
        <button type="button" class="toolbar-btn sp-filter" data-sp="zundamon">ずんだもん</button>
        <button type="button" class="toolbar-btn sp-filter" data-sp="tsumugi">つむぎ</button>
      </div>
      <div class="chapter-nav">
        ${chapterNavHtml}
      </div>
    </div>
  </header>

  <main class="container">
    ${contractHtml ? `<details class="ref-drawer"><summary>📌 シリーズ不変前提（Contract: ../README.md）</summary><div class="ref-body">${contractHtml}</div></details>` : ''}
    ${outlineHtml ? `<details class="ref-drawer"><summary>🧭 構成案（outline.md）</summary><div class="ref-body">${outlineHtml}</div></details>` : ''}

    <section class="overall-box">
      <label for="overall-comment">📝 エピソード全体コメント（目的ズレ・構成・全体テンポなど）</label>
      <textarea id="overall-comment" class="review-input" placeholder="全体に対する気になる点や修正方針があれば入力してください（自動保存されます）"></textarea>
    </section>

    ${chaptersHtml}
  </main>

  <footer class="floating-bar">
    <div class="floating-inner">
      <div id="review-summary" class="pill pill-accent">指摘: 0 件（行: 0 / 章: 0 / 全体: 0）</div>
      <div class="bar-actions">
        <button type="button" id="btn-clear-all" class="btn-danger">すべてクリア</button>
        <button type="button" id="btn-download-md" class="btn-secondary">💾 .md 保存</button>
        <button type="button" id="btn-copy-md" class="btn-primary">📋 Markdown でコピー</button>
      </div>
    </div>
  </footer>

  <div id="toast" class="toast"></div>
  <template id="preset-tags-tpl">${presetButtonsHtml}</template>
  <script id="review-data" type="application/json">${safeJson}</script>
  <script>${CLIENT_SCRIPT}  <\/script>
</body>
</html>`;
}

async function main() {
  const { episodeDir, outPath } = parseArgs(process.argv.slice(2));
  const scriptPath = path.join(episodeDir, 'script.yaml');
  if (!(await fileExists(scriptPath))) {
    console.error(`script.yaml が見つかりません: ${scriptPath}`);
    process.exit(1);
  }

  const [rawYaml, scriptStat, charactersRaw, dictionary, specsRaw, outlineMd, contractMd] = await Promise.all([
    fs.readFile(scriptPath, 'utf8'),
    fs.stat(scriptPath),
    fs.readFile(path.join(rootDir, 'config', 'characters.yaml'), 'utf8'),
    loadMergedDictionary(rootDir, episodeDir),
    readTextIfExists(path.join(episodeDir, 'scene-specs.json')),
    readTextIfExists(path.join(episodeDir, 'outline.md')),
    readTextIfExists(path.join(path.dirname(episodeDir), 'README.md')),
  ]);

  const script = yaml.load(rawYaml) || {};
  const characters = yaml.load(charactersRaw) || {};
  const chapters = Array.isArray(script.chapters) ? script.chapters : [];
  const yamlLineMap = extractYamlLineNumbers(rawYaml);

  let sceneSpecs = null;
  if (specsRaw) {
    try { sceneSpecs = JSON.parse(specsRaw); } catch { sceneSpecs = null; }
  }
  const specById = new Map();
  if (sceneSpecs && Array.isArray(sceneSpecs.chapters)) {
    for (const sc of sceneSpecs.chapters) {
      if (sc && sc.id) specById.set(sc.id, sc);
    }
  }

  // timeline.json の整合性と鮮度確認
  let timelineData = null;
  const timelinePath = path.join(episodeDir, 'timeline.json');
  if (await fileExists(timelinePath)) {
    try {
      const [tlStat, tlRaw] = await Promise.all([fs.stat(timelinePath), fs.readFile(timelinePath, 'utf8')]);
      const tlJson = JSON.parse(tlRaw);
      const tlChapters = Array.isArray(tlJson?.chapters) ? tlJson.chapters : [];
      const tlIds = tlChapters.map((c) => c?.id || '').join('\n');
      const scriptIds = chapters.map((c) => c?.id || '').join('\n');
      const tlLines = tlChapters.reduce((n, c) => n + (Array.isArray(c?.lines) ? c.lines.length : 0), 0);
      const scriptLines = chapters.reduce((n, c) => n + (Array.isArray(c?.lines) ? c.lines.length : 0), 0);
      if (tlIds === scriptIds && tlLines === scriptLines && tlStat.mtimeMs + 1000 >= scriptStat.mtimeMs) {
        timelineData = { mode: 'actual', totalDuration: Number(tlJson.totalDuration) || 0, chapters: tlChapters };
      }
    } catch {
      timelineData = null;
    }
  }
  if (!timelineData) {
    timelineData = resolveEstimatedTimings(chapters);
  }

  const outDir = path.dirname(outPath);
  const katexCssHref = path.relative(outDir, path.join(rootDir, 'node_modules', 'katex', 'dist', 'katex.min.css')).replace(/\\/g, '/');
  const portraitMap = await resolvePortraitMap(characters, chapters, outDir);

  let totalLines = 0;
  let zundaCount = 0;
  let maxMetanStreak = 0;
  let autoIssueCount = 0;
  const chapterNavParts = [];
  const chaptersHtmlParts = [];
  const chapterOrder = [];
  const lineOrder = [];
  const lineMap = {};

  for (let cIdx = 0; cIdx < chapters.length; cIdx++) {
    const ch = chapters[cIdx];
    const chId = ch.id || `chapter_${cIdx + 1}`;
    chapterOrder.push(chId);
    const chSpec = specById.get(chId) || null;
    const chTiming = timelineData.chapters[cIdx] || { start: 0, duration: 0, lines: [] };
    const chLines = Array.isArray(ch.lines) ? ch.lines : [];
    const chLineNums = yamlLineMap.get(chId) || [];
    const isFraming = /(intro|summary)/i.test(chId);
    const warnStreakThreshold = isFraming ? 5 : 4;

    // めたん連続発話区間の事前判定
    const metanRunAtIndex = new Array(chLines.length).fill(0);
    let runStart = -1;
    for (let i = 0; i <= chLines.length; i++) {
      const isMetan = i < chLines.length && chLines[i]?.speaker === 'metan';
      if (isMetan) {
        if (runStart === -1) runStart = i;
      } else if (runStart !== -1) {
        const len = i - runStart;
        if (len > maxMetanStreak) maxMetanStreak = len;
        if (len >= warnStreakThreshold) {
          metanRunAtIndex[runStart] = len;
        }
        runStart = -1;
      }
    }

    const ptByCue = new Map();
    if (chSpec && Array.isArray(chSpec.phase_transitions)) {
      for (const pt of chSpec.phase_transitions) {
        if (pt?.at_cue) {
          if (!ptByCue.has(pt.at_cue)) ptByCue.set(pt.at_cue, []);
          ptByCue.get(pt.at_cue).push(pt);
        }
      }
    }

    chapterNavParts.push(
      `<a class="ch-jump" href="#sec-${escapeHtml(chId)}">${escapeHtml(chId)} <span class="mono">(${chLines.length})</span></a>`
    );

    const lineCardsHtml = [];
    for (let i = 0; i < chLines.length; i++) {
      totalLines++;
      const l = chLines[i];
      const sp = l.speaker || 'unknown';
      if (sp === 'zundamon') zundaCount++;
      const charDef = characters[sp] || { name: sp };
      const emo = l.emotion || charDef.default_emotion || 'normal';
      const cue = l.cue || '';
      const key = `${chId}::${i + 1}`;
      const yamlLine = chLineNums.length === chLines.length ? chLineNums[i] : null;
      const tInfo = chTiming.lines[i] || { start: 0, pauseAfter: 0 };
      const loc = `${chId}#line${i + 1}`;

      const check = inspectScriptLine(l, { loc, lineIndex: i, characters, dictionary });
      const alerts = [];
      for (const e of check.errors) alerts.push({ level: 'err', text: e.replace(`${loc}: `, '') });
      for (const w of check.warnings) alerts.push({ level: 'warn', text: w.replace(`${loc}: `, '') });
      if (check.unresolvedAscii.length > 0) {
        alerts.push({ level: 'warn', text: `辞書未登録の英字: ${check.unresolvedAscii.join(', ')}` });
      }
      if (metanRunAtIndex[i] >= 6) {
        alerts.push({ level: 'err', text: `めたん連続発話 ${metanRunAtIndex[i]} セリフ開始（6連続以上禁止）` });
      } else if (metanRunAtIndex[i] >= warnStreakThreshold) {
        alerts.push({ level: 'warn', text: `めたん連続発話 ${metanRunAtIndex[i]} セリフ開始（3以内推奨）` });
      }
      autoIssueCount += alerts.length;

      lineOrder.push(key);
      lineMap[key] = {
        chapterId: chId,
        index: i + 1,
        cue,
        yamlLine,
        caption: l.caption || '',
      };

      if (cue && ptByCue.has(cue)) {
        for (const pt of ptByCue.get(cue)) {
          lineCardsHtml.push(
            `<div class="phase-divider">Phase 切替: ${escapeHtml(pt.fade_out || '?')} → ${escapeHtml(pt.fade_in || '?')} (${escapeHtml(cue)})</div>`
          );
        }
      }

      const portraitSrc = portraitMap[`${sp}:${emo}`] || '';
      const hasVoiceWarn = alerts.some((a) => a.text.includes('voice_text') || a.text.includes('英字'));
      const widthWarnClass = check.visualWidth > 64 ? 'pill-warn' : '';
      const pauseVal = typeof l.pause_after === 'number' ? l.pause_after : null;
      const pausePill = pauseVal !== null && pauseVal >= 1.0
        ? `<span class="pill ${pauseVal >= 2.0 ? 'pill-warn' : ''}">間: ${pauseVal}s</span>`
        : '';
      const alertsHtml = alerts
        .map((a) => `<span class="pill ${a.level === 'err' ? 'pill-err' : 'pill-warn'}">${escapeHtml(a.text)}</span>`)
        .join('');

      lineCardsHtml.push(`
        <article class="line-card sp-${escapeHtml(sp)}${hasVoiceWarn ? ' has-voice-warn' : ''}" data-chapter="${escapeHtml(chId)}" data-speaker="${escapeHtml(sp)}" data-key="${escapeHtml(key)}">
          <div class="avatar-box">
            ${portraitSrc ? `<img src="${escapeHtml(portraitSrc)}" alt="${escapeHtml(charDef.name)}" loading="lazy" />` : ''}
          </div>
          <div class="line-main">
            <div class="line-meta">
              <span class="sp-name">${escapeHtml(charDef.name)}${l.mode === 'cutin' || sp === 'tsumugi' ? ' [CUT-IN]' : ''}</span>
              <span class="pill">${escapeHtml(emo)}</span>
              <span class="mono">#${i + 1}</span>
              ${cue ? `<span class="pill mono">${escapeHtml(cue)}</span>` : ''}
              ${yamlLine ? `<span class="pill mono">L${yamlLine}</span>` : ''}
              <span class="pill mono">${formatTime(chTiming.start + tInfo.start)}</span>
              <span class="pill ${widthWarnClass}">幅 ${check.visualWidth.toFixed(1)}</span>
              ${pausePill}
            </div>
            <div class="caption-text">${renderCaptionWithKatex(l.caption || '')}</div>
            ${l.voice_text ? `<div class="voice-row"><strong>🎙️ voice_text:</strong> ${escapeHtml(l.voice_text)}</div>` : ''}
            ${alertsHtml ? `<div class="line-alerts">${alertsHtml}</div>` : ''}
            <div class="line-actions">
              <button type="button" class="note-toggle-btn">💬 メモ</button>
            </div>
            <div class="line-note-wrap">
              <textarea class="review-input" placeholder="このセリフへの修正指示や違和感メモ..."></textarea>
              <button type="button" class="clear-line-btn">クリア</button>
            </div>
          </div>
        </article>
      `);
    }

    const beatsHtml = chSpec && Array.isArray(chSpec.motion_beats) && chSpec.motion_beats.length > 0
      ? `<div><strong>Motion Beats</strong><ul>${chSpec.motion_beats.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul></div>`
      : '';
    const snapshotCuesText = chSpec && Array.isArray(chSpec.snapshot_cues) && chSpec.snapshot_cues.length > 0
      ? chSpec.snapshot_cues.map((s) => (typeof s === 'string' ? s : `${s.cue}(+${s.offset ?? 1.2}s)`)).join(', ')
      : 'なし';
    const specPanelHtml = chSpec
      ? `<div class="spec-panel">
          <div class="spec-grid">
            <div><strong>図解設計 (visual_plan)</strong><div style="margin-top:4px;">${escapeHtml(chSpec.visual_plan || '')}</div></div>
            <div>${beatsHtml}<div style="margin-top:6px;"><strong>Snapshot Cues:</strong> <span class="mono">${escapeHtml(snapshotCuesText)}</span></div></div>
          </div>
        </div>`
      : '';

    chaptersHtmlParts.push(`
      <section id="sec-${escapeHtml(chId)}" class="chapter-section" data-chapter="${escapeHtml(chId)}">
        <div class="chapter-head">
          <div>
            <h2 class="chapter-title">${escapeHtml(ch.title || chId)}</h2>
            <div class="meta-pills" style="margin-top:4px;">
              <span class="pill mono">${escapeHtml(chId)}</span>
              <span class="pill">layout: ${escapeHtml(ch.layout || 'default')}</span>
              <span class="pill">${chLines.length} セリフ / 約 ${formatTime(chTiming.duration)}</span>
            </div>
          </div>
          <button type="button" class="toolbar-btn ch-note-btn">📝 章メモ</button>
        </div>
        <div class="chapter-note-box">
          <textarea class="review-input" placeholder="この章全体の構成・流れに対するメモ..."></textarea>
        </div>
        ${specPanelHtml}
        <div class="lines-list">
          ${lineCardsHtml.join('\n')}
        </div>
      </section>
    `);
  }

  const relEpisodeDir = path.relative(rootDir, episodeDir).replace(/\\/g, '/');
  const zundaRatioPct = totalLines > 0 ? ((zundaCount / totalLines) * 100).toFixed(1) : '0.0';

  const html = buildHtmlDocument({
    relEpisodeDir,
    katexCssHref,
    meta: script.meta || {},
    contractHtml: markdownToHtml(contractMd),
    outlineHtml: markdownToHtml(outlineMd),
    stats: {
      chapterCount: chapters.length,
      totalLines,
      totalDuration: timelineData.totalDuration,
      timingMode: timelineData.mode,
      zundaRatioPct,
      maxMetanStreak,
      autoIssueCount,
    },
    chaptersHtml: chaptersHtmlParts.join('\n'),
    chapterNavHtml: chapterNavParts.join(''),
    clientData: {
      episodeDir: relEpisodeDir,
      chapterOrder,
      lineOrder,
      lineMap,
    },
  });

  await fs.mkdir(outDir, { recursive: true });
  await fs.writeFile(outPath, html, 'utf8');
  console.log(`Generated script review HTML: ${path.relative(rootDir, outPath)} (${chapters.length} chapters / ${totalLines} lines / ${autoIssueCount} auto-alerts)`);
}

main().catch((err) => {
  console.error(`[ERROR] ${err.message}`);
  process.exit(1);
});
