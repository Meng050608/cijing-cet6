// 60 词高频精讲核心包（首屏秒开轻量入口，仅含 60 个精编核心词）
import { TECH_AND_SOCIETY_WORDS } from './vocab/techAndSociety.js';
import { ECO_AND_ECONOMY_WORDS } from './vocab/ecoAndEconomy.js';
import { LIFE_AND_CAMPUS_WORDS } from './vocab/lifeAndCampus.js';

export const CORE_SEED_WORDS = [
  ...LIFE_AND_CAMPUS_WORDS,
  ...TECH_AND_SOCIETY_WORDS,
  ...ECO_AND_ECONOMY_WORDS,
].map((item) => ({
  ...item,
  is_core: 1,
}));

export const CORE_WORD_COUNT = CORE_SEED_WORDS.length;
export const FULL_SYLLABUS_COUNT = 2947;
