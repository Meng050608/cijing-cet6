// v0.2 自编 60 词六级高频核心词库（覆盖六大高频话题，每话题 10 词，100% 原创自编）
import { TECH_AND_SOCIETY_WORDS } from './vocab/techAndSociety.js';
import { ECO_AND_ECONOMY_WORDS } from './vocab/ecoAndEconomy.js';
import { LIFE_AND_CAMPUS_WORDS } from './vocab/lifeAndCampus.js';

export const SEED_WORDS = [
  ...LIFE_AND_CAMPUS_WORDS,
  ...TECH_AND_SOCIETY_WORDS,
  ...ECO_AND_ECONOMY_WORDS,
];
