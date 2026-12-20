// 六级大纲二级词库水合器：支持「超轻全量目录索引」秒级建表 + 「12 分片语境详情」按需水合
export function buildBlankSentence(exampleEn, targetWord) {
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

export function buildMeaningByWordMap(indexRows) {
  const map = new Map();
  for (const row of indexRows) {
    map.set(String(row[0]).toLowerCase(), `${row[3]} ${row[4]}`);
  }
  return map;
}

export function createIndexShellWords(indexRows, topics, cefrTags, bootWordMap = null) {
  return indexRows.map((row, idx) => {
    const id = idx + 1;
    if (bootWordMap && bootWordMap.has(id)) {
      return bootWordMap.get(id);
    }
    const [word, us, ukShort, pos, meaningZh, topicIdx, cefrIdx] = row;
    const topic = topics[topicIdx] || '学术与社会';
    const cefrTag = cefrTags[cefrIdx] || '六级大纲';
    const shortMeaning = String(meaningZh || '').split(/[；，]/)[0];

    return {
      id,
      word,
      phonetic_us: us,
      phonetic_uk: ukShort || us,
      pos,
      meaning_zh: meaningZh,
      cefr_tag: cefrTag,
      root_breakdown: `词形结构：${word}（${pos}，${word.length} 字母），结合例句语境整体记忆`,
      mnemonic: `置于「${topic}」语境中反复跟读例句，强化「${shortMeaning}」词义关联`,
      example_en: '',
      example_zh: '',
      blank_sentence: '',
      scene_key: 'syllabus_context',
      scene_caption: `${topic} · 六级大纲语境词卡`,
      confusable: [],
      confusable_json: '[]',
      topic,
      is_core: id <= 60 ? 1 : 0,
      is_custom: 0,
      detail_loaded: false,
    };
  });
}

export function applyShardDetails(wordsArray, shardIdx, shardRows, shardSize, meaningByWord) {
  const startIdx = shardIdx * shardSize;
  for (let i = 0; i < shardRows.length; i += 1) {
    const target = wordsArray[startIdx + i];
    const tuple = shardRows[i];
    if (!target || !tuple) continue;

    if (tuple.length === 6) {
      const [exampleEn, exampleZh, rootBreakdown, mnemonic, confusableObjs, blankSentence] = tuple;
      const confusable = Array.isArray(confusableObjs) ? confusableObjs : [];
      target.example_en = exampleEn;
      target.example_zh = exampleZh;
      target.root_breakdown = rootBreakdown;
      target.mnemonic = mnemonic;
      target.blank_sentence = blankSentence || buildBlankSentence(exampleEn, target.word);
      target.confusable = confusable;
      target.confusable_json = JSON.stringify(confusable);
      target.detail_loaded = true;
    } else {
      const [exampleEn, exampleZh, rootHint, confWords] = tuple;
      const shortMeaning = String(target.meaning_zh || '').split(/[；，]/)[0];
      target.example_en = exampleEn;
      target.example_zh = exampleZh;
      target.blank_sentence = buildBlankSentence(exampleEn, target.word);
      target.root_breakdown = rootHint
        ? `${rootHint} → ${target.meaning_zh}`
        : `词形结构：${target.word}（${target.pos}，${target.word.length} 字母），结合例句语境整体记忆`;
      target.mnemonic = rootHint
        ? `结合词缀提示与「${target.topic}」真题风例句，抓住核心义「${shortMeaning}」`
        : `置于「${target.topic}」语境中反复跟读例句，强化「${shortMeaning}」词义关联`;
      const confusable =
        Array.isArray(confWords) && meaningByWord
          ? confWords
              .map((cw) => {
                const cwMeaning = meaningByWord.get(String(cw).toLowerCase());
                if (!cwMeaning) return null;
                return {
                  word: cw,
                  meaning: cwMeaning,
                  tip: `形近区分：${target.word}（${shortMeaning}）vs ${cw}（${cwMeaning
                    .replace(/^[a-z./]+\s*/i, '')
                    .split(/[；，]/)[0]}）`,
                };
              })
              .filter(Boolean)
          : [];
      target.confusable = confusable;
      target.confusable_json = JSON.stringify(confusable);
      target.detail_loaded = true;
    }
  }
}
