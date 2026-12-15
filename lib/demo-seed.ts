import type { WorldConfig } from "@/shared/schemas/world";

export const DEMO_ACHIEVEMENTS = [
  { id: "ach-first-victory", key: "first-victory", name: "First Knowledge Victory", description: "Defeated your first enemy in a knowledge battle.", icon: "sword" },
  { id: "ach-first-quest", key: "first-quest", name: "Quest Initiate", description: "Completed your first educational quest.", icon: "scroll" },
  { id: "ach-curious-explorer", key: "curious-explorer", name: "Curious Explorer", description: "Discovered 3 knowledge landmarks across the world.", icon: "compass" },
  { id: "ach-flawless", key: "flawless", name: "Flawless Scholar", description: "Won a knowledge battle without a single wrong answer.", icon: "sparkles" },
  { id: "ach-boss-slayer", key: "boss-slayer", name: "Guardian Conqueror", description: "Defeated a world's final boss.", icon: "crown" },
  { id: "ach-world-conqueror", key: "world-conqueror", name: "Realm Restorer", description: "Completed every main quest in an RPG world.", icon: "trophy" },
  { id: "ach-level-5", key: "level-5", name: "Knowledge Explorer", description: "Reached Character Level 5.", icon: "star" },
  { id: "ach-level-10", key: "level-10", name: "Scholar Knight", description: "Reached Character Level 10.", icon: "shield" },
];

export const DIGESTIVE_TEXT = `# Human Digestive System

## Oral Cavity and Mechanical Digestion
Digestion is the biological process by which complex food molecules are broken down into absorbable nutrients. Digestion begins in the oral cavity (mouth), where teeth perform mastication to mechanically grind food into smaller particles with greater surface area.
Salivary amylase is an enzyme secreted by the salivary glands that initiates the chemical breakdown of starch into maltose. Saliva also moistens food so the tongue can shape it into a soft mass called a bolus for safe swallowing.

## Pharynx and Esophagus Transport
The epiglottis is a flap of cartilage that folds over the trachea during swallowing to prevent food from entering the respiratory tract. From the pharynx, the food bolus enters the esophagus, a muscular tube approximately 25 centimeters long connecting the throat to the stomach.
Peristalsis refers to rhythmic, wave-like contractions of smooth muscle that propel the bolus down the esophagus even against gravity. At the base of the esophagus, the lower esophageal sphincter relaxes to let food enter the stomach and closes to prevent acid reflux.

## The Stomach and Gastric Chemistry
The stomach is a J-shaped muscular organ that churns food and mixes it with acidic gastric juice. Parietal cells in the stomach lining secrete hydrochloric acid, creating a strongly acidic environment (pH 1.5 to 3.5) that kills ingested microbes and unfolds proteins.
Pepsin is the primary gastric protease enzyme that cleaves long protein chains into smaller peptides in acidic conditions. Mucus secreted by goblet cells coats the stomach wall so the organ does not digest itself, transforming the bolus into semi-liquid chyme.

## Small Intestine, Accessory Organs, and Absorption
The small intestine is the principal site of chemical digestion and nutrient absorption, divided into the duodenum, jejunum, and ileum. In the duodenum, bile produced by the liver and stored in the gallbladder emulsifies large fat droplets into tiny micelles, while pancreatic enzymes digest carbohydrates, proteins, and lipids.
Villi are finger-like projections lining the intestinal wall that dramatically increase surface area for absorbing amino acids, monosaccharides, and fatty acids into the bloodstream and lymph. Finally, the large intestine (colon) absorbs remaining water and electrolytes while beneficial gut microbiota ferment indigestible fiber.`;

