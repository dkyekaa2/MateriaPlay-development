import type { AnalyzedTopic, GenerationConfig, MaterialAnalysis } from "../../../../../shared/schemas/analysis";
import type { QuestionType, Terrain } from "../../../../../shared/schemas/enums";
import type { QuestionConfig } from "../../../../../shared/schemas/question";
import type {
  EnemyConfig,
  ItemConfig,
  NpcConfig,
  QuestConfig,
  RegionConfig,
  WorldConfig,
} from "../../../../../shared/schemas/world";
import { clip, hashString, seededRandom, shortTitle, shuffle, STOPWORDS, titleCase } from "./text";

/**
 * Deterministic world generator (DEMO MODE). Produces a WorldConfig from
 * the structured analysis using templates. Same input => same world.
 */

const TERRAINS: Terrain[] = ["meadow", "forest", "desert", "cave", "snow", "volcano", "castle"];
const SUFFIX: Record<Terrain, string> = {
  meadow: "Village",
  forest: "Woods",
  desert: "Dunes",
  cave: "Caverns",
  snow: "Peaks",
  volcano: "Crater",
  castle: "Citadel",
};
const SPRITES: EnemyConfig["sprite"][] = ["slime", "bat", "golem", "wisp"];
const NPC_NAMES = ["Elder Mira", "Sage Orrin", "Scholar Pell", "Keeper Lyra", "Professor Taln", "Archivist Wren", "Mentor Kael", "Oracle Sefa"];
const RESEARCHERS = ["Researcher Ivo", "Alchemist Nara", "Cartographer Joss", "Librarian Ula", "Inventor Bram", "Seeker Tova"];
const ENEMY_PREFIX = ["Confusion", "Misconception", "Forgetful", "Doubt", "Riddle", "Muddle"];
const ENEMY_KIND: Record<EnemyConfig["sprite"], string> = { slime: "Slime", bat: "Bat", golem: "Golem", wisp: "Wisp", dragon: "Wyrm" };

const DIFF_MULT = { EASY: 0.8, MEDIUM: 1, HARD: 1.25 } as const;

interface Ctx {
  rand: () => number;
  allTerms: string[];
  allWords: string[];
}

function keyWords(sentence: string): string[] {
  return (sentence.match(/[A-Za-z][A-Za-z-]{5,}/g) ?? []).filter((w) => !STOPWORDS.has(w.toLowerCase()));
}

function distractors(correct: string, pool: string[], ctx: Ctx, n = 3): string[] {
  const unique = Array.from(new Set(pool.filter((p) => p.toLowerCase() !== correct.toLowerCase())));
  return shuffle(unique, ctx.rand).slice(0, n);
}

function choice(prompt: string, correct: string, wrong: string[], ctx: Ctx) {
  const options = shuffle([correct, ...wrong], ctx.rand).map((o) => clip(o, 300));
  return { prompt: clip(prompt, 1000), payload: { options }, answer: { index: options.indexOf(clip(correct, 300)) } };
}

