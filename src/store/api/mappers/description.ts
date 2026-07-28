/**
 * Shopify's `descriptionHtml` carries the only structure the copy has — `<strong>` on the
 * "Details:" / "Fit:" / "Brand:" labels, paragraphs, and bullet lists. Flattening it to a
 * string throws all of that away, so it is parsed into blocks the PDP renders as nested
 * <Text> instead.
 */
export type DescriptionSpan = { text: string; bold: boolean };
export type DescriptionBlock = { spans: DescriptionSpan[]; bullet: boolean };

const NAMED_ENTITIES: Record<string, string> = {
  nbsp: ' ',
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  rsquo: '’',
  lsquo: '‘',
  rdquo: '”',
  ldquo: '“',
  hellip: '…',
  mdash: '—',
  ndash: '–',
};

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, body: string) => {
    if (body[0] === '#') {
      const code =
        body[1] === 'x' || body[1] === 'X'
          ? parseInt(body.slice(2), 16)
          : parseInt(body.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    return NAMED_ENTITIES[body.toLowerCase()] ?? match;
  });
}

const BOLD_TAGS = new Set(['strong', 'b']);
const BLOCK_TAGS = new Set([
  'p',
  'div',
  'li',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'ul',
  'ol',
  'tr',
]);

/**
 * The merchant also types literal asterisk emphasis into the rich-text editor
 * (`***FIT ADVICE***`, `**MADE TO ORDER **`), which reaches us as visible `*` characters.
 * Treat a paired run as bold and drop the markers.
 */
const ASTERISK_EMPHASIS = /\*{2,3}([^*]+?)\*{2,3}/g;

function splitAsteriskEmphasis(span: DescriptionSpan): DescriptionSpan[] {
  const out: DescriptionSpan[] = [];
  let cursor = 0;

  for (const match of span.text.matchAll(ASTERISK_EMPHASIS)) {
    if (match.index > cursor) {
      out.push({ text: span.text.slice(cursor, match.index), bold: span.bold });
    }
    out.push({ text: match[1], bold: true });
    cursor = match.index + match[0].length;
  }

  if (cursor === 0) return [span];
  if (cursor < span.text.length) out.push({ text: span.text.slice(cursor), bold: span.bold });
  return out;
}

/** Collapse runs that ended up with the same weight so the render nests as few Texts as possible. */
function mergeSpans(spans: DescriptionSpan[]): DescriptionSpan[] {
  return spans.reduce<DescriptionSpan[]>((acc, span) => {
    const previous = acc[acc.length - 1];
    if (previous && previous.bold === span.bold) previous.text += span.text;
    else acc.push({ ...span });
    return acc;
  }, []);
}

function finishBlock(spans: DescriptionSpan[], bullet: boolean): DescriptionBlock | null {
  const merged = mergeSpans(spans.flatMap(splitAsteriskEmphasis));

  // Whitespace at a block's edges is layout, not content — the gap between blocks replaces it.
  if (merged.length) {
    merged[0].text = merged[0].text.replace(/^\s+/, '');
    merged[merged.length - 1].text = merged[merged.length - 1].text.replace(/\s+$/, '');
  }

  const kept = merged.filter((span) => span.text.length);
  return kept.some((span) => span.text.trim()) ? { spans: kept, bullet } : null;
}

export function parseDescription(html: string): DescriptionBlock[] {
  const blocks: DescriptionBlock[] = [];
  let spans: DescriptionSpan[] = [];
  let bullet = false;
  let boldDepth = 0;

  function flush(nextBullet = false) {
    const block = finishBlock(spans, bullet);
    if (block) blocks.push(block);
    spans = [];
    bullet = nextBullet;
  }

  // Alternates between markup and text: odd captures are tags, the gaps between them content.
  for (const [index, token] of html.split(/(<[^>]*>)/).entries()) {
    if (!token) continue;

    if (index % 2 === 0) {
      const text = decodeEntities(token).replace(/\s+/g, ' ');
      if (text) spans.push({ text, bold: boldDepth > 0 });
      continue;
    }

    const tag = /^<\s*(\/?)\s*([a-z0-9]+)/i.exec(token);
    if (!tag) continue;
    const closing = tag[1] === '/';
    const name = tag[2].toLowerCase();

    if (name === 'br') flush(bullet);
    else if (BOLD_TAGS.has(name)) boldDepth = closing ? Math.max(0, boldDepth - 1) : boldDepth + 1;
    else if (BLOCK_TAGS.has(name)) flush(!closing && name === 'li');
  }

  flush();
  return blocks;
}
