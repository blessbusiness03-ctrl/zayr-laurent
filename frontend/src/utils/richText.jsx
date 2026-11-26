// Product description ke liye chhota, surakshit formatter.
// Samajhta hai:  ## / ### Heading,  **bold**,  *italic*,  "- " ya "• " wali list,  "1. " wali list,
// khaali line = naya paragraph. HTML kabhi seedha nahi daala jaata (XSS se surakshit).

export const MAX_DESC_WORDS = 5000;

export const countWords = s => (String(s || '').match(/\S+/g) || []).length;

// Google / share preview ke liye: saare markdown chinh hata kar saaf text
export function stripMarkdown(s = '') {
  return String(s)
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s*(?:[-*•]|\d+[.)])\s+/gm, '')
    .replace(/(\*\*|__)(.+?)\1/g, '$2')
    .replace(/(^|[\s(])\*(\S[^*]*?)\*(?=[\s).,!?:;]|$)/g, '$1$2')
    .replace(/\s+/g, ' ')
    .trim();
}

function inline(text, keyBase) {
  const out = [];
  const re = /\*\*(.+?)\*\*|__(.+?)__|(^|[\s(])\*(\S[^*]*?)\*(?=[\s).,!?:;]|$)/g;
  let last = 0;
  let m;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m[1] !== undefined || m[2] !== undefined) {
      if (m.index > last) out.push(text.slice(last, m.index));
      out.push(<strong key={`${keyBase}-b${i++}`}>{m[1] ?? m[2]}</strong>);
    } else {
      const start = m.index + m[3].length;
      if (start > last) out.push(text.slice(last, start));
      out.push(<em key={`${keyBase}-i${i++}`}>{m[4]}</em>);
    }
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function RichText({ text = '', className = '' }) {
  const lines = String(text).replace(/\r\n?/g, '\n').split('\n');
  const blocks = [];
  let para = [];
  let list = null; // { type: 'ul' | 'ol', items: [] }

  const flushPara = () => {
    if (!para.length) return;
    const k = `p${blocks.length}`;
    blocks.push(
      <p key={k}>
        {para.map((l, i) => (
          <span key={i}>{i > 0 && <br />}{inline(l, `${k}-${i}`)}</span>
        ))}
      </p>
    );
    para = [];
  };
  const flushList = () => {
    if (!list) return;
    const k = `l${blocks.length}`;
    const Tag = list.type;
    blocks.push(<Tag key={k}>{list.items.map((it, i) => <li key={i}>{inline(it, `${k}-${i}`)}</li>)}</Tag>);
    list = null;
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    const heading = line.match(/^\s{0,3}(#{1,6})\s+(.+)$/);
    const bullet = line.match(/^\s*[-*•]\s+(.+)$/);
    const numbered = line.match(/^\s*\d+[.)]\s+(.+)$/);

    if (!line.trim()) { flushPara(); flushList(); continue; }
    if (heading) {
      flushPara(); flushList();
      const k = `h${blocks.length}`;
      // Page ka h1 product ka naam hai, isliye description mein h3/h4
      blocks.push(heading[1].length <= 3
        ? <h3 key={k}>{inline(heading[2], k)}</h3>
        : <h4 key={k}>{inline(heading[2], k)}</h4>);
      continue;
    }
    if (bullet || numbered) {
      flushPara();
      const type = bullet ? 'ul' : 'ol';
      if (list && list.type !== type) flushList();
      if (!list) list = { type, items: [] };
      list.items.push((bullet || numbered)[1]);
      continue;
    }
    flushList();
    para.push(line.trim());
  }
  flushPara();
  flushList();

  return <div className={`rich-text ${className}`}>{blocks}</div>;
}
