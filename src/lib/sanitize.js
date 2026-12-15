/**
 * Strict allowlist HTML sanitizer + plain-text conversion.
 *
 * SECURITY CONTRACT: the ONLY HTML ever passed to dangerouslySetInnerHTML
 * in this app is the output of sanitizeHtml() or plainTextToHtml() from
 * this module (via components/RichText.jsx). User/imported HTML is never
 * rendered raw.
 *
 * Allowed: p, br, strong, b, em, i, u, s, h2, h3, h4, ul, ol, li,
 * blockquote, code, pre, a[href], table, thead, tbody, tr, th, td.
 * Everything else is unwrapped (text kept) except dangerous containers
 * (script/style/iframe/...) whose contents are dropped entirely.
 * All attributes are stripped except a safe href on <a>.
 */

const ALLOWED_TAGS = new Set([
  'p', 'br', 'strong', 'b', 'em', 'i', 'u', 's',
  'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'blockquote',
  'code', 'pre', 'a', 'table', 'thead', 'tbody', 'tr', 'th', 'td',
]);

// Tags whose *contents* are dangerous/meaningless as text — drop entirely.
const DROP_CONTENT_TAGS = new Set([
  'script', 'style', 'iframe', 'object', 'embed', 'form', 'textarea',
  'title', 'noscript', 'svg', 'math', 'template', 'select', 'button',
  'input', 'link', 'meta', 'base', 'frame', 'frameset', 'audio', 'video',
  'source', 'canvas', 'map', 'area',
]);

const VOID_TAGS = new Set(['br']);

// Map some common editor tags onto allowed equivalents.
const TAG_ALIASES = { div: 'p', span: null, font: null, h1: 'h2', h5: 'h4', h6: 'h4' };

const NAMED_ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  copy: '©', reg: '®', hellip: '…', mdash: '—', ndash: '–',
  lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', bull: '•',
};

export function decodeEntities(text) {
  return String(text).replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (m, body) => {
    if (body[0] === '#') {
      const code = body[1] === 'x' || body[1] === 'X'
        ? parseInt(body.slice(2), 16)
        : parseInt(body.slice(1), 10);
      if (Number.isFinite(code) && code > 0 && code < 0x110000) {
        try { return String.fromCodePoint(code); } catch { return m; }
      }
      return m;
    }
    return NAMED_ENTITIES[body.toLowerCase()] ?? m;
  });
}

export function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Only http(s), mailto and in-page hash links are allowed. */
export function isSafeUrl(url) {
  if (typeof url !== 'string') return false;
  // Strip whitespace/control chars that browsers ignore inside schemes
  // (e.g. "java\tscript:") before checking.
  const cleaned = decodeEntities(url).replace(/[\u0000-\u0020\u007f]/g, '');
  if (!cleaned) return false;
  if (cleaned.startsWith('#')) return true;
  return /^(https?:\/\/|mailto:)/i.test(cleaned);
}

