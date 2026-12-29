/* ────────────────────────────────────────────────────────────────────────────
   RUSSIAN MICRO-TYPOGRAPHY — shared helper for the «Магистраль» design system.

   `text-wrap: balance` optimises for even line LENGTH and knows nothing about
   Russian orthography, so it happily produces «…на рынке — и / только лучшие…»
   (a one-letter conjunction stranded at the end of a line) or «От заявки до
   маршрута / — четыре шага» (an em-dash opening one). Both are plain errors in
   Russian setting, not preferences.

   t() fixes the CLASS of problem rather than the handful of strings that happen
   to show it, and it does so by inserting U+00A0 and NOTHING else — no wording
   change, no character added, removed or replaced. Two rules:
     · one- and two-letter prepositions, conjunctions and particles bind to the
       FOLLOWING word, so they can never hang at a line end;
     · an em-dash binds to the PRECEDING word, so it can never open a line.

   The lookbehind is load-bearing: JS \b is ASCII-only, so «задачу —» would
   otherwise match its own trailing «у» as a preposition. Requiring that no
   letter or digit precedes is what makes this a real word boundary in Cyrillic.
   The longest token it can create is ~15 characters («в<nbsp>управлении»),
   comfortably inside the narrowest column at 360px, so it cannot introduce
   horizontal overflow.

   Whitespace is matched as \s+, not as a single space: page markup is wrapped
   by the formatter, so a preposition may be followed by a line break and an
   indent in the source. In HTML that run collapses to one space anyway.

   Every page in the system runs its Russian copy through t() (or tt() for a
   copy structure). Copy itself is never edited: this file is the only thing
   allowed to touch a Russian string, and all it does is stop some spaces from
   breaking.
   ──────────────────────────────────────────────────────────────────────────── */

const SHORT = 'и|в|с|к|у|о|по|на|за|до|от|не';
const LETTER = 'A-Za-z0-9\\u0400-\\u04FF';
const RE_SHORT = new RegExp(`(?<![${LETTER}])(${SHORT})\\s+`, 'gi');

/** Insert U+00A0 after short prepositions and before em-dashes. Nothing else. */
export const t = (s: string): string =>
  s.replace(RE_SHORT, '$1\u00A0').replace(/(\S)\s+—/g, '$1\u00A0—');

/**
 * Applies t() through a copy structure (arrays, plain objects, strings).
 * It only ever touches strings, so href values, status keys and icon keys
 * (which contain no spaces) pass through byte-identical. Structures that are
 * NOT copy — e.g. an inline-SVG pictogram table — should not be passed here.
 */
export function tt<T>(v: T): T {
  if (typeof v === 'string') return t(v) as unknown as T;
  if (Array.isArray(v)) return v.map((x) => tt(x)) as unknown as T;
  if (v && typeof v === 'object') {
    return Object.fromEntries(
      Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, tt(x)]),
    ) as unknown as T;
  }
  return v;
}

/* Tags pass through untouched, and so does everything inside elements whose
   text is data rather than prose: scripts, styles, preformatted text and form
   fields. Only the text between tags is handed to t(). */
const HTML_SKIP =
  /(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<pre[\s\S]*?<\/pre>|<textarea[\s\S]*?<\/textarea>|<[^>]*>)/g;

/**
 * Applies t() to the text nodes of a rendered HTML fragment. BaseLayout runs
 * the whole page body through this, so page markup stays plain Russian text
 * and no page has to remember to call t() itself. The <head> (titles,
 * descriptions, JSON-LD) is not part of the body and is never touched.
 */
export const typoHtml = (html: string): string =>
  html
    .split(HTML_SKIP)
    .map((part, i) => (i % 2 ? part : t(part)))
    .join('');
