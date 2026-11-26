import { Site, Material, LabourWorker, MaterialCategory, LabourCategory, MaterialRequestPriority } from '../types';

export type ActionIntent =
  | 'MATERIAL_REQUEST'
  | 'MATERIAL_RECEIVED'
  | 'MATERIAL_WASTAGE'
  | 'MATERIAL_USED'
  | 'LABOUR_ATTENDANCE';

export interface ParsedAction {
  id: string;
  rawText: string;
  intent: ActionIntent;
  materialName?: string;
  matchedMaterialId?: string;
  category?: MaterialCategory;
  quantity?: number;
  unit?: string;
  priority?: MaterialRequestPriority;
  requiredByDate?: string;
  workerCategory?: LabourCategory;
  workerCount?: number;
  workerStatus?: 'Present' | 'Absent';
  notes?: string;
  isAssumed?: boolean;
  confidence: number; // 0.0 - 1.0
}

export interface VoiceParserContext {
  site?: Site;
  materials?: Material[];
  workers?: LabourWorker[];
  today?: string;
}

// 1. Multilingual Number Map (Devanagari digits, English words, Hindi/Marathi Romanized & Devanagari)
const NUMBER_WORDS: Record<string, number> = {
  // English words
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
  eighteen: 18, nineteen: 19, twenty: 20, 'twenty five': 25, thirty: 30, forty: 40, fifty: 50,
  sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100, thousand: 1000,

  // Hindi & Marathi in Roman script
  ek: 1, do: 2, don: 2, teen: 3, tin: 3, char: 4, chaar: 4, paanch: 5, panch: 5,
  chhah: 6, che: 6, saha: 6, saat: 7, aath: 8, ath: 8, nau: 9, nav: 9,
  das: 10, daha: 10, gyarah: 11, akra: 11, baarah: 12, bara: 12, terah: 13, tera: 13,
  chaudah: 14, chauda: 14, pandrah: 15, pandra: 15, solah: 16, sola: 16,
  satrah: 17, satra: 17, atharah: 18, athra: 18, unnees: 19, ekonis: 19,
  bees: 20, vees: 20, vis: 20, pachees: 25, pachis: 25, panchvis: 25,
  tees: 30, tis: 30, chalis: 40, chalvis: 40, pachas: 50, pannaas: 50,
  sau: 100, shebhar: 100, hazar: 1000, hajar: 1000,

  // Devanagari words
  'एक': 1, 'दोन': 2, 'तीन': 3, 'चार': 4, 'पाच': 5, 'सहा': 6, 'सात': 7, 'आठ': 8, 'नऊ': 9, 'दहा': 10,
  'अकरा': 11, 'बारा': 12, 'तेरा': 13, 'चौदा': 14, 'पंधरा': 15, 'सोळा': 16, 'सतरा': 17, 'अठरा': 18,
  'एकोणीस': 19, 'वीस': 20, 'पंचवीस': 25, 'तीस': 30, 'चाळीस': 40, 'पन्नास': 50, 'शंभर': 100, 'हजार': 100,
};

// Devanagari numeral digits conversion table
const DEVANAGARI_DIGITS: Record<string, string> = {
  '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
  '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
};

// 2. Unit Aliases
const UNIT_MAP: Record<string, string> = {
  bag: 'bags', bags: 'bags', bori: 'bags', borya: 'bags', boriya: 'bags', goni: 'bags', gony: 'bags', gonya: 'bags', gunny: 'bags', katta: 'bags', kattas: 'bags',
  'गोणी': 'bags', 'बोरी': 'bags', 'बॅग': 'bags', 'बॅगा': 'bags',
  ton: 'tons', tonne: 'tons', tonnes: 'tons', tons: 'tons', 'टन': 'tons',
  piece: 'pieces', pieces: 'pieces', pcs: 'pieces', nag: 'pieces', 'नग': 'pieces',
  kg: 'kg', kgs: 'kg', kilo: 'kg', kilos: 'kg', 'किलो': 'kg',
  box: 'boxes', boxes: 'boxes', peti: 'boxes', petya: 'boxes', 'पेटी': 'boxes', 'पेट्या': 'boxes', 'बॉक्स': 'boxes',
  brass: 'brass', 'ब्रास': 'brass',
  liter: 'liters', liters: 'liters', litre: 'liters', litres: 'liters', 'लिटर': 'liters',
  sqft: 'sq.ft', 'sq.ft': 'sq.ft', 'चौरस फूट': 'sq.ft',
};