function parseAttributes(attrText) {
  const attrs = {};
  const re = /([a-zA-Z-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
  let m;
  while ((m = re.exec(attrText)) !== null) {
    attrs[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? '';
  }
  return attrs;
}

/**
 * Sanitize an HTML string against the allowlist. Hand-written tokenizer:
 * scans tags, maintains an open-tag stack, drops/unwrap everything unsafe,
 * escapes all text nodes.
 */
export function sanitizeHtml(input) {
  if (typeof input !== 'string' || !input) return '';
  // Remove comments first (including conditional comments).
  let html = input.replace(/<!--[\s\S]*?-->/g, '');

  const out = [];
  const stack = [];
  let dropDepth = 0; // >0 while inside a DROP_CONTENT element
  let i = 0;

  const pushText = (raw) => {
    if (dropDepth > 0 || !raw) return;
    out.push(escapeHtml(decodeEntities(raw)));
  };

  while (i < html.length) {
    const lt = html.indexOf('<', i);
    if (lt === -1) {
      pushText(html.slice(i));
      break;
    }
    pushText(html.slice(i, lt));

    // Try to parse a tag starting at lt.
    const rest = html.slice(lt);
    const tagMatch = /^<\s*(\/?)\s*([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^<>]*?)?)(\/?)>/.exec(rest);
    if (!tagMatch) {
      // A lone '<' that is not a tag — treat as text.
      pushText('<');
      i = lt + 1;
      continue;
    }
    const [full, closingSlash, rawName, attrText, selfClose] = tagMatch;
    const name = rawName.toLowerCase();
    i = lt + full.length;

    if (DROP_CONTENT_TAGS.has(name)) {
      if (!closingSlash && !selfClose) dropDepth += 1;
      else if (closingSlash && dropDepth > 0) dropDepth -= 1;
      continue;
    }
    if (dropDepth > 0) continue;

    const alias = Object.prototype.hasOwnProperty.call(TAG_ALIASES, name)
      ? TAG_ALIASES[name]
      : name;
    if (!alias || !ALLOWED_TAGS.has(alias)) {
      // Unknown/disallowed tag: unwrap (keep its text content).
      continue;
    }

    if (closingSlash) {
      // Close this tag and anything opened inside it (repairs nesting).
      const idx = stack.lastIndexOf(alias);
      if (idx === -1) continue;
      while (stack.length > idx) out.push(`</${stack.pop()}>`);
      continue;
    }

    if (VOID_TAGS.has(alias)) {
      out.push(`<${alias}>`);
      continue;
    }

    // Implicit closes for common editor output: <p> inside <p>, <li> in <li>.
    if ((alias === 'p' || alias === 'li') && stack[stack.length - 1] === alias) {
      out.push(`</${stack.pop()}>`);
    }

    if (alias === 'a') {
      const attrs = parseAttributes(attrText || '');
      const href = typeof attrs.href === 'string' ? decodeEntities(attrs.href).trim() : '';
      if (isSafeUrl(href)) {
        const external = /^https?:\/\//i.test(href);
        out.push(
          `<a href="${escapeHtml(href)}"${external ? ' target="_blank" rel="noopener noreferrer nofollow"' : ''}>`,
        );
      } else {
        out.push('<a>');
      }
    } else {
      out.push(`<${alias}>`);
    }
    if (selfClose) out.push(`</${alias}>`);
    else stack.push(alias);
  }

  while (stack.length) out.push(`</${stack.pop()}>`);
  return out.join('').trim();
}

/** Extract readable plain text from (possibly rich) HTML. */
export function htmlToText(input) {
  if (typeof input !== 'string' || !input) return '';
  const withBreaks = input
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/\s*(p|div|li|h2|h3|h4|blockquote|pre|tr)\s*>/gi, '\n')
    .replace(/<\/\s*(td|th)\s*>/gi, ' | ');
  // Reuse the sanitizer's drop-content behaviour, then strip remaining tags.
  const clean = sanitizeHtml(withBreaks);
  const text = clean.replace(/<[^>]*>/g, '');
  return decodeEntities(text)
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Convert legacy plain-text content (seed answers, older user posts) into
 * safe, readable HTML:
 *  - ``` fenced blocks  -> <pre><code>
 *  - consecutive "• item" lines -> <ul><li>
 *  - consecutive "A | B | C" lines (2+) -> <table> (first row = header)
 *  - "Interview tip:" / "Say it in one line:" prefix -> bold lead-in
 *  - blank-line separated blocks -> <p>, single newlines -> <br>
 * All text is escaped first, so this output is safe by construction.
 */
export function plainTextToHtml(input) {
  if (typeof input !== 'string' || !input.trim()) return '';
  const lines = input.replace(/\r\n?/g, '\n').split('\n');
  const out = [];
  let i = 0;

  const isTableRow = (line) => {
    const parts = line.split(' | ');
    return parts.length >= 2 && parts.every((p) => p.trim().length > 0) && line.length < 300;
  };

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) { i += 1; continue; }

    // Fenced code block.
    if (line.trim().startsWith('```')) {
      const code = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        code.push(lines[i]);
        i += 1;
      }
      i += 1; // closing fence (or EOF)
      out.push(`<pre><code>${escapeHtml(code.join('\n'))}</code></pre>`);
      continue;
    }

    // Bullet list.
    if (/^\s*[•*-]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[•*-]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[•*-]\s+/, ''));
        i += 1;
      }
      out.push(`<ul>${items.map((it) => `<li>${escapeHtml(it.trim())}</li>`).join('')}</ul>`);
      continue;
    }

    // Table: 2+ consecutive pipe rows with the same column count.
    if (isTableRow(line)) {
      const rows = [];
      while (i < lines.length && isTableRow(lines[i])) {
        rows.push(lines[i].split(' | ').map((c) => c.trim()));
        i += 1;
      }
      if (rows.length >= 2) {
        const cols = Math.max(...rows.map((r) => r.length));
        const cell = (tag, v) => `<${tag}>${escapeHtml(v ?? '')}</${tag}>`;
        const head = `<thead><tr>${Array.from({ length: cols }, (_, c) => cell('th', rows[0][c])).join('')}</tr></thead>`;
        const body = `<tbody>${rows.slice(1).map((r) =>
          `<tr>${Array.from({ length: cols }, (_, c) => cell('td', r[c])).join('')}</tr>`).join('')}</tbody>`;
        out.push(`<table>${head}${body}</table>`);
        continue;
      }
      // Single pipe line is just a paragraph.
      out.push(`<p>${escapeHtml(rows[0].join(' | '))}</p>`);
      continue;
    }

    // Paragraph: gather until blank line / fence / bullet / table start.
    const para = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('```') &&
      !/^\s*[•*-]\s+/.test(lines[i])
    ) {
      para.push(lines[i].trim());
      i += 1;
    }
    let text = escapeHtml(para.join('\n')).replace(/\n/g, '<br>');
    text = text.replace(
      /^(Interview tip:|Say it in one line:|Note:|Tip:)/,
      '<strong>$1</strong>',
    );
    out.push(`<p>${text}</p>`);
  }
  return out.join('');
}

/** Body text of a post regardless of stored format (for search/excerpts). */
export function postText(post) {
  if (!post) return '';
  const body = post.body ?? post.description ?? '';
  return post.format === 'html' ? htmlToText(body) : String(body || '');
}