export const DIGESTIVE_WORLD_CONFIG: WorldConfig = {
  name: "The Kingdom of Vitalia: Digestive Odyssey",
  description:
    "Journey through the living realms of the human digestive tract! Restore enzymatic harmony from Mouth Village to Intestinal Valley in this DEMO MODE RPG world.",
  subject: "Human Digestive System",
  theme: "fantasy",
  audience: "TEENAGERS",
  difficulty: "MEDIUM",
  story: {
    intro:
      "Across the Kingdom of Vitalia, a creeping malaise has stalled the Great Nutrient Flow. Enzymes have fallen dormant, pathways are blocked, and creatures of biological confusion roam the four provinces. As a newly sworn Scholar Adventurer, you must travel from Mouth Village to Intestinal Valley to restore balance.",
    goal:
      "Master the science of each digestive organ by consulting its Guardians, reading the anatomical tablets, completing field challenges, and defeating the monsters of misconception — culminating in the Dyspepsia Wyrm.",
    ending:
      "With the Dyspepsia Wyrm defeated, enzymes awaken and nutrients flow freely once more across Vitalia. You have mastered the journey from mastication to absorption!",
  },
  items: [
    {
      key: "amylase-wand",
      name: "Wand of Amylase",
      description: "Catalyzes clarity during knowledge battles (+3 Attack, +1 Intelligence).",
      type: "WEAPON",
      attackBonus: 3,
      defenseBonus: 0,
      intelligenceBonus: 1,
      healAmount: 0,
    },
    {
      key: "mucus-aegis",
      name: "Mucus Aegis Cloak",
      description: "Protective lining inspired by the stomach wall (+3 Defense).",
      type: "ARMOR",
      attackBonus: 0,
      defenseBonus: 3,
      intelligenceBonus: 0,
      healAmount: 0,
    },
    {
      key: "villi-charm",
      name: "Charm of Villi",
      description: "Expands your surface area for absorbing insights (+2 Intelligence).",
      type: "ACCESSORY",
      attackBonus: 0,
      defenseBonus: 0,
      intelligenceBonus: 2,
      healAmount: 0,
    },
    {
      key: "electrolyte-elixir",
      name: "Electrolyte Elixir",
      description: "Restores 45 HP and refreshes mental focus.",
      type: "CONSUMABLE",
      attackBonus: 0,
      defenseBonus: 0,
      intelligenceBonus: 0,
      healAmount: 45,
    },
    {
      key: "vitalia-crest",
      name: "Crest of Vitalia",
      description: "Awarded to scholars who conquered the Digestive Odyssey.",
      type: "COLLECTIBLE",
      attackBonus: 0,
      defenseBonus: 0,
      intelligenceBonus: 0,
      healAmount: 0,
    },
  ],
  regions: [
    {
      key: "mouth-village",
      name: "Mouth Village",
      description: "The bustling gateway of Vitalia where mechanical grinding and salivary chemistry begin every journey.",
      topicTitle: "Oral Cavity and Mechanical Digestion",
      terrain: "meadow",
      landmarks: [
        {
          key: "molar-mill",
          name: "The Molar Millstone",
          description: "Towering twin stones demonstrating mechanical breakdown.",
          fact: "Teeth perform mastication to mechanically grind food into smaller particles with greater surface area for enzymes.",
        },
        {
          key: "saliva-well",
          name: "Fountain of Amylase",
          description: "A warm spring rich in starch-splitting enzymes.",
          fact: "Salivary amylase secreted by salivary glands initiates the chemical breakdown of starch into maltose and helps form a bolus.",
        },
      ],
      npcs: [
        {
          key: "elder-mira",
          name: "Elder Mira of the Gate",
          role: "GUIDE",
          dialogue: {
            greeting:
              "Welcome to Mouth Village, young scholar! Every feast that enters Vitalia starts its transformation right here.",
            lessons: [
              {
                text: "Mechanical digestion comes first: our teeth perform mastication, grinding food into smaller pieces so enzymes have far more surface area to work on.",
                sourceExcerpt: "teeth perform mastication to mechanically grind food into smaller particles with greater surface area.",
              },
              {
                text: "At the same time, salivary glands release salivary amylase, an enzyme that chemically breaks starch down into maltose while the tongue shapes a soft bolus.",
                sourceExcerpt:
                  "Salivary amylase is an enzyme secreted by the salivary glands that initiates the chemical breakdown of starch into maltose.",
              },
            ],
            farewell: "Inspect the Molar Millstone and clear out the Starch Slime blocking the eastern bridge!",
          },
          hint: "Salivary amylase targets starch (converting it to maltose), while mastication increases surface area.",
        },
        {
          key: "scholar-pell",
          name: "Apothecary Pell",
          role: "RESEARCHER",
          dialogue: {
            greeting: "Care to test your grasp of oral digestion before heading deeper into Vitalia?",
            lessons: [
              {
                text: "Never confuse mechanical and chemical digestion: chewing changes particle size, whereas amylase changes molecular bonds, and saliva binds food into a bolus.",
                sourceExcerpt: "Saliva also moistens food so the tongue can shape it into a soft mass called a bolus for safe swallowing.",
              },
            ],
            farewell: "Take my challenge quest in your Quest Log whenever you feel ready!",
          },
          hint: "A bolus is the moistened ball of chewed food prepared for swallowing.",
        },
      ],
      questions: [
        {
          key: "m-q1",
          type: "MULTIPLE_CHOICE",
          prompt: "Which enzyme in the oral cavity begins the chemical breakdown of starch into maltose?",
          payload: { options: ["Salivary amylase", "Pepsin", "Bile salts", "Hydrochloric acid"] },
          answer: { index: 0 },
          explanation: "Salivary amylase is secreted by the salivary glands in the mouth and breaks starch into maltose.",
          sourceExcerpt:
            "Salivary amylase is an enzyme secreted by the salivary glands that initiates the chemical breakdown of starch into maltose.",
          difficulty: "EASY",
          needsReview: false,
        },
        {
          key: "m-q2",
          type: "TRUE_FALSE",
          prompt: "True or false: Mastication mechanically grinds food to increase surface area for enzymatic action.",
          payload: {},
          answer: { value: true },
          explanation: "Chewing (mastication) breaks food into smaller pieces, giving digestive enzymes much greater surface area.",
          sourceExcerpt: "teeth perform mastication to mechanically grind food into smaller particles with greater surface area.",
          difficulty: "EASY",
          needsReview: false,
        },
        {
          key: "m-q3",
          type: "FILL_BLANK",
          prompt: "Saliva moistens chewed food so the tongue can shape it into a soft mass called a ____ for swallowing.",
          payload: { options: ["bolus", "chyme", "villus", "micelle"] },
          answer: { accepted: ["bolus"] },
          explanation: "In the mouth, food mixed with saliva is shaped into a bolus before entering the pharynx and esophagus.",
          sourceExcerpt: "Saliva also moistens food so the tongue can shape it into a soft mass called a bolus for safe swallowing.",
          difficulty: "MEDIUM",
          needsReview: false,
        },
      ],
      quests: [
        {
          key: "mouth-main",
          type: "MAIN",
          title: "Awakening the First Gate",
          description: "Consult Elder Mira to learn how digestion begins, then defeat the Starch Slime guarding the road onward.",
          learningObjective: "Distinguish mechanical mastication and salivary amylase digestion in the oral cavity.",
          giverNpcKey: "elder-mira",
          objectives: [
            { id: "talk-mira", kind: "TALK", npcKey: "elder-mira", label: "Speak with Elder Mira" },
            { id: "defeat-slime", kind: "DEFEAT", enemyKey: "starch-slime", label: "Defeat the Starch Slime" },
          ],
          rewardExp: 70,
          rewardGold: 25,
          rewardItemKey: "amylase-wand",
        },
        {
          key: "mouth-explore",
          type: "EXPLORATION",
          title: "Landmarks of Mouth Village",
          description: "Inspect both anatomical monuments in Mouth Village to record their inscriptions.",
          learningObjective: "Identify the roles of teeth and saliva in preparing a food bolus.",
          giverNpcKey: "elder-mira",
          objectives: [
            { id: "lm-1", kind: "DISCOVER", landmarkKey: "molar-mill", label: "Inspect the Molar Millstone" },
            { id: "lm-2", kind: "DISCOVER", landmarkKey: "saliva-well", label: "Inspect the Fountain of Amylase" },
          ],
          rewardExp: 35,
          rewardGold: 15,
          rewardItemKey: "electrolyte-elixir",
        },
        {
          key: "mouth-challenge",
          type: "CHALLENGE",
          title: "Pell's Oral Chemistry Quiz",
          description: "Prove to Apothecary Pell that you know how starch breakdown and bolus formation work.",
          learningObjective: "Recall the substrate of salivary amylase and the definition of a bolus.",
          giverNpcKey: "scholar-pell",
          objectives: [
            { id: "ans-mouth", kind: "ANSWER", questionKeys: ["m-q1", "m-q3"], label: "Answer Pell's 2 oral digestion challenges" },
          ],
          rewardExp: 45,
          rewardGold: 15,
          rewardItemKey: null,
        },
      ],
      enemies: [
        {
          key: "starch-slime",
          name: "Unchewed Starch Slime",
          description: "A sticky mass of complex carbohydrates that dissolves only when met with accurate oral-digestion knowledge.",
          level: 1,
          hp: 55,
          attack: 8,
          isBoss: false,
          questionKeys: ["m-q1", "m-q2", "m-q3"],
          rewardExp: 45,
          rewardGold: 15,
          rewardItemKey: null,
          sprite: "slime",
        },
      ],
    },
    {
      key: "esophagus-passage",
      name: "Esophagus Passage",
      description: "A rhythmic canyon of muscular walls that carries travelers safely past the airway and down toward the stomach.",
      topicTitle: "Pharynx and Esophagus Transport",
      terrain: "forest",
      landmarks: [
        {
          key: "epiglottis-gate",
          name: "Epiglottis Drawbridge",
          description: "A cartilage gate shielding the windpipe.",
          fact: "The epiglottis folds over the trachea during swallowing so food enters the esophagus instead of the respiratory tract.",
        },
      ],
      npcs: [
        {
          key: "warden-kael",
          name: "Warden Kael",
          role: "TEACHER",
          dialogue: {
            greeting: "Watch your footing! The walls of Esophagus Passage move in coordinated muscular waves.",
            lessons: [
              {
                text: "When you swallow, the epiglottis folds over the trachea to protect your airway, guiding the bolus into the 25-centimeter esophagus.",
                sourceExcerpt:
                  "The epiglottis is a flap of cartilage that folds over the trachea during swallowing to prevent food from entering the respiratory tract.",
              },
              {
                text: "Peristalsis — wave-like smooth muscle contractions — pushes food forward even against gravity until the lower esophageal sphincter opens into the stomach.",
                sourceExcerpt:
                  "Peristalsis refers to rhythmic, wave-like contractions of smooth muscle that propel the bolus down the esophagus even against gravity.",
              },
            ],
            farewell: "Clear the Reflux Bat ahead so travelers can descend to Stomach Dungeon!",
          },
          hint: "Peristalsis propels the bolus via wave-like muscle contractions; the lower esophageal sphincter prevents acid reflux.",
        },
      ],
      questions: [
        {
          key: "e-q1",
          type: "MULTIPLE_CHOICE",
          prompt: "What structure folds over the trachea during swallowing to keep food out of the respiratory tract?",
          payload: { options: ["Epiglottis", "Gallbladder", "Parietal cell", "Ileum"] },
          answer: { index: 0 },
          explanation: "The epiglottis is a cartilage flap that closes over the trachea during swallowing.",
          sourceExcerpt:
            "The epiglottis is a flap of cartilage that folds over the trachea during swallowing to prevent food from entering the respiratory tract.",
          difficulty: "EASY",
          needsReview: false,
        },
        {
          key: "e-q2",
          type: "SCENARIO",
          prompt: "An astronaut eating in microgravity can still swallow food to their stomach. Which mechanism explains this?",
          payload: {
            options: [
              "Peristalsis — rhythmic smooth-muscle contractions propel the bolus independently of gravity",
              "Gravity alone pulls the bolus through a rigid tube",
              "Bile emulsifies the bolus inside the pharynx",
              "Villi pull the bolus downward",
            ],
          },
          answer: { index: 0 },
          explanation: "Peristalsis consists of coordinated smooth-muscle waves that move the bolus even against gravity.",
          sourceExcerpt:
            "Peristalsis refers to rhythmic, wave-like contractions of smooth muscle that propel the bolus down the esophagus even against gravity.",
          difficulty: "MEDIUM",
          needsReview: false,
        },
        {
          key: "e-q3",
          type: "TRUE_FALSE",
          prompt: "True or false: The lower esophageal sphincter closes after food passes to help prevent stomach acid reflux.",
          payload: {},
          answer: { value: true },
          explanation: "The lower esophageal sphincter relaxes to admit food to the stomach and closes to prevent acid reflux.",
          sourceExcerpt:
            "At the base of the esophagus, the lower esophageal sphincter relaxes to let food enter the stomach and closes to prevent acid reflux.",
          difficulty: "EASY",
          needsReview: false,
        },
      ],
      quests: [
        {
          key: "esophagus-main",
          type: "MAIN",
          title: "Waves of the Passage",
          description: "Learn about swallowing and peristalsis from Warden Kael, then drive off the Reflux Bat.",
          learningObjective: "Explain how the epiglottis, peristalsis, and lower esophageal sphincter coordinate safe food transport.",
          giverNpcKey: "warden-kael",
          objectives: [
            { id: "talk-kael", kind: "TALK", npcKey: "warden-kael", label: "Speak with Warden Kael" },
            { id: "defeat-bat", kind: "DEFEAT", enemyKey: "reflux-bat", label: "Defeat the Reflux Bat" },
          ],
          rewardExp: 85,
          rewardGold: 30,
          rewardItemKey: "mucus-aegis",
        },
        {
          key: "esophagus-side",
          type: "SIDE",
          title: "Guard of the Windpipe",
          description: "Inspect the Epiglottis Drawbridge to document how choking is prevented.",
          learningObjective: "Describe the protective role of the epiglottis.",
          giverNpcKey: "warden-kael",
          objectives: [
            { id: "lm-epi", kind: "DISCOVER", landmarkKey: "epiglottis-gate", label: "Inspect the Epiglottis Drawbridge" },
          ],
          rewardExp: 35,
          rewardGold: 15,
          rewardItemKey: null,
        },
      ],
      enemies: [
        {
          key: "reflux-bat",
          name: "Reflux Bat",
          description: "A swooping pest that thrives whenever travelers forget how sphincters and peristalsis work.",
          level: 2,
          hp: 70,
          attack: 10,
          isBoss: false,
          questionKeys: ["e-q1", "e-q2", "e-q3"],
          rewardExp: 55,
          rewardGold: 20,
          rewardItemKey: null,
          sprite: "bat",
        },
      ],
    },
    {
      key: "stomach-dungeon",
      name: "Stomach Dungeon",
      description: "A churning subterranean cavern of acidic pools, protein-cleaving enzymes, and protective mucus shields.",
      topicTitle: "The Stomach and Gastric Chemistry",
      terrain: "cave",
      landmarks: [
        {
          key: "acid-cauldron",
          name: "Parietal Cauldron",
          description: "Bubbling springs of hydrochloric acid.",
          fact: "Parietal cells secrete hydrochloric acid (pH 1.5 to 3.5) that kills microbes and unfolds proteins for pepsin.",
        },
      ],
      npcs: [
        {
          key: "alchemist-nara",
          name: "Alchemist Nara",
          role: "TEACHER",
          dialogue: {
            greeting: "Mind the acid pools! Without our mucus barrier, Stomach Dungeon would dissolve its own walls.",
            lessons: [
              {
                text: "Parietal cells release hydrochloric acid (pH 1.5–3.5), killing microbes and unfolding proteins so the protease enzyme pepsin can cleave them into peptides.",
                sourceExcerpt:
                  "Parietal cells in the stomach lining secrete hydrochloric acid, creating a strongly acidic environment (pH 1.5 to 3.5) that kills ingested microbes and unfolds proteins.",
              },
              {
                text: "Goblet cells coat the stomach lining in protective mucus, while muscular churning turns the bolus into semi-liquid chyme.",
                sourceExcerpt:
                  "Mucus secreted by goblet cells coats the stomach wall so the organ does not digest itself, transforming the bolus into semi-liquid chyme.",
              },
            ],
            farewell: "Shatter the Peptide Golem to unlock the road to Intestinal Valley!",
          },
          hint: "Hydrochloric acid comes from parietal cells, pepsin digests proteins, mucus protects the wall, and the output is chyme.",
        },
      ],
      questions: [
        {
          key: "s-q1",
          type: "MATCHING",
          prompt: "Match each gastric component with its biological role in the stomach.",
          payload: {
            left: ["Hydrochloric acid", "Pepsin", "Mucus"],
            right: [
              "Creates pH 1.5–3.5 to kill microbes and unfold proteins",
              "Cleaves long protein chains into smaller peptides",
              "Coats the stomach wall to prevent self-digestion",
            ],
          },
          answer: { pairs: [0, 1, 2] },
          explanation: "HCl acidifies and denatures proteins, pepsin cleaves proteins into peptides, and mucus protects the stomach lining.",
          sourceExcerpt:
            "Pepsin is the primary gastric protease enzyme that cleaves long protein chains into smaller peptides in acidic conditions.",
          difficulty: "MEDIUM",
          needsReview: false,
        },
        {
          key: "s-q2",
          type: "FILL_BLANK",
          prompt: "After churning with acidic gastric juice, the food bolus is transformed into a semi-liquid mixture called ____.",
          payload: { options: ["chyme", "bolus", "bile", "maltose"] },
          answer: { accepted: ["chyme"] },
          explanation: "The stomach churns food with gastric juice to produce semi-liquid chyme before releasing it to the duodenum.",
          sourceExcerpt: "transforming the bolus into semi-liquid chyme.",
          difficulty: "MEDIUM",
          needsReview: false,
        },
        {
          key: "s-q3",
          type: "MULTIPLE_CHOICE",
          prompt: "Which nutrient class does the gastric enzyme pepsin primarily digest?",
          payload: { options: ["Proteins", "Cellulose fiber", "Water", "Mineral salts"] },
          answer: { index: 0 },
          explanation: "Pepsin is the stomach's primary protease enzyme, breaking long protein chains into peptides.",
          sourceExcerpt: "Pepsin is the primary gastric protease enzyme that cleaves long protein chains into smaller peptides in acidic conditions.",
          difficulty: "EASY",
          needsReview: false,
        },
      ],
      quests: [
        {
          key: "stomach-main",
          type: "MAIN",
          title: "Trial of the Acid Cavern",
          description: "Study gastric chemistry with Alchemist Nara and defeat the Peptide Golem.",
          learningObjective: "Connect hydrochloric acid, pepsin, mucus protection, and chyme formation in the stomach.",
          giverNpcKey: "alchemist-nara",
          objectives: [
            { id: "talk-nara", kind: "TALK", npcKey: "alchemist-nara", label: "Speak with Alchemist Nara" },
            { id: "defeat-golem", kind: "DEFEAT", enemyKey: "peptide-golem", label: "Defeat the Peptide Golem" },
          ],
          rewardExp: 100,
          rewardGold: 35,
          rewardItemKey: "villi-charm",
        },
        {
          key: "stomach-explore",
          type: "EXPLORATION",
          title: "Secrets of the Cauldron",
          description: "Examine the Parietal Cauldron deep inside Stomach Dungeon.",
          learningObjective: "Recall the pH range and antimicrobial function of gastric acid.",
          giverNpcKey: "alchemist-nara",
          objectives: [
            { id: "lm-acid", kind: "DISCOVER", landmarkKey: "acid-cauldron", label: "Examine the Parietal Cauldron" },
          ],
          rewardExp: 40,
          rewardGold: 15,
          rewardItemKey: "electrolyte-elixir",
        },
      ],
      enemies: [
        {
          key: "peptide-golem",
          name: "Tangled Peptide Golem",
          description: "An armored construct of unfolded protein chains guarding the pyloric gate.",
          level: 3,
          hp: 85,
          attack: 12,
          isBoss: false,
          questionKeys: ["s-q1", "s-q2", "s-q3"],
          rewardExp: 70,
          rewardGold: 25,
          rewardItemKey: null,
          sprite: "golem",
        },
      ],
    },
    {
      key: "intestinal-valley",
      name: "Intestinal Valley",
      description: "A vast winding valley lined with shimmering villi meadows where nutrients enter the realm and the final Wyrm awaits.",
      topicTitle: "Small Intestine, Accessory Organs, and Absorption",
      terrain: "castle",
      landmarks: [
        {
          key: "villi-meadow",
          name: "Shrine of a Million Villi",
          description: "Countless crystalline pillars maximizing absorption.",
          fact: "Villi dramatically increase intestinal surface area for absorbing amino acids, monosaccharides, and fatty acids.",
        },
      ],
      npcs: [
        {
          key: "sage-orrin",
          name: "Grand Sage Orrin",
          role: "TEACHER",
          dialogue: {
            greeting: "You have reached Intestinal Valley, the heart of nutrient absorption — and lair of the Dyspepsia Wyrm.",
            lessons: [
              {
                text: "The small intestine — duodenum, jejunum, and ileum — performs most chemical digestion and nutrient absorption. Liver bile stored in the gallbladder emulsifies fats while pancreatic enzymes finish breaking down nutrients.",
                sourceExcerpt:
                  "In the duodenum, bile produced by the liver and stored in the gallbladder emulsifies large fat droplets into tiny micelles, while pancreatic enzymes digest carbohydrates, proteins, and lipids.",
              },
              {
                text: "Finger-like villi absorb nutrients into blood and lymph, after which the large intestine (colon) reclaims water and electrolytes with help from beneficial gut microbiota.",
                sourceExcerpt:
                  "Finally, the large intestine (colon) absorbs remaining water and electrolytes while beneficial gut microbiota ferment indigestible fiber.",
              },
            ],
            farewell: "Defeat the Malabsorption Wisp, then confront the Dyspepsia Wyrm to save Vitalia!",
          },
          hint: "Order of small intestine: duodenum → jejunum → ileum. Bile comes from the liver (stored in gallbladder) to emulsify fats.",
        },
      ],
      questions: [
        {
          key: "i-q1",
          type: "ORDERING",
          prompt: "Arrange the three segments of the small intestine in the order chyme travels through them.",
          payload: { items: ["Ileum", "Duodenum", "Jejunum"] },
          answer: { order: ["Duodenum", "Jejunum", "Ileum"] },
          explanation: "Chyme leaves the stomach into the duodenum first, continues through the jejunum, and finishes in the ileum.",
          sourceExcerpt:
            "The small intestine is the principal site of chemical digestion and nutrient absorption, divided into the duodenum, jejunum, and ileum.",
          difficulty: "MEDIUM",
          needsReview: false,
        },
        {
          key: "i-q2",
          type: "MULTIPLE_CHOICE",
          prompt: "What is the role of bile produced by the liver and stored in the gallbladder?",
          payload: {
            options: [
              "Emulsifies large fat droplets into tiny micelles in the duodenum",
              "Converts starch into maltose inside the mouth",
              "Folds over the trachea during swallowing",
              "Ferments indigestible fiber in the esophagus",
            ],
          },
          answer: { index: 0 },
          explanation: "Bile emulsifies fats into micelles in the duodenum so pancreatic lipases can digest them efficiently.",
          sourceExcerpt:
            "In the duodenum, bile produced by the liver and stored in the gallbladder emulsifies large fat droplets into tiny micelles",
          difficulty: "MEDIUM",
          needsReview: false,
        },
        {
          key: "i-q3",
          type: "MULTIPLE_CHOICE",
          prompt: "Which organ primarily absorbs remaining water and electrolytes while gut microbiota ferment fiber?",
          payload: { options: ["Large intestine (colon)", "Esophagus", "Pharynx", "Salivary glands"] },
          answer: { index: 0 },
          explanation: "After nutrient absorption in the small intestine, the large intestine (colon) reclaims water and electrolytes.",
          sourceExcerpt:
            "Finally, the large intestine (colon) absorbs remaining water and electrolytes while beneficial gut microbiota ferment indigestible fiber.",
          difficulty: "EASY",
          needsReview: false,
        },
      ],
      quests: [
        {
          key: "intestine-main",
          type: "MAIN",
          title: "Conquering the Digestive Odyssey",
          description:
            "Consult Grand Sage Orrin, banish the Malabsorption Wisp, and triumph over the Dyspepsia Wyrm in a comprehensive boss battle!",
          learningObjective: "Synthesize digestion and absorption across the entire human gastrointestinal tract.",
          giverNpcKey: "sage-orrin",
          objectives: [
            { id: "talk-orrin", kind: "TALK", npcKey: "sage-orrin", label: "Speak with Grand Sage Orrin" },
            { id: "defeat-wisp", kind: "DEFEAT", enemyKey: "malabsorption-wisp", label: "Defeat the Malabsorption Wisp" },
            { id: "defeat-wyrm", kind: "DEFEAT", enemyKey: "dyspepsia-wyrm", label: "Defeat the Dyspepsia Wyrm (Final Boss)" },
          ],
          rewardExp: 180,
          rewardGold: 80,
          rewardItemKey: "vitalia-crest",
        },
        {
          key: "intestine-explore",
          type: "EXPLORATION",
          title: "Pillars of Absorption",
          description: "Visit the Shrine of a Million Villi in Intestinal Valley.",
          learningObjective: "Explain how villi support nutrient absorption.",
          giverNpcKey: "sage-orrin",
          objectives: [
            { id: "lm-villi", kind: "DISCOVER", landmarkKey: "villi-meadow", label: "Inspect the Shrine of a Million Villi" },
          ],
          rewardExp: 45,
          rewardGold: 20,
          rewardItemKey: null,
        },
      ],
      enemies: [
        {
          key: "malabsorption-wisp",
          name: "Malabsorption Wisp",
          description: "A flickering phantom that blocks villi until intestinal digestion is understood.",
          level: 4,
          hp: 90,
          attack: 12,
          isBoss: false,
          questionKeys: ["i-q1", "i-q2", "i-q3"],
          rewardExp: 80,
          rewardGold: 30,
          rewardItemKey: null,
          sprite: "wisp",
        },
        {
          key: "dyspepsia-wyrm",
          name: "Dyspepsia Wyrm, Sovereign of Confusion",
          description:
            "The ancient boss of Vitalia! It tests mastery across every digestive region — from salivary amylase and peristalsis to gastric pepsin and intestinal villi.",
          level: 6,
          hp: 160,
          attack: 14,
          isBoss: true,
          questionKeys: ["m-q1", "m-q3", "e-q1", "e-q2", "s-q1", "s-q2", "i-q1", "i-q2", "i-q3"],
          rewardExp: 220,
          rewardGold: 120,
          rewardItemKey: "vitalia-crest",
          sprite: "dragon",
        },
      ],
    },
  ],
};