// 3. Material Aliases & Categories
interface MaterialAliasDef {
  canonical: string;
  category: MaterialCategory;
  defaultUnit: string;
  aliases: string[];
}

const MATERIAL_DEFS: MaterialAliasDef[] = [
  {
    canonical: 'UltraTech 53 Grade Cement',
    category: 'Cement',
    defaultUnit: 'bags',
    aliases: ['cement', 'simant', 'ultratech', 'acc', 'ambuja', 'सिमेंट', 'सिमेंटच्या', 'सीमेंट', 'सिमेंटची', 'goni', 'bori', 'गोणी', 'बोरी'],
  },
  {
    canonical: 'River Sand (Walu)',
    category: 'Sand',
    defaultUnit: 'brass',
    aliases: ['sand', 'reti', 'walu', 'valu', 'रेती', 'वाळू', 'रेतीच्या'],
  },
  {
    canonical: 'Red Clay Bricks (Standard)',
    category: 'Bricks',
    defaultUnit: 'pieces',
    aliases: ['brick', 'bricks', 'vita', 'vitta', 'eent', 'eenta', 'ईंट', 'ईंटे', 'विटा', 'वीट', 'विटांच्या'],
  },
  {
    canonical: 'JSW TMT Steel Fe 550D (16mm)',
    category: 'Steel',
    defaultUnit: 'tons',
    aliases: ['steel', 'tmt', 'saria', 'salai', 'saliya', 'iron', 'loha', 'सळई', 'सळया', 'सरिया', 'स्टील', 'लोखंड'],
  },
  {
    canonical: 'Kajaria 2x2 Vitrified Tiles',
    category: 'Tiles',
    defaultUnit: 'boxes',
    aliases: ['tile', 'tiles', 'kajaria', 'farshi', 'ladi', 'टाईल्स', 'लादी', 'फरशी', 'टाईल'],
  },
  {
    canonical: 'Supreme CPVC Pipes 1-inch (3m)',
    category: 'Plumbing',
    defaultUnit: 'pieces',
    aliases: ['pipe', 'pipes', 'cpvc', 'pvc', 'supreme', 'पाईप', 'पाइप', 'नळ'],
  },
  {
    canonical: 'Asian Paints Apex Exterior Emulsion',
    category: 'Paint',
    defaultUnit: 'liters',
    aliases: ['paint', 'color', 'colour', 'asian paints', 'apex', 'रंग', 'कलर', 'पेंट'],
  },
  {
    canonical: 'Crushed Stone Aggregate (Khadi)',
    category: 'Aggregate',
    defaultUnit: 'brass',
    aliases: ['aggregate', 'khadi', 'gitti', 'metal', 'खडी', 'गिट्टी', 'दगड'],
  },
];

// 4. Worker Categories & Aliases
interface WorkerAliasDef {
  category: LabourCategory;
  aliases: string[];
}

const WORKER_DEFS: WorkerAliasDef[] = [
  {
    category: 'General Labour',
    aliases: ['majdoor', 'mazdoor', 'labour', 'labor', 'worker', 'workers', 'kamgar', 'helper', 'मजदूर', 'मजूर', 'कामगार', 'हेल्पर', 'लेबर'],
  },
  {
    category: 'Mason',
    aliases: ['mason', 'mistri', 'mistry', 'gavandi', 'मिस्त्री', 'गवंडी', 'कारागीर'],
  },
  {
    category: 'Steel Fixer',
    aliases: ['steel fixer', 'saria worker', 'salai kamgar', 'सळई कारागीर'],
  },
  {
    category: 'Plumber',
    aliases: ['plumber', 'प्लंबर'],
  },
  {
    category: 'Electrician',
    aliases: ['electrician', 'वायरमन', 'इलेक्ट्रिशियन'],
  },
  {
    category: 'Tile Worker',
    aliases: ['tile worker', 'ladi worker', 'टाईल कामगार'],
  },
];

/**
 * Split sentence on conjunctions (English, Hindi, Marathi)
 */
