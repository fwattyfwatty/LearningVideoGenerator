import fs from 'node:fs/promises';
import path from 'node:path';
import * as yaml from 'js-yaml';

export const BAD_METAN_TONE_RE = /ですわ|ますわ|のですわ|ますの(?!で)|ですのよ|わよ/;
export const META_SCRIPT_RE = /ブレーキを(?:踏|ふ)む|高校で習って(?:ない|いない)|毎回言い直し|色と向きを統一|ルール(?:として|なので)|一切ごまかさず|飛ばされるとモヤモヤ|ちゃんと追いたい|見事なツッコミ|リレーでバトン|数式\s*[0-9０-９]+本のリレー/;
export const BARE_NUMERIC_MATH_RE = /(^|[^\\])\$(\d[\d,.\s]*)\$/;
export const VOICE_MATH_KEYWORDS = [
  'ディーバイディー', 'ディターミナント', 'インテグラル', 'ブイシータ',
  'エックスゼロ', 'エックスティー', 'イプシロン', 'ユーティー', 'ピーティー',
  'イコール', 'ナブラ', 'トレース', 'ラウンド', 'シータ',
  'アルファ', 'シグマ', 'オーダー', 'ドット', 'ハット',
];
export const VOICE_MATH_TOKEN_RE = new RegExp(VOICE_MATH_KEYWORDS.join('|'), 'g');
export const ASCII_TOKEN_RE = /\b[A-Za-z]{2,}\b/g;
export const SAFE_ASCII_ALLOWLIST = new Set([
  'ON', 'OFF', 'OK', 'AI', 'OS', 'PC', 'TV', 'VR', 'AR', 'IT', 'IoT', 'UI', 'UX',
  'mm', 'cm', 'km', 'kg', 'Hz', 'GHz', 'MHz', 'GB', 'TB', 'MB', 'KB',
  'LED', 'USB', 'CPU', 'GPU', 'RAM', 'ROM', 'SSD', 'API', 'URL', 'SQL', 'LLM',
]);

