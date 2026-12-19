// v2.0 双层六级词库：60 词高频精讲核心包 + 2,887 词完整六级大纲（共 2,947 词）
import { TECH_AND_SOCIETY_WORDS } from './vocab/techAndSociety.js';
import { ECO_AND_ECONOMY_WORDS } from './vocab/ecoAndEconomy.js';
import { LIFE_AND_CAMPUS_WORDS } from './vocab/lifeAndCampus.js';
import { CET6_SYLLABUS_ROWS, SYLLABUS_TOPICS } from './vocab/cet6SyllabusData.js';

function buildBlankSentence(exampleEn, targetWord) {
  const sentence = String(exampleEn || '').trim();
  const word = String(targetWord || '').trim();
  if (!sentence || !word) return `The study highlights the role of ____ in modern contexts.`;
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const stem =
    escaped.length > 4 && (escaped.endsWith('e') || escaped.endsWith('y'))
      ? escaped.slice(0, -1)
      : escaped;
  const exactRegex = new RegExp(`\\b${escaped}(?:s|es|ed|d|ing)?\\b`, 'i');
  if (exactRegex.test(sentence)) {
    return sentence.replace(exactRegex, '____');
  }
  const stemRegex = new RegExp(`\\b${stem}[a-z]{0,5}\\b`, 'i');
  if (stemRegex.test(sentence)) {
    return sentence.replace(stemRegex, '____');
  }
  return `${sentence} (____)`;
}

export const CORE_SEED_WORDS = [
  ...LIFE_AND_CAMPUS_WORDS,
  ...TECH_AND_SOCIETY_WORDS,
  ...ECO_AND_ECONOMY_WORDS,
].map((item) => ({
  ...item,
  is_core: 1,
}));

// 先建立释义速查表，用于自动填充形近易混词的真实中文释义
const meaningByWord = new Map();
for (const item of CORE_SEED_WORDS) {
  meaningByWord.set(item.word.toLowerCase(), `${item.pos} ${item.meaning_zh}`);
}
for (const row of CET6_SYLLABUS_ROWS) {
  meaningByWord.set(row[0].toLowerCase(), `${row[3]} ${row[4]}`);
}

export const SYLLABUS_SEED_WORDS = CET6_SYLLABUS_ROWS.map((row) => {
  const [word, us, uk, pos, meaningZh, topicIdx, exampleEn, exampleZh, isHighFreq, rootHint, confWords] = row;
  const topic = SYLLABUS_TOPICS[topicIdx] || '学术与社会';
  const blankSentence = buildBlankSentence(exampleEn, word);
  const rootBreakdown = rootHint
    ? `${rootHint} → ${meaningZh}`
    : `词形结构：${word}（${pos}，${word.length} 字母），结合例句语境整体记忆`;
  const mnemonic = rootHint
    ? `结合词缀提示与「${topic}」真题风例句，抓住核心义「${meaningZh.split(/[；，]/)[0]}」`
    : `置于「${topic}」语境中反复跟读例句，强化「${meaningZh.split(/[；，]/)[0]}」词义关联`;

  const confusable = Array.isArray(confWords)
    ? confWords
        .map((cw) => {
          const cwMeaning = meaningByWord.get(String(cw).toLowerCase());
          if (!cwMeaning) return null;
          return {
            word: cw,
            meaning: cwMeaning,
            tip: `形近区分：${word}（${meaningZh.split(/[；，]/)[0]}）vs ${cw}（${cwMeaning.replace(/^[a-z]+\.\s*/i, '').split(/[；，]/)[0]}）`,
          };
        })
        .filter(Boolean)
    : [];

  return {
    word,
    phonetic_us: us,
    phonetic_uk: uk,
    pos,
    meaning_zh: meaningZh,
    cefr_tag: isHighFreq ? '六级高频' : '六级大纲',
    root_breakdown: rootBreakdown,
    mnemonic,
    example_en: exampleEn,
    example_zh: exampleZh,
    blank_sentence: blankSentence,
    scene_key: 'syllabus_context',
    scene_caption: `${topic} · 六级大纲语境词卡`,
    confusable,
    topic,
    is_core: 0,
  };
});

export const SEED_WORDS = [...CORE_SEED_WORDS, ...SYLLABUS_SEED_WORDS];
export const CORE_WORD_COUNT = CORE_SEED_WORDS.length;
export const FULL_SYLLABUS_COUNT = SEED_WORDS.length;
