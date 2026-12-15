import type { MaterialAnalysis } from "../../../../shared/schemas/analysis";

type Rec = Record<string, unknown>;

function asRec(v: unknown): Rec | null {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Rec) : null;
}

/**
 * Normalizes minor structural omissions from lighter LLMs (e.g. flash-lite models)
 * before strict Zod validation runs, without inventing educational facts.
 */
export function normalizeWorldJson(raw: unknown, analysis: MaterialAnalysis): unknown {
  const root = asRec(raw);
  if (!root || !Array.isArray(root.regions)) return raw;

  root.regions = root.regions.map((regRaw, rIdx) => {
    const reg = asRec(regRaw);
    if (!reg) return regRaw;
    const topic = analysis.topics[rIdx] ?? analysis.topics[0];
    const fallbackText = topic?.explanation || String(reg.description || "Study this topic carefully.");
    const fallbackExcerpt = topic?.sourceExcerpt || "";

    if (Array.isArray(reg.npcs)) {
      reg.npcs = reg.npcs.map((npcRaw) => {
        const npc = asRec(npcRaw);
        if (!npc) return npcRaw;
        const name = String(npc.name || "Mentor");
        const dlg = npc.dialogue;

        if (typeof dlg === "string") {
          npc.dialogue = {
            greeting: dlg.slice(0, 600),
            lessons: [{ text: fallbackText.slice(0, 900), sourceExcerpt: fallbackExcerpt.slice(0, 1500) }],
            farewell: "May knowledge guide your path!",
          };
        } else {
          const d = asRec(dlg) ?? {};
          const rawLessons = Array.isArray(d.lessons)
            ? d.lessons
            : Array.isArray(d.lines)
              ? d.lines
              : [];

          const lessons = rawLessons
            .map((item) => {
              if (typeof item === "string") {
                return { text: item.slice(0, 900), sourceExcerpt: fallbackExcerpt.slice(0, 1500) };
              }
              const obj = asRec(item);
              if (!obj || typeof obj.text !== "string" || !obj.text.trim()) return null;
              return {
                text: obj.text.slice(0, 900),
                sourceExcerpt: typeof obj.sourceExcerpt === "string" ? obj.sourceExcerpt.slice(0, 1500) : fallbackExcerpt.slice(0, 1500),
              };
            })
            .filter((x): x is { text: string; sourceExcerpt: string } => Boolean(x))
            .slice(0, 6);

          npc.dialogue = {
            greeting:
              typeof d.greeting === "string" && d.greeting.trim()
                ? d.greeting.slice(0, 600)
                : `Welcome! I am ${name}. Let's explore ${String(reg.topicTitle || "this region")}.`.slice(0, 600),
            lessons: lessons.length
              ? lessons
              : [{ text: fallbackText.slice(0, 900), sourceExcerpt: fallbackExcerpt.slice(0, 1500) }],
            farewell:
              typeof d.farewell === "string" && d.farewell.trim()
                ? d.farewell.slice(0, 300)
                : "Remember what you've learned!",
          };
        }

        if (typeof npc.hint !== "string" || !npc.hint.trim()) {
          npc.hint = fallbackText.slice(0, 600);
        }
        return npc;
      });
    }

    return reg;
  });

  return root;
}