function splitUtterance(text: string): string[] {
  // Replace conjunctions with delimiter
  const normalized = text
    .replace(/\s+(and|aur|ani|aani|tasech|evam|also|plus|then)\s+/gi, ' | ')
    .replace(/\s+(और|तथा|एवं|आणि|तसेच|व)\s+/gi, ' | ')
    .replace(/[,;.\n]+/g, ' | ');

  return normalized
    .split('|')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/**
 * Extract number from text segment (handles digits, devanagari digits, and word numbers)
 */
function extractQuantity(text: string): number | undefined {
  // 1. Try standard arabic digits (e.g. 20, 2.5)
  const digitMatch = text.match(/\b\d+(\.\d+)?\b/);
  if (digitMatch) {
    return parseFloat(digitMatch[0]);
  }

  // 2. Try Devanagari numerals (e.g. २०, १५०)
  let devanagariConverted = '';
  for (const char of text) {
    if (DEVANAGARI_DIGITS[char]) {
      devanagariConverted += DEVANAGARI_DIGITS[char];
    } else if (devanagariConverted.length > 0 && !char.match(/\s/)) {
      break;
    }
  }
  if (devanagariConverted.length > 0) {
    return parseFloat(devanagariConverted);
  }

  // 3. Try number words
  const lower = text.toLowerCase();
  for (const [word, val] of Object.entries(NUMBER_WORDS)) {
    const regex = new RegExp(`\\b${word}\\b`, 'i');
    if (regex.test(lower) || text.includes(word)) {
      return val;
    }
  }

  return undefined;
}

/**
 * Extract unit from text
 */
function extractUnit(text: string, fallbackUnit = 'bags'): string {
  const lower = text.toLowerCase();
  for (const [alias, canonicalUnit] of Object.entries(UNIT_MAP)) {
    if (lower.includes(alias)) {
      return canonicalUnit;
    }
  }
  return fallbackUnit;
}

/**
 * Match material definition
 */
function matchMaterial(text: string, ctxMaterials: Material[] = []): { canonical: string; category: MaterialCategory; defaultUnit: string; matchedId?: string } | undefined {
  const lower = text.toLowerCase();

  // Try matching directly against site's actual materials first
  for (const mat of ctxMaterials) {
    const matLower = mat.name.toLowerCase();
    const parts = matLower.split(' ');
    for (const part of parts) {
      if (part.length > 3 && lower.includes(part)) {
        return {
          canonical: mat.name,
          category: mat.category,
          defaultUnit: mat.unit,
          matchedId: mat.id,
        };
      }
    }
  }

  // Match against canonical aliases
  for (const def of MATERIAL_DEFS) {
    for (const alias of def.aliases) {
      if (lower.includes(alias.toLowerCase())) {
        // Find if this exists in site materials
        const existing = ctxMaterials.find((m) => m.category === def.category || m.name.toLowerCase().includes(alias));
        return {
          canonical: existing ? existing.name : def.canonical,
          category: def.category,
          defaultUnit: existing ? existing.unit : def.defaultUnit,
          matchedId: existing?.id,
        };
      }
    }
  }

  return undefined;
}

/**
 * Match worker category
 */
function matchWorkerCategory(text: string): LabourCategory | undefined {
  const lower = text.toLowerCase();
  for (const def of WORKER_DEFS) {
    for (const alias of def.aliases) {
      if (lower.includes(alias)) {
        return def.category;
      }
    }
  }
  return undefined;
}

/**
 * Main Pure Parser Function
 */
export function parseVoiceCommand(transcript: string, ctx: VoiceParserContext = {}): ParsedAction[] {
  if (!transcript || !transcript.trim()) return [];

  const chunks = splitUtterance(transcript);
  const actions: ParsedAction[] = [];
  const today = ctx.today || new Date().toISOString().split('T')[0];

  chunks.forEach((chunk, index) => {
    const lower = chunk.toLowerCase();
    const qty = extractQuantity(chunk);

    // Check for Worker Attendance intent
    const workerCat = matchWorkerCategory(chunk);
    const hasWorkerVerb =
      lower.includes('came') || lower.includes('aaye') || lower.includes('aale') || lower.includes('ale') ||
      lower.includes('aala') || lower.includes('present') || lower.includes('hazar') ||
      chunk.includes('आले') || chunk.includes('उपस्थित') || chunk.includes('हजर') ||
      lower.includes('absent') || lower.includes('gairhazar') || chunk.includes('गैरहजर');

    if (workerCat || (qty && (lower.includes('worker') || lower.includes('majdoor') || lower.includes('mazdoor') || lower.includes('labour') || chunk.includes('मजदूर') || chunk.includes('मजूर') || chunk.includes('कामगार')))) {
      const isAbsent = lower.includes('absent') || lower.includes('gairhazar') || chunk.includes('गैरहजर');
      actions.push({
        id: `voice-act-${Date.now()}-${index}`,
        rawText: chunk,
        intent: 'LABOUR_ATTENDANCE',
        workerCategory: workerCat || 'General Labour',
        workerCount: qty || 1,
        workerStatus: isAbsent ? 'Absent' : 'Present',
        confidence: 0.9,
      });
      return;
    }

    // Material matching
    const matMatch = matchMaterial(chunk, ctx.materials);
    if (!matMatch && !qty) {
      // Nothing recognizable
      return;
    }

    const unit = extractUnit(chunk, matMatch?.defaultUnit || 'bags');

    // Intent 1: MATERIAL_REQUEST (Need / Order / Send / Required / Shortage)
    const isRequest =
      // English
      lower.includes('need') || lower.includes('want') || lower.includes('request') ||
      lower.includes('order') || lower.includes('send') || lower.includes('required') ||
      lower.includes('shortage') || lower.includes('require') ||
      // Hindi / Hinglish
      lower.includes('chahiye') || lower.includes('mangwao') || lower.includes('mangao') ||
      lower.includes('bhejo') || lower.includes('bhejiye') || lower.includes('lagega') ||
      lower.includes('lagengi') || lower.includes('jarurat') || lower.includes('zarurat') ||
      lower.includes('kam pad gaya') || lower.includes('shortage hai') ||
      // Marathi (Roman script)
      lower.includes('pahije') || lower.includes('lagel') || lower.includes('pathva') ||
      lower.includes('magva') || lower.includes('havay') || lower.includes('have') ||
      lower.includes('kami padla') ||
      // Devanagari (Hindi & Marathi)
      chunk.includes('पाहिजे') || chunk.includes('चाहिए') || chunk.includes('लागेल') ||
      chunk.includes('पाठवा') || chunk.includes('मागवा') || chunk.includes('हवे') ||
      chunk.includes('जरूरत') || chunk.includes('कमी');

    // Intent 2: MATERIAL_RECEIVED (Came / Arrived / Received / Delivered / Unloaded)
    const isReceived =
      // English
      lower.includes('received') || lower.includes('delivered') || lower.includes('came') ||
      lower.includes('arrived') || lower.includes('unloaded') || lower.includes('reached') ||
      lower.includes('got') || lower.includes('dropped') ||
      // Hindi / Hinglish
      lower.includes('aagaye') || lower.includes('aa gaye') || lower.includes('aagaya') ||
      lower.includes('aa gaya') || lower.includes('aaye') || lower.includes('aaya') ||
      lower.includes('aayi') || lower.includes('aa gayi') || lower.includes('aachuka') ||
      lower.includes('aa chuka') || lower.includes('aa chuke') || lower.includes('pahunch') ||
      lower.includes('pahucha') || lower.includes('deliver hua') || lower.includes('delivery aayi') ||
      lower.includes('mil gaya') || lower.includes('mil gaye') || lower.includes('utara') ||
      lower.includes('utar gaya') || lower.includes('utare') || lower.includes('maal aaya') ||
      lower.includes('stock aaya') ||
      // Marathi (Roman script)
      lower.includes('ale') || lower.includes('aale') || lower.includes('aala') ||
      lower.includes('aali') || lower.includes('aalya') || lower.includes('utavle') ||
      lower.includes('utarla') || lower.includes('utarle') || lower.includes('utarlya') ||
      lower.includes('milale') || lower.includes('milala') || lower.includes('pohochle') ||
      lower.includes('pohchle') || lower.includes('pohochla') || lower.includes('deliver zala') ||
      lower.includes('delivery zali') ||
      // Devanagari (Hindi & Marathi)
      chunk.includes('आले') || chunk.includes('आला') || chunk.includes('आली') ||
      chunk.includes('आल्या') || chunk.includes('आ गए') || chunk.includes('आगए') ||
      chunk.includes('आया') || chunk.includes('आये') || chunk.includes('आयी') ||
      chunk.includes('उतरला') || chunk.includes('उतरले') || chunk.includes('उतरल्या') ||
      chunk.includes('उतरवले') || chunk.includes('प्राप्त') || chunk.includes('डिलिव्हर') ||
      chunk.includes('पोहोचले') || chunk.includes('पोहचले') || chunk.includes('मिळाले') ||
      chunk.includes('मिल गया') || chunk.includes('पहुंच गया');

    // Intent 3: MATERIAL_WASTAGE
    const isWastage =
      // English
      lower.includes('waste') || lower.includes('wastage') || lower.includes('damaged') ||
      lower.includes('broken') || lower.includes('spoiled') || lower.includes('ruined') ||
      // Hindi / Hinglish
      lower.includes('kharab') || lower.includes('tuta') || lower.includes('tut gaya') ||
      lower.includes('barbad') || lower.includes('bheeg gaya') || lower.includes('damage') ||
      // Marathi (Roman script)
      lower.includes('vaya gela') || lower.includes('tutla') || lower.includes('tutle') ||
      lower.includes('kharab zala') || lower.includes('nuksan') ||
      // Devanagari (Hindi & Marathi)
      chunk.includes('वाया') || chunk.includes('नुकसान') || chunk.includes('खराब') ||
      chunk.includes('तुटले') || chunk.includes('तुटला') || chunk.includes('बर्बाद');

    // Intent 4: MATERIAL_USED
    const isUsed =
      // English
      lower.includes('used') || lower.includes('consumed') || lower.includes('applied') ||
      lower.includes('spent') || lower.includes('installed') || lower.includes('utilized') ||
      // Hindi / Hinglish
      lower.includes('use hua') || lower.includes('use kiya') || lower.includes('lagaya') ||
      lower.includes('lagaye') || lower.includes('lag gaya') || lower.includes('lag gaye') ||
      lower.includes('kharch') || lower.includes('dala') || lower.includes('dal diya') ||
      // Marathi (Roman script)
      lower.includes('vaparla') || lower.includes('vaparle') || lower.includes('vaparli') ||
      lower.includes('lavla') || lower.includes('lavle') || lower.includes('takle') ||
      lower.includes('kharch zala') ||
      // Devanagari (Hindi & Marathi)
      chunk.includes('वापरले') || chunk.includes('वापरला') || chunk.includes('वापरली') ||
      chunk.includes('लगाया') || chunk.includes('लगाए') || chunk.includes('लग गया') ||
      chunk.includes('खर्च') || chunk.includes('लावले') || chunk.includes('टाकले') ||
      chunk.includes('इस्तेमाल');

    let intent: ActionIntent = 'MATERIAL_USED';
    let isAssumed = false;
    let priority: MaterialRequestPriority = 'Medium';
    let requiredByDate = today;

    if (isRequest) {
      intent = 'MATERIAL_REQUEST';

      // Check urgency / target date
      if (lower.includes('urgent') || lower.includes('jaldi') || chunk.includes('तातडीने') || chunk.includes('लवकर')) {
        priority = 'Urgent';
      } else if (lower.includes('kal') || lower.includes('udya') || chunk.includes('उद्या')) {
        priority = 'High';
        const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
        requiredByDate = tomorrow;
      }
    } else if (isReceived) {
      intent = 'MATERIAL_RECEIVED';
    } else if (isWastage) {
      intent = 'MATERIAL_WASTAGE';
    } else if (isUsed) {
      intent = 'MATERIAL_USED';
    } else {
      // Default rule: material + quantity with NO explicit verb defaults to MATERIAL_USED
      intent = 'MATERIAL_USED';
      isAssumed = true;
    }

    actions.push({
      id: `voice-act-${Date.now()}-${index}`,
      rawText: chunk,
      intent,
      materialName: matMatch ? matMatch.canonical : 'UltraTech Cement',
      matchedMaterialId: matMatch?.matchedId,
      category: matMatch ? matMatch.category : 'Cement',
      quantity: qty || 10,
      unit,
      priority: intent === 'MATERIAL_REQUEST' ? priority : undefined,
      requiredByDate: intent === 'MATERIAL_REQUEST' ? requiredByDate : undefined,
      isAssumed,
      confidence: matMatch && qty ? 0.95 : 0.75,
      notes: isAssumed ? 'assumed - used (no verb specified)' : undefined,
    });
  });

  return actions;
}

export interface ParsedDailyVoiceLog {
  rawTranscript: string;
  workersPresent?: number;
  materialsUsed: { materialName: string; qty: number; unit: string }[];
  workHours?: number;
  workSummary: string;
  expenses?: number;
  issues?: string[];
}

/**
 * Specialized parser for Daily Site Log voice dictation
 * Handles expressions like "aaj 12 majdoor 20 bag cement use hua 8 ghante kam hua"
 */
export function parseDailyLogVoice(
  transcript: string,
  ctx: VoiceParserContext = {}
): ParsedDailyVoiceLog {
  if (!transcript || !transcript.trim()) {
    return {
      rawTranscript: '',
      materialsUsed: [],
      workSummary: '',
    };
  }

  // 1. Extract workers present
  let workersPresent: number | undefined;
  const workerRegex = /(\d+|[a-zA-Z\u0900-\u097F]+)\s*(?:majdoor|mazdoor|मजदूर|मजूर|labour|worker|workers|kamgar|kamgaro|कामगार)|(?:majdoor|mazdoor|मजदूर|मजूर|labour|worker|workers|kamgar|kamgaro|कामगार)\s*(\d+|[a-zA-Z\u0900-\u097F]+)/i;
  const workerMatch = transcript.match(workerRegex);
  if (workerMatch) {
    const rawNum = workerMatch[1] || workerMatch[2];
    workersPresent = extractQuantity(rawNum);
  }

  // 2. Extract work hours
  let workHours: number | undefined;
  const hourRegex = /(\d+|[a-zA-Z\u0900-\u097F]+)\s*(?:ghante|ghanta|hours|hour|hrs|hr|taas|tas|तास|घंटे|घंटा)|(?:ghante|ghanta|hours|hour|hrs|hr|taas|tas|तास|घंटे|घंटा)\s*(\d+|[a-zA-Z\u0900-\u097F]+)/i;
  const hourMatch = transcript.match(hourRegex);
  if (hourMatch) {
    const rawHour = hourMatch[1] || hourMatch[2];
    workHours = extractQuantity(rawHour);
  }

  // 3. Extract materials used
  const materialsUsed: { materialName: string; qty: number; unit: string }[] = [];

  // Match all materials by scanning MATERIAL_DEFS and site materials
  const allMaterialDefs = [...MATERIAL_DEFS];
  if (ctx.materials) {
    ctx.materials.forEach((m) => {
      if (!allMaterialDefs.some((d) => d.canonical === m.name)) {
        allMaterialDefs.push({
          canonical: m.name,
          category: m.category,
          defaultUnit: m.unit,
          aliases: [m.name.toLowerCase()],
        });
      }
    });
  }

  const unitPattern = '(?:bags?|bori|borya|गोणी|बोरी|बॅग|बॅगा|tons?|tonne|tonnes|टन|brass|ब्रास|pieces|pcs|nag|नग|kg|kgs|किलो|boxes|peti|पेटी|liters?|लिटर|sqft)';

  allMaterialDefs.forEach((def) => {
    for (const alias of def.aliases) {
      const lowerAlias = alias.toLowerCase();
      if (!transcript.toLowerCase().includes(lowerAlias)) continue;

      // Pattern A: <qty> [<unit>] [of/ke/ka] <alias>
      // e.g. "20 bag cement" or "20 bori cement" or "20 गोणी सिमेंट"
      const patternA = new RegExp(
        `(\\d+|[a-zA-Z\\u0900-\\u097F]+)\\s*(${unitPattern})?\\s*(?:ke|ka|of|valya)?\\s*${lowerAlias}`,
        'i'
      );
      const matchA = transcript.match(patternA);

      // Pattern B: <alias> [ke/ka/of] <qty> [<unit>]
      // e.g. "cement 20 bag" or "सिमेंट 20 गोणी"
      const patternB = new RegExp(
        `${lowerAlias}\\s*(?:ke|ka|of)?\\s*(\\d+|[a-zA-Z\\u0900-\\u097F]+)\\s*(${unitPattern})?`,
        'i'
      );
      const matchB = transcript.match(patternB);

      let foundQty: number | undefined;
      let foundUnit: string | undefined;

      if (matchA) {
        foundQty = extractQuantity(matchA[1]);
        if (matchA[2]) foundUnit = extractUnit(matchA[2], def.defaultUnit);
      } else if (matchB) {
        foundQty = extractQuantity(matchB[1]);
        if (matchB[2]) foundUnit = extractUnit(matchB[2], def.defaultUnit);
      }

      if (foundQty && !materialsUsed.some((m) => m.materialName === def.canonical)) {
        materialsUsed.push({
          materialName: def.canonical,
          qty: foundQty,
          unit: foundUnit || def.defaultUnit,
        });
        break; // matched this material definition
      }
    }
  });

  // If none matched with specific regex, fallback to parseVoiceCommand
  if (materialsUsed.length === 0) {
    const parsedActions = parseVoiceCommand(transcript, ctx);
    parsedActions.forEach((act) => {
      if (act.intent === 'MATERIAL_USED' || act.intent === 'MATERIAL_WASTAGE' || act.isAssumed) {
        if (act.materialName && act.quantity) {
          materialsUsed.push({
            materialName: act.materialName,
            qty: act.quantity,
            unit: act.unit || 'bags',
          });
        }
      }
    });
  }

  // 4. Extract expenses if mentioned
  let expenses: number | undefined;
  const expMatch = transcript.match(/(\d+|[a-zA-Z\u0900-\u097F]+)\s*(?:rupay|rupee|rupees|rs|inr|₹|रुपये|रु)\s*(?:kharch|expense)?/i);
  if (expMatch) {
    expenses = extractQuantity(expMatch[1]);
  }

  // 5. Construct human-friendly summary
  const parts: string[] = [];
  if (workersPresent !== undefined) {
    parts.push(`${workersPresent} workers present`);
  }
  if (materialsUsed.length > 0) {
    parts.push(materialsUsed.map((m) => `${m.qty} ${m.unit} ${m.materialName} used`).join(', '));
  }
  if (workHours !== undefined) {
    parts.push(`${workHours} hrs work completed`);
  }
  if (expenses !== undefined) {
    parts.push(`₹${expenses} expense`);
  }

  let workSummary = transcript.trim();
  if (parts.length > 0) {
    workSummary = `${parts.join(', ')} • ("${transcript.trim()}")`;
  }

  return {
    rawTranscript: transcript.trim(),
    workersPresent,
    materialsUsed,
    workHours,
    workSummary,
    expenses,
  };
}

/**
 * Hybrid Voice Parser:
 * Calls server-side Edge Function if online and VITE_BACKEND === 'supabase',
 * falls back immediately to local rule-based parseVoiceTranscript if offline or on error.
 */
export async function parseSupervisorInputWithFallback(
  transcript: string,
  context?: VoiceParserContext,
  language: 'en' | 'hi' | 'mr' = 'en'
): Promise<ParsedAction[]> {
  const backend = import.meta.env.VITE_BACKEND;
  if (backend === 'supabase' && typeof window !== 'undefined' && navigator.onLine) {
    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
      if (supabaseUrl && anonKey && supabaseUrl !== 'https://your-project-id.supabase.co') {
        const response = await fetch(`${supabaseUrl}/functions/v1/parse-supervisor-input`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${anonKey}`,
            apikey: anonKey,
          },
          body: JSON.stringify({
            text: transcript,
            language,
            siteContext: {
              siteId: context?.site?.id,
              siteName: context?.site?.name,
              materials: context?.materials?.map((m) => m.name),
              workers: context?.workers?.map((w) => w.name),
            },
          }),
        });

        if (response.ok) {
          const json = await response.json();
          if (json.success && Array.isArray(json.actions) && json.actions.length > 0) {
            return json.actions;
          }
        }
      }
    } catch (e) {
      console.warn('[VoiceParser] Server Edge Function unavailable, falling back to local rule parser:', e);
    }
  }

  // Fallback to local rule-based parser
  return parseVoiceCommand(transcript, context);
}

