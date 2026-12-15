/** Deterministic text utilities used by the demo (non-AI) pipeline. */

export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Seeded PRNG (mulberry32) so demo output is reproducible for the same input. */
export function seededRandom(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(arr: T[], rand: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function clip(s: string, max: number): string {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length <= max ? t : t.slice(0, max - 1).trimEnd() + "…";
}

export function splitSentences(text: string): string[] {
  return text
    .replace(/\n+/g, " ")
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"'(])/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 25 && s.length <= 450 && /[a-zA-Z]{3}/.test(s));
}

export const STOPWORDS = new Set(
  "the a an and or but of to in on at for with from by as is are was were be been being this that these those it its into than then there their they them which who whom whose what when where why how also such can may might will would should could not no yes very more most other some any each many much our your his her we you i".split(
    " ",
  ),
);

export function titleCase(s: string): string {
  return s.replace(/\w\S*/g, (w) => (w.length > 3 || w === s.split(" ")[0] ? w[0].toUpperCase() + w.slice(1) : w));
}

export function shortTitle(s: string, words = 3): string {
  return s
    .replace(/^[\d.\s)#-]+/, "")
    .split(/\s+/)
    .slice(0, words)
    .join(" ")
    .replace(/[:;,.]$/, "");
}
