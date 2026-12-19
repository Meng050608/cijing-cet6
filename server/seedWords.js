// v2.0 双层六级词库：60 词高频精讲核心包 + 2,887 词完整六级大纲（共 2,947 词）
import { CORE_SEED_WORDS, CORE_WORD_COUNT } from './coreSeedWords.js';
import { hydrateSyllabusRows } from './syllabusHydrator.js';
import { CET6_SYLLABUS_ROWS, SYLLABUS_TOPICS } from './vocab/cet6SyllabusData.js';

export const SYLLABUS_SEED_WORDS = hydrateSyllabusRows(
  CET6_SYLLABUS_ROWS,
  SYLLABUS_TOPICS,
  CORE_SEED_WORDS
);

export const SEED_WORDS = [...CORE_SEED_WORDS, ...SYLLABUS_SEED_WORDS];
export { CORE_SEED_WORDS, CORE_WORD_COUNT };
export const FULL_SYLLABUS_COUNT = SEED_WORDS.length;
