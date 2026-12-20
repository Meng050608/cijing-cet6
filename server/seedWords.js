// 统一完整六级大纲词库（2,947 词）：由二级索引与 12 个语境详情分片同步水合供 SQLite 与 MCP 使用
import {
  CEFR_TAGS,
  CET6_INDEX_ROWS,
  FULL_SYLLABUS_COUNT,
  SHARD_SIZE,
  SYLLABUS_TOPICS,
} from './vocab/cet6IndexData.js';
import {
  applyShardDetails,
  buildMeaningByWordMap,
  createIndexShellWords,
} from './syllabusHydrator.js';
import { CET6_DETAIL_SHARD as SHARD_0 } from './vocab/shards/cet6Detail_0.js';
import { CET6_DETAIL_SHARD as SHARD_1 } from './vocab/shards/cet6Detail_1.js';
import { CET6_DETAIL_SHARD as SHARD_2 } from './vocab/shards/cet6Detail_2.js';
import { CET6_DETAIL_SHARD as SHARD_3 } from './vocab/shards/cet6Detail_3.js';
import { CET6_DETAIL_SHARD as SHARD_4 } from './vocab/shards/cet6Detail_4.js';
import { CET6_DETAIL_SHARD as SHARD_5 } from './vocab/shards/cet6Detail_5.js';
import { CET6_DETAIL_SHARD as SHARD_6 } from './vocab/shards/cet6Detail_6.js';
import { CET6_DETAIL_SHARD as SHARD_7 } from './vocab/shards/cet6Detail_7.js';
import { CET6_DETAIL_SHARD as SHARD_8 } from './vocab/shards/cet6Detail_8.js';
import { CET6_DETAIL_SHARD as SHARD_9 } from './vocab/shards/cet6Detail_9.js';
import { CET6_DETAIL_SHARD as SHARD_10 } from './vocab/shards/cet6Detail_10.js';
import { CET6_DETAIL_SHARD as SHARD_11 } from './vocab/shards/cet6Detail_11.js';

const ALL_SHARDS = [
  SHARD_0,
  SHARD_1,
  SHARD_2,
  SHARD_3,
  SHARD_4,
  SHARD_5,
  SHARD_6,
  SHARD_7,
  SHARD_8,
  SHARD_9,
  SHARD_10,
  SHARD_11,
];

const meaningMap = buildMeaningByWordMap(CET6_INDEX_ROWS);
const hydratedWords = createIndexShellWords(CET6_INDEX_ROWS, SYLLABUS_TOPICS, CEFR_TAGS);
ALL_SHARDS.forEach((shardRows, shardIdx) => {
  applyShardDetails(hydratedWords, shardIdx, shardRows, SHARD_SIZE, meaningMap);
});

export const SEED_WORDS = hydratedWords.map(
  ({ id, is_custom, detail_loaded, confusable_json, ...dbWord }) => dbWord
);

export { CORE_SEED_WORDS } from './coreSeedWords.js';
export { FULL_SYLLABUS_COUNT };
