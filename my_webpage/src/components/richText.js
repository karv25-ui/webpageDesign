import { Link } from 'react-router-dom';

// Tiny, safe formatter for post bodies. Supports:
//   **bold**   *italic*   [link text](https://example.com)
// It builds React elements directly (no raw HTML), so nothing typed into a
// post can inject markup or scripts.
const TOKEN = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*(.+?)\*\*|\*(.+?)\*/g;

// Links may go to http(s) pages, email, or a page on this site ("/blog").
export function isSafeUrl(url) {
  return /^(https?:\/\/\S+|mailto:\S+|\/(?!\/)\S*)$/i.test((url || '').trim());
}

export function renderInline(text, keyPrefix = 'r') {
  const out = [];
  let last = 0;
  let n = 0;
  for (const m of text.matchAll(TOKEN)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const key = `${keyPrefix}-${n}`;
    n += 1;
    if (m[1] !== undefined) {
      const url = m[2];
      if (!isSafeUrl(url)) {
        out.push(m[0]);
      } else if (url.startsWith('/')) {
        out.push(
          <Link key={key} to={url}>
            {renderInline(m[1], key)}
          </Link>
        );
      } else if (/^mailto:/i.test(url)) {
        out.push(
          <a key={key} href={url}>
            {renderInline(m[1], key)}
          </a>
        );
      } else {
        out.push(
          <a key={key} href={url} target="_blank" rel="noopener noreferrer">
            {renderInline(m[1], key)}
            <span className="rt-sr-only"> (opens in a new tab)</span>
          </a>
        );
      }
    } else if (m[3] !== undefined) {
      out.push(<strong key={key}>{renderInline(m[3], key)}</strong>);
    } else {
      out.push(<em key={key}>{renderInline(m[4], key)}</em>);
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

// A blank line starts a new paragraph.
export function RichParagraphs({ text }) {
  return (text || '')
    .split(/\n\s*\n/)
    .filter((p) => p.trim())
    .map((p, i) => <p key={i}>{renderInline(p.trim(), `p${i}`)}</p>);
}

// Plain text with the formatting marks removed (used for homepage blurbs).
export function stripMarkup(text = '') {
  return text
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '$1')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/\*(.+?)\*/g, '$1');
}