/** Builds candidate questions of a type from a topic. Returns [] if the topic cannot support it. */
function buildQuestions(type: QuestionType, topic: AnalyzedTopic, ctx: Ctx): Array<Omit<QuestionConfig, "key" | "difficulty">> {
  const out: Array<Omit<QuestionConfig, "key" | "difficulty">> = [];
  const termPool = ctx.allTerms;
  const reviewIfFewOptions = termPool.length < 3;
  switch (type) {
    case "MULTIPLE_CHOICE":
      for (const c of topic.concepts) {
        const wrong = distractors(c.term, termPool, ctx);
        if (wrong.length < 1) continue;
        out.push({
          type,
          ...choice(`Which term ${c.definition.replace(/[.]$/, "")}?`, c.term, wrong, ctx),
          explanation: clip(`${c.term} ${c.definition}`, 1500),
          sourceExcerpt: clip(`${c.term} ${c.definition}`, 1500),
          needsReview: reviewIfFewOptions,
        });
      }
      for (const f of topic.facts) {
        const words = keyWords(f);
        if (!words.length) continue;
        const target = words[Math.floor(ctx.rand() * words.length)];
        const wrong = distractors(target, ctx.allWords, ctx);
        if (wrong.length < 2) continue;
        out.push({
          type,
          ...choice(`Complete the statement from the material: "${f.replace(target, "____")}"`, target, wrong, ctx),
          explanation: clip(`The material states: "${f}"`, 1500),
          sourceExcerpt: f,
          needsReview: false,
        });
      }
      break;
    case "SCENARIO":
      for (const c of topic.concepts) {
        const wrong = distractors(c.term, termPool, ctx);
        if (wrong.length < 1) continue;
        out.push({
          type,
          ...choice(
            `A traveller in the region describes something that ${c.definition.replace(/^(is|are)\s+/i, "is ").replace(/[.]$/, "")}. Which concept are they talking about?`,
            c.term,
            wrong,
            ctx,
          ),
          explanation: clip(`${c.term} ${c.definition}`, 1500),
          sourceExcerpt: clip(`${c.term} ${c.definition}`, 1500),
          needsReview: true,
        });
      }
      break;
    case "TRUE_FALSE":
      topic.facts.forEach((f, i) => {
        const swapTerm = topic.concepts.find((c) => f.toLowerCase().includes(c.term.toLowerCase()));
        const replacement = swapTerm ? distractors(swapTerm.term, termPool, ctx, 1)[0] : undefined;
        if (i % 2 === 1 && swapTerm && replacement) {
          const falseStatement = f.replace(new RegExp(swapTerm.term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"), replacement);
          out.push({
            type,
            prompt: clip(`True or false: ${falseStatement}`, 1000),
            payload: {},
            answer: { value: false },
            explanation: clip(`False. The material says: "${f}"`, 1500),
            sourceExcerpt: f,
            needsReview: false,
          });
        } else {
          out.push({
            type,
            prompt: clip(`True or false: ${f}`, 1000),
            payload: {},
            answer: { value: true },
            explanation: clip(`True. This statement comes directly from the material.`, 1500),
            sourceExcerpt: f,
            needsReview: false,
          });
        }
      });
      break;
    case "FILL_BLANK":
      for (const c of topic.concepts) {
        out.push({
          type,
          prompt: clip(`____ ${c.definition}`, 1000),
          payload: { options: shuffle([c.term, ...distractors(c.term, termPool, ctx)], ctx.rand).map((o) => clip(o, 300)) },
          answer: { accepted: [clip(c.term, 120)] },
          explanation: clip(`${c.term} ${c.definition}`, 1500),
          sourceExcerpt: clip(`${c.term} ${c.definition}`, 1500),
          needsReview: false,
        });
      }
      for (const f of topic.facts) {
        const words = keyWords(f);
        if (!words.length) continue;
        const target = words.sort((a, b) => b.length - a.length)[0];
        const opts = [target, ...distractors(target, ctx.allWords, ctx)];
        out.push({
          type,
          prompt: clip(f.replace(target, "____"), 1000),
          payload: opts.length >= 2 ? { options: shuffle(opts, ctx.rand).map((o) => clip(o, 300)) } : {},
          answer: { accepted: [clip(target, 120)] },
          explanation: clip(`The material states: "${f}"`, 1500),
          sourceExcerpt: f,
          needsReview: false,
        });
      }
      break;
    case "MATCHING": {
      const pairs = topic.concepts.slice(0, 4);
      if (pairs.length >= 2) {
        const left = pairs.map((p) => clip(p.term, 200));
        const right = shuffle(pairs.map((p) => clip(p.definition, 300)), ctx.rand);
        out.push({
          type,
          prompt: clip(`Match each term from "${topic.title}" with its description.`, 1000),
          payload: { left, right },
          answer: { pairs: pairs.map((p) => right.indexOf(clip(p.definition, 300))) },
          explanation: clip(pairs.map((p) => `${p.term} ${p.definition}`).join(" "), 1500),
          sourceExcerpt: clip(pairs.map((p) => `${p.term} ${p.definition}`).join(" "), 1500),
          needsReview: false,
        });
      }
      break;
    }
    case "ORDERING": {
      const items = topic.facts.slice(0, 4).map((f) => clip(f, 200));
      if (items.length >= 3) {
        out.push({
          type,
          prompt: clip(`Arrange these statements about "${topic.title}" in the order they are presented in the material.`, 1000),
          payload: { items: shuffle(items, ctx.rand) },
          answer: { order: items },
          explanation: clip(`In the material the ideas are presented as: ${items.map((x, i) => `${i + 1}) ${x}`).join(" ")}`, 1500),
          sourceExcerpt: clip(items.join(" "), 1500),
          needsReview: true, // presentation order is not always a meaningful sequence
        });
      }
      break;
    }
  }
  return out;
}

function regionQuestions(topic: AnalyzedTopic, ri: number, cfg: GenerationConfig, ctx: Ctx): QuestionConfig[] {
  const buckets = cfg.questionTypes.map((t) => buildQuestions(t, topic, ctx));
  const picked: QuestionConfig[] = [];
  const seen = new Set<string>();
  let round = 0;
  while (picked.length < cfg.questionsPerRegion && buckets.some((b) => b.length > round)) {
    for (const b of buckets) {
      const q = b[round];
      if (!q || seen.has(q.prompt) || picked.length >= cfg.questionsPerRegion) continue;
      seen.add(q.prompt);
      picked.push({ ...q, key: `r${ri + 1}-q${picked.length + 1}`, difficulty: topic.difficulty === "HARD" || cfg.difficulty === "HARD" ? "HARD" : topic.difficulty } as QuestionConfig);
    }
    round++;
  }
  if (!picked.length) {
    picked.push({
      key: `r${ri + 1}-q1`,
      type: "TRUE_FALSE",
      prompt: clip(`True or false: ${topic.sourceExcerpt}`, 1000),
      payload: {},
      answer: { value: true },
      explanation: "This statement comes directly from the material.",
      sourceExcerpt: topic.sourceExcerpt,
      difficulty: "EASY",
      needsReview: true,
    });
  }
  return picked;
}

function greeting(audience: GenerationConfig["audience"], npc: string, region: string, topic: string): string {
  if (audience === "CHILDREN") return `Hi there, little hero! I'm ${npc}. Welcome to ${region}! Let's learn about ${topic} together!`;
  if (audience === "UNIVERSITY" || audience === "ADULTS")
    return `Welcome to ${region}, traveller. I am ${npc}. This land holds the knowledge of "${topic}". Study it well before you face what lurks here.`;
  return `Hey, adventurer! I'm ${npc}. You've reached ${region} — the land of ${topic}. Ready to uncover its secrets?`;
}

export function generateDemoWorld(analysis: MaterialAnalysis, cfg: GenerationConfig): WorldConfig {
  const rand = seededRandom(hashString(analysis.subject + analysis.overview));
  const topics = analysis.topics.slice(0, cfg.regionCount);
  const ctx: Ctx = {
    rand,
    allTerms: analysis.topics.flatMap((t) => t.concepts.map((c) => c.term)),
    allWords: Array.from(new Set(analysis.topics.flatMap((t) => t.facts.flatMap(keyWords)))).slice(0, 200),
  };
  if (ctx.allTerms.length < 3) ctx.allTerms = [...ctx.allTerms, ...analysis.topics.map((t) => shortTitle(t.title, 3))];
  const mult = DIFF_MULT[cfg.difficulty];
  const subject = clip(analysis.subject, 80);
  const worldName = cfg.worldName?.trim() || `The Realm of ${titleCase(shortTitle(subject, 4))}`;

  const items: ItemConfig[] = [
    { key: "quill-blade", name: "Quill Blade", description: "A pen sharpened into a blade. Knowledge cuts deeper.", type: "WEAPON", attackBonus: 3, defenseBonus: 0, intelligenceBonus: 0, healAmount: 0 },
    { key: "cloak-of-focus", name: "Cloak of Focus", description: "Softens the blows of confusion.", type: "ARMOR", attackBonus: 0, defenseBonus: 3, intelligenceBonus: 0, healAmount: 0 },
    { key: "lens-of-insight", name: "Lens of Insight", description: "Helps you see the structure of ideas.", type: "ACCESSORY", attackBonus: 0, defenseBonus: 0, intelligenceBonus: 2, healAmount: 0 },
    { key: "healing-tonic", name: "Healing Tonic", description: "Restores 40 HP.", type: "CONSUMABLE", attackBonus: 0, defenseBonus: 0, intelligenceBonus: 0, healAmount: 40 },
    { key: "relic", name: clip(`Relic of ${shortTitle(subject, 3)}`, 120), description: "Proof that you mastered this realm.", type: "COLLECTIBLE", attackBonus: 0, defenseBonus: 0, intelligenceBonus: 0, healAmount: 0 },
  ];
  const rewardRotation = ["healing-tonic", "quill-blade", "cloak-of-focus", "lens-of-insight"];

  const regions: RegionConfig[] = topics.map((topic, ri) => {
    const terrain = TERRAINS[ri % TERRAINS.length];
    const regionName = clip(`${titleCase(shortTitle(topic.title, 3))} ${SUFFIX[terrain]}`, 160);
    const prefix = `r${ri + 1}`;
    const guideName = NPC_NAMES[ri % NPC_NAMES.length];
    const researcherName = RESEARCHERS[ri % RESEARCHERS.length];
    const questions = regionQuestions(topic, ri, cfg, ctx);

    const lessonSources = [
      ...topic.concepts.map((c) => ({ text: `${c.term} ${c.definition}`, sourceExcerpt: `${c.term} ${c.definition}` })),
      ...topic.facts.map((f) => ({ text: f, sourceExcerpt: f })),
    ].slice(0, 4);
    const lessons = (lessonSources.length ? lessonSources : [{ text: topic.explanation, sourceExcerpt: topic.sourceExcerpt }]).map((l) => ({
      text: clip(l.text, 900),
      sourceExcerpt: clip(l.sourceExcerpt, 1500),
    }));

    const npcs: NpcConfig[] = [
      {
        key: `${prefix}-guide`,
        name: guideName,
        role: ri === 0 ? "GUIDE" : "TEACHER",
        dialogue: {
          greeting: clip(greeting(cfg.audience, guideName, regionName, topic.title), 600),
          lessons,
          farewell: "Remember what you've learned — it is your strongest weapon.",
        },
        hint: clip(topic.concepts[0] ? `Remember: ${topic.concepts[0].term} ${topic.concepts[0].definition}` : topic.explanation, 600),
      },
      {
        key: `${prefix}-researcher`,
        name: researcherName,
        role: "RESEARCHER",
        dialogue: {
          greeting: clip(`Ah, a visitor! I'm ${researcherName}. I study ${topic.title} here.`, 600),
          lessons: [{ text: clip(topic.explanation, 900), sourceExcerpt: clip(topic.sourceExcerpt, 1500) }],
          farewell: "Come back if you want to test your knowledge.",
        },
        hint: clip(topic.objectives[0] ?? topic.description, 600),
      },
    ];

    const landmarkFacts = [...topic.facts, topic.sourceExcerpt].slice(0, 2);
    const landmarks = landmarkFacts.map((fact, li) => ({
      key: `${prefix}-lm${li + 1}`,
      name: clip(li === 0 ? `Stone of ${titleCase(shortTitle(topic.title, 3))}` : `${titleCase(shortTitle(topic.title, 2))} Archive`, 120),
      description: "An ancient marker inscribed with knowledge.",
      fact: clip(fact, 800),
    }));

    const sprite = SPRITES[ri % SPRITES.length];
    const enemyName = clip(`${ENEMY_PREFIX[ri % ENEMY_PREFIX.length]} ${ENEMY_KIND[sprite]}`, 120);
    const enemies: EnemyConfig[] = [
      {
        key: `${prefix}-enemy`,
        name: enemyName,
        description: clip(`A creature born from misunderstandings about ${topic.title}. Only correct knowledge can defeat it.`, 800),
        level: ri + 1,
        hp: Math.round((50 + ri * 15) * mult),
        attack: Math.round((7 + ri * 2) * mult),
        isBoss: false,
        questionKeys: questions.map((q) => q.key),
        rewardExp: 40 + ri * 15,
        rewardGold: 10 + ri * 5,
        rewardItemKey: null,
        sprite,
      },
    ];

    const isLast = ri === topics.length - 1;
    const mainObjectives: QuestConfig["objectives"] = [
      { id: "talk", kind: "TALK", npcKey: `${prefix}-guide`, label: `Speak with ${guideName}` },
      { id: "defeat", kind: "DEFEAT", enemyKey: `${prefix}-enemy`, label: `Defeat the ${enemyName}` },
    ];
    const quests: QuestConfig[] = [
      {
        key: `${prefix}-main`,
        type: "MAIN",
        title: clip(`The Trial of ${titleCase(shortTitle(topic.title, 4))}`, 160),
        description: clip(`${guideName} needs your help. Learn about ${topic.title} and drive away the ${enemyName}.`, 1200),
        learningObjective: clip(topic.objectives[0] ?? `Understand ${topic.title}`, 600),
        giverNpcKey: `${prefix}-guide`,
        objectives: mainObjectives,
        rewardExp: 60 + ri * 20,
        rewardGold: 20 + ri * 5,
        rewardItemKey: rewardRotation[ri % rewardRotation.length],
      },
      {
        key: `${prefix}-explore`,
        type: "EXPLORATION",
        title: clip(`Secrets of ${regionName}`, 160),
        description: "Find the inscribed markers hidden in this region and read their knowledge.",
        learningObjective: clip(topic.objectives[1] ?? `Recall facts about ${topic.title}`, 600),
        giverNpcKey: `${prefix}-researcher`,
        objectives: landmarks.map((l, i) => ({ id: `lm${i + 1}`, kind: "DISCOVER" as const, landmarkKey: l.key, label: `Discover ${l.name}` })),
        rewardExp: 30,
        rewardGold: 10,
        rewardItemKey: null,
      },
    ];
    const challengeQs = questions.filter((q) => q.type !== "ORDERING" && q.type !== "MATCHING").slice(0, 2);
    if (challengeQs.length) {
      quests.push({
        key: `${prefix}-challenge`,
        type: ri % 2 === 0 ? "CHALLENGE" : "SIDE",
        title: clip(ri % 2 === 0 ? `${researcherName}'s Challenge` : `A Favor for ${researcherName}`, 160),
        description: clip(`${researcherName} wants to see if you truly understand ${topic.title}. Answer their questions correctly.`, 1200),
        learningObjective: clip(topic.objectives[0] ?? `Apply knowledge of ${topic.title}`, 600),
        giverNpcKey: `${prefix}-researcher`,
        objectives: [{ id: "answer", kind: "ANSWER", questionKeys: challengeQs.map((q) => q.key), label: `Answer ${challengeQs.length} questions correctly` }],
        rewardExp: 40,
        rewardGold: 15,
        rewardItemKey: null,
      });
    }

    if (isLast && cfg.includeBoss) {
      enemies.push({
        key: "boss",
        name: clip(`Guardian of Forgotten ${titleCase(shortTitle(subject, 3))}`, 120),
        description: "The final guardian. It tests everything you have learned across the realm.",
        level: topics.length + 3,
        hp: Math.round((120 + topics.length * 30) * mult),
        attack: Math.round((12 + topics.length * 2) * mult),
        isBoss: true,
        questionKeys: [], // filled after all regions are built
        rewardExp: 200,
        rewardGold: 100,
        rewardItemKey: "relic",
        sprite: "dragon",
      });
      quests[0].objectives.push({ id: "boss", kind: "DEFEAT", enemyKey: "boss", label: "Defeat the Guardian" });
    }

    return {
      key: `region-${ri + 1}`,
      name: regionName,
      description: clip(topic.description, 1200),
      topicTitle: clip(topic.title, 200),
      terrain,
      landmarks,
      npcs,
      questions,
      quests,
      enemies,
    };
  });

  // Boss questions span all regions.
  const boss = regions.at(-1)?.enemies.find((e) => e.isBoss);
  if (boss) {
    const pool = regions.flatMap((r) => r.questions.map((q) => q.key));
    boss.questionKeys = shuffle(pool, rand).slice(0, 12);
  }

  const n = regions.length;
  return {
    name: clip(worldName, 160),
    description: clip(`An RPG world built from "${subject}". ${analysis.overview}`, 1500),
    subject,
    theme: cfg.theme,
    audience: cfg.audience,
    difficulty: cfg.difficulty,
    story: {
      intro: clip(
        `Long ago, the knowledge of ${subject} kept ${worldName} in balance. But a fog of confusion has spread across its ${n} land${n > 1 ? "s" : ""}, and creatures of misunderstanding now roam free. You, a young adventurer, have been summoned to restore what was lost.`,
        3000,
      ),
      goal: clip(`Travel through ${regions.map((r) => r.name).join(", ")}. Learn from the guides, uncover the ancient markers, and defeat the creatures of confusion${cfg.includeBoss ? " — then face the final Guardian" : ""}.`, 1500),
      ending: clip(`With every lesson learned, the fog lifts. ${worldName} shines once more, and your name is written among its scholars.`, 2000),
    },
    regions,
    items,
  };
}
