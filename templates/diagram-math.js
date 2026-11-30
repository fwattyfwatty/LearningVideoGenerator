(function () {
  const DEFAULT_MACROS = {
    '\\R': '\\mathbb{R}',
    '\\E': '\\mathbb{E}',
    '\\N': '\\mathcal{N}',
    '\\KL': 'D_{\\mathrm{KL}}',
    '\\x': '\\mathbf{x}',
    '\\z': '\\mathbf{z}',
    '\\eps': '\\boldsymbol{\\epsilon}',
    '\\mutilde': '\\tilde{\\boldsymbol{\\mu}}',
    '\\abar': '\\bar{\\alpha}',
    '\\xhat': '\\hat{\\mathbf{x}}'
  };

  function resolveEl(target, scope) {
    if (!target) return null;
    if (target instanceof Element) return target;
    if (typeof target === 'string') {
      return (scope || document).querySelector(target);
    }
    return null;
  }

  function parseInlineMath(str) {
    const s = String(str || '');
    const segments = [];
    let textBuf = '';
    const flushText = function () {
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

  function estimateMathWidth(tex) {
    let cleaned = String(tex || '');
    cleaned = cleaned.replace(/\\(?:mathrm|mathbf|boldsymbol|text|left|right|big|Big|bigg|Bigg|hat|tilde|bar|overline|sqrt)\b/g, '');
    cleaned = cleaned.replace(/\\(?:quad|qquad)\b/g, '  ');
    cleaned = cleaned.replace(/\\[,!;:\s]/g, '');
    cleaned = cleaned.replace(/[{}_^]/g, '');
    cleaned = cleaned.replace(/\\(?:KL|log|sin|cos|exp|min|max|lim|sup|inf)\b/g, 'XX');
    cleaned = cleaned.replace(/\\(?:[A-Za-z]+|\|)/g, 'X');
    let count = 0;
    for (let i = 0; i < cleaned.length; i++) {
      if (!/\s/.test(cleaned[i])) count++;
    }
    return Math.max(0.8, count * 0.62);
  }

  function estimateVisualWidth(str) {
    const segs = parseInlineMath(str);
    let w = 0;
    for (let i = 0; i < segs.length; i++) {
      const seg = segs[i];
      if (seg.type === 'math') {
        w += estimateMathWidth(seg.value);
      } else {
        const t = seg.value;
        for (let k = 0; k < t.length; k++) {
          const code = t.charCodeAt(k);
          w += code >= 0x20 && code <= 0x7e ? 0.55 : 1.0;
        }
      }
    }
    return w;
  }

  function renderMixedText(targetEl, str) {
    if (!targetEl) return;
    const segs = parseInlineMath(str);
    targetEl.textContent = '';
    for (let i = 0; i < segs.length; i++) {
      const seg = segs[i];
      if (seg.type === 'math') {
        const span = document.createElement('span');
        span.className = 'dg-tex-inline dg-caption-math';
        span.setAttribute('data-tex', seg.value);
        span.setAttribute('data-tex-display', 'inline');
        targetEl.appendChild(span);
      } else {
        targetEl.appendChild(document.createTextNode(seg.value));
      }
    }
  }

  const dgMath = {
    DEFAULT_MACROS: DEFAULT_MACROS,
    parseInlineMath: parseInlineMath,
    estimateVisualWidth: estimateVisualWidth,
    renderMixedText: renderMixedText,

    render: function (target, tex, opts) {
      if (!window.katex || typeof window.katex.render !== 'function') {
        return null;
      }
      const cfg = opts || {};
      const el = resolveEl(target, cfg.scope);
      if (!el) return null;

      const macros = Object.assign({}, DEFAULT_MACROS, cfg.macros || {});
      window.katex.render(String(tex || ''), el, {
        displayMode: cfg.display !== false,
        throwOnError: false,
        trust: true,
        strict: false,
        output: 'html',
        macros: macros
      });
      el.setAttribute('data-tex-rendered', '1');
      return el;
    },

    hydrate: function (rootEl) {
      if (!window.katex || typeof window.katex.render !== 'function') {
        return 0;
      }
      const scope = rootEl || document;
      const nodes = scope.querySelectorAll('[data-tex]');
      let count = 0;
      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        if (node.getAttribute('data-tex-rendered') === '1') continue;
        const tex = node.getAttribute('data-tex') || '';
        const dispAttr = node.getAttribute('data-tex-display');
        const isInline = dispAttr === 'inline' || node.classList.contains('dg-tex-inline');
        dgMath.render(node, tex, { display: !isInline });
        count++;
      }
      return count;
    }
  };

  window.dgMath = dgMath;
})();