export const DEFAULT_KATEX_MACROS = {
  '\\R': '\\mathbb{R}',
  '\\E': '\\mathbb{E}',
  '\\N': '\\mathcal{N}',
  '\\KL': 'D_{\\mathrm{KL}}',
  '\\x': '\\mathbf{x}',
  '\\z': '\\mathbf{z}',
  '\\eps': '\\boldsymbol{\\epsilon}',
  '\\mutilde': '\\tilde{\\boldsymbol{\\mu}}',
  '\\abar': '\\bar{\\alpha}',
  '\\xhat': '\\hat{\\mathbf{x}}',
};

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function readYamlDict(filePath) {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = yaml.load(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export async function loadMergedDictionary(rootDir, episodeDir = null) {
  const globalDict = await readYamlDict(path.join(rootDir, 'config', 'dictionary.yaml'));
  if (!episodeDir) return globalDict;
  const localDict = await readYamlDict(path.join(episodeDir, 'dictionary.yaml'));
  return { ...globalDict, ...localDict };
}

export function applyDictionary(text, dictionary) {
  let result = String(text || '')
    // 単位の自動正規化
    .replace(/(?<![A-Za-z])(\d+(?:\.\d+)?)\s*nm(?![A-Za-z])/g, '$1ナノメートル')
    .replace(/(?<![A-Za-z])(\d+(?:\.\d+)?)\s*μm(?![A-Za-z])/g, '$1マイクロメートル')
    .replace(/(?<![A-Za-z])(\d+)\s*D(?![A-Za-z])/g, '$1ディー')
    // 数値範囲・年号範囲の自動正規化（例: 2022〜23年 -> 2022年から2023年, 3.75〜4.00% -> 3.75から4.00パーセント）
    .replace(/(?<!\d)(\d{2})(\d{2})\s*[〜～]\s*(\d{2})\s*年/g, '$1$2年から$1$3年')
    .replace(/(?<!\d)(\d{4})\s*[〜～]\s*(\d{4})\s*年/g, '$1年から$2年')
    .replace(/(?<!\d)(\d+(?:\.\d+)?)\s*[〜～]\s*(\d+(?:\.\d+)?)\s*%/g, '$1から$2パーセント')
    .replace(/(?<!\d)(\d+(?:\.\d+)?)\s*[〜～]\s*(\d+(?:\.\d+)?)\s*(年|か月|ヶ月|カ月|時間|日|人|回|倍|歳|世紀|ステップ)/g, '$1から$2$3')
    .replace(/(?<!\d)(\d+(?:\.\d+)?)\s*%/g, '$1パーセント');

  if (!dictionary || typeof dictionary !== 'object') return result;
  const entries = Object.entries(dictionary).sort((a, b) => b[0].length - a[0].length);
  for (const [term, reading] of entries) {
    if (!term) continue;
    const isAsciiTerm = /^[A-Za-z0-9 ._-]+$/.test(term);
    const pattern = isAsciiTerm
      ? new RegExp(`(?<![A-Za-z0-9])${escapeRegExp(term)}(?![A-Za-z0-9])`, 'g')
      : new RegExp(escapeRegExp(term), 'g');
    result = result.replace(pattern, String(reading));
  }
  return result;
}

export function parseInlineMath(str) {
  const s = String(str || '');
  const segments = [];
  let textBuf = '';
  const flushText = () => {
    if (textBuf) {
      segments.push({ type: 'text', value: textBuf });
      textBuf = '';
    }
  };
  let i = 0;
  while (i < s.length) {
    if (s[i] === '\\' && s[i + 1] === '$') {
      textBuf += '$';
      i += 2;
      continue;
    }
    if (s[i] === '$') {
      if (i + 1 < s.length && !/\s/.test(s[i + 1]) && s[i + 1] !== '$') {
        let closeIdx = -1;
        for (let j = i + 1; j < s.length; j++) {
          if (s[j] === '\\' && j + 1 < s.length) {
            j++;
            continue;
          }
          if (s[j] === '$') {
            if (j > i + 1 && !/\s/.test(s[j - 1]) && !(j + 1 < s.length && /[0-9]/.test(s[j + 1]))) {
              closeIdx = j;
            }
            break;
          }
        }
        if (closeIdx !== -1) {
          const inner = s.slice(i + 1, closeIdx);
          const stripped = inner.replace(/\\text\s*\{[^}]*\}/g, '');
          const hasJp = /[\u3040-\u30FF\u4E00-\u9FFF]/.test(stripped);
          const isCurrency = /^\d[\d,.\s]*$/.test(inner);
          if (!hasJp && !isCurrency) {
            flushText();
            segments.push({ type: 'math', value: inner });
            i = closeIdx + 1;
            continue;
          }
        }
      }
    }
    textBuf += s[i];
    i++;
  }
  flushText();
  return segments;
}

export function estimateMathWidth(tex) {
  let cleaned = String(tex || '');
  cleaned = cleaned.replace(/\\(?:mathrm|mathbf|boldsymbol|text|left|right|big|Big|bigg|Bigg|hat|tilde|bar|overline|sqrt)\b/g, '');
  cleaned = cleaned.replace(/\\(?:quad|qquad)\b/g, '  ');
  cleaned = cleaned.replace(/\\[,!;:\s]/g, '');
  cleaned = cleaned.replace(/[{}_^]/g, '');
  cleaned = cleaned.replace(/\\(?:KL|log|sin|cos|exp|min|max|lim|sup|inf)\b/g, 'XX');
  cleaned = cleaned.replace(/\\(?:[A-Za-z]+|\|)/g, 'X');
  let count = 0;
  for (const ch of cleaned) {
    if (!/\s/.test(ch)) count++;
  }
  return Math.max(0.8, count * 0.62);
}

export function calcVisualWidth(text) {
  let w = 0;
  for (const seg of parseInlineMath(text)) {
    if (seg.type === 'math') {
      w += estimateMathWidth(seg.value);
    } else {
      for (const ch of seg.value) {
        w += /[\u0020-\u007E]/.test(ch) ? 0.55 : 1.0;
      }
    }
  }
  return w;
}

/**
 * 1セリフ単位のルール・記号・文字幅・辞書・長ポーズを検査する共通ヘルパー。
 */
export function inspectScriptLine(line, { loc, lineIndex, characters, dictionary }) {
  const errors = [];
  const warnings = [];
  const speaker = line?.speaker;
  const charDef = characters?.[speaker];

  if (!charDef) {
    errors.push(`${loc}: 未定義の speaker "${speaker}"`);
    return { errors, warnings, charDef: null, hasInlineMath: false, visualWidth: 0, unresolvedAscii: [] };
  }

  if (line.style && line.style !== 'normal') {
    errors.push(`${loc}: VOICEVOX style は "normal" 固定です (検出値: "${line.style}")`);
  }

  if (speaker === 'tsumugi' && lineIndex === 0) {
    errors.push(`${loc}: 春日部つむぎはチャプター冒頭1行目の場面転換装置に使えません`);
  }

  if (speaker === 'metan') {
    for (const field of ['caption', 'voice_text']) {
      if (line[field] && BAD_METAN_TONE_RE.test(line[field])) {
        errors.push(`${loc}: めたんの${field}にお嬢様口調が含まれています ("${line[field]}")`);
      }
    }
  }

  const captionText = line.caption || '';
  const metaMatch = captionText.match(META_SCRIPT_RE);
  if (metaMatch) {
    warnings.push(`${loc}: 制作指示のメタ発言っぽい言い回しを検出 ("${metaMatch[0]}") — キャラ同士の自然な会話へ言い換えを推奨`);
  } else if (line.voice_text) {
    const voiceMetaMatch = String(line.voice_text).match(META_SCRIPT_RE);
    if (voiceMetaMatch) {
      warnings.push(`${loc}: voice_text に制作指示のメタ発言っぽい言い回しを検出 ("${voiceMetaMatch[0]}") — キャラ同士の自然な会話へ言い換えを推奨`);
    }
  }

  if (typeof line.pause_after === 'number' && line.pause_after >= 2.0) {
    warnings.push(`${loc}: 長い無音ポーズ pause_after=${line.pause_after}s を検出 — 不要な待機ギミックでないか確認してください`);
  }

  const bareNumMatch = captionText.match(BARE_NUMERIC_MATH_RE);
  if (bareNumMatch) {
    errors.push(`${loc}: 裸の数値 $${bareNumMatch[2]}$ は通貨フィルタにより KaTeX 描画されません。$t=${bareNumMatch[2]}$ 等に書き換えてください`);
  }

  if (line.voice_text) {
    const mathHits = line.voice_text.match(VOICE_MATH_TOKEN_RE);
    if (mathHits && mathHits.length >= 6) {
      warnings.push(
        `${loc}: voice_text に数式記号の丸読みが密集しています (${mathHits.length}語) — 画面の数式を見せ、音声は日本語の意味で語る表現へ緩和を推奨`
      );
    }
  }

  const hasInlineMath = parseInlineMath(captionText).some((seg) => seg.type === 'math');
  if (hasInlineMath && !line.voice_text) {
    warnings.push(
      `${loc}: 字幕にインライン KaTeX ($...$) が含まれていますが voice_text が未指定です（読み上げ用のカタカナ voice_text を併記してください）`
    );
  }

  const visualWidth = calcVisualWidth(captionText);
  if (visualWidth > 76) {
    warnings.push(
      `${loc}: 字幕が3行折り返し域です (全角換算 ${visualWidth.toFixed(1)}文字 / ${captionText.length}文字) — 情報を削らず2セリフへの分割を強く推奨（表示時は自動でフォント微縮小）`
    );
  } else if (visualWidth > 64) {
    warnings.push(
      `${loc}: 字幕が2行目安を超えています (全角換算 ${visualWidth.toFixed(1)}文字 / ${captionText.length}文字) — 情報を削らず2セリフへの分割を推奨`
    );
  }

  const reading = applyDictionary(line.voice_text || line.caption || '', dictionary);
  const unresolvedAscii = [];
  const matches = reading.match(ASCII_TOKEN_RE);
  if (matches) {
    for (const tok of matches) {
      if (!SAFE_ASCII_ALLOWLIST.has(tok)) {
        unresolvedAscii.push(tok);
      }
    }
  }

  return { errors, warnings, charDef, hasInlineMath, visualWidth, unresolvedAscii };
}
