import type { WorldConfig } from "../../../../shared/schemas/world";

/**
 * STEP 4 — Knowledge validation. A question is considered grounded when its
 * source excerpt can be located in the original material (fuzzy word overlap).
 * Ungrounded questions are flagged `needsReview` for the creator.
 */
function words(s: string): string[] {
  return (s.toLowerCase().match(/[a-z0-9]{4,}/g) ?? []).slice(0, 80);
}

export function isGrounded(excerpt: string, materialWordSet: Set<string>): boolean {
  const w = words(excerpt);
  if (w.length < 3) return false;
  const hits = w.filter((x) => materialWordSet.has(x)).length;
  return hits / w.length >= 0.7;
}

export function applyGrounding(config: WorldConfig, materialText: string, insufficient: boolean): { config: WorldConfig; flagged: number } {
  const set = new Set(words(materialText.slice(0, 400_000)).concat(materialText.toLowerCase().match(/[a-z0-9]{4,}/g) ?? []));
  let flagged = 0;
  for (const region of config.regions) {
    for (const q of region.questions) {
      const grounded = isGrounded(q.sourceExcerpt || q.explanation, set);
      if (!grounded || insufficient) {
        if (!q.needsReview) flagged++;
        q.needsReview = true;
      }
    }
  }
  return { config, flagged };
}
