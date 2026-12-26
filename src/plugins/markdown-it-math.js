// KaTeX Math Plugin for Markdown-It in Vite
// Supports $, $$, \(, and \[ delimiters
import katex from 'katex';

export default function markdownItMath(md, options = {}) {
  const katexOptions = {
    throwOnError: false,
    errorColor: '#cc0000',
    strict: false,
    output: 'htmlAndMathml',
    ...options
  };

  // Inline math rule: $...$ or \(...\)
  function math_inline(state, silent) {
    const src = state.src;
    const pos = state.pos;
    let isParen = false;
    let isDouble = false;
    let delim = '';

    if (src[pos] === '$') {
      if (src[pos + 1] === '$') {
        isDouble = true;
        delim = '$$';
      } else {
        delim = '$';
      }
    } else if (src[pos] === '\\' && src[pos + 1] === '(') {
      isParen = true;
      delim = '\\(';
    } else {
      return false;
    }

    const closeDelim = isParen ? '\\)' : delim;
    const start = pos + delim.length;
    let match = start;

    while ((match = src.indexOf(closeDelim, match)) !== -1) {
      let p = match - 1;
      while (src[p] === '\\') p -= 1;
      if ((match - p) % 2 === 1) break;
      match += closeDelim.length;
    }

    if (match === -1 || match === start) return false;

    const content = src.slice(start, match).trim();
    if (!content) return false;

    if (!silent) {
      const token = state.push(isDouble ? 'math_block' : 'math_inline', 'math', 0);
      token.markup = delim;
      token.content = content;
      token.block = isDouble;
    }

    state.pos = match + closeDelim.length;
    return true;
  }

  // Block math rule: $$...$$ or \[...\]
  function math_block(state, start, end, silent) {
    let pos = state.bMarks[start] + state.tShift[start];
    const max = state.eMarks[start];

    let isBracket = false;
    if (pos + 2 > max) return false;
    if (state.src.slice(pos, pos + 2) === '$$') {
      isBracket = false;
    } else if (state.src.slice(pos, pos + 2) === '\\[') {
      isBracket = true;
    } else {
      return false;
    }

    const openDelim = isBracket ? '\\[' : '$$';
    const closeDelim = isBracket ? '\\]' : '$$';

    pos += 2;
    let firstLine = state.src.slice(pos, max);
    let found = false, lastLine = '';

    if (silent) return true;

    if (firstLine.trim().slice(-2) === closeDelim) {
      firstLine = firstLine.trim().slice(0, -2);
      found = true;
    }

    let next = start;
    for (; !found; ) {
      next++;
      if (next >= end) break;

      pos = state.bMarks[next] + state.tShift[next];
      const lineMax = state.eMarks[next];

      if (pos < lineMax && state.tShift[next] < state.blkIndent) break;

      if (state.src.slice(pos, lineMax).trim().slice(-2) === closeDelim) {
        const lastPos = state.src.slice(0, lineMax).lastIndexOf(closeDelim);
        lastLine = state.src.slice(pos, lastPos);
        found = true;
      }
    }

    if (!found) return false;
    state.line = next + 1;
    const token = state.push('math_block', 'math', 0);
    token.block = true;
    const rawContent = (firstLine && firstLine.trim() ? firstLine + '\n' : '') +
      state.getLines(start + 1, next, state.tShift[start], true) +
      (lastLine && lastLine.trim() ? lastLine : '');
    token.content = rawContent.trim();
    token.map = [start, state.line];
    token.markup = openDelim;
    return true;
  }

  md.inline.ruler.before('escape', 'math_inline', math_inline);
  md.block.ruler.after('blockquote', 'math_block', math_block, {
    alt: ['paragraph', 'reference', 'blockquote', 'list']
  });

  md.renderer.rules.math_inline = (tokens, idx) => {
    try {
      return katex.renderToString(tokens[idx].content, {
        ...katexOptions,
        displayMode: false
      });
    } catch (e) {
      return `<span class="katex-error">${md.utils.escapeHtml(tokens[idx].content)}</span>`;
    }
  };

  md.renderer.rules.math_block = (tokens, idx) => {
    try {
      const rendered = katex.renderToString(tokens[idx].content, {
        ...katexOptions,
        displayMode: true
      });
      return `<div class="katex-display-wrapper"><div class="katex-display-card">${rendered}</div></div>\n`;
    } catch (e) {
      return `<div class="katex-display-wrapper"><div class="katex-error-box">${md.utils.escapeHtml(tokens[idx].content)}</div></div>\n`;
    }
  };
}
