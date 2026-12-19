// 将紧凑元组格式的 2,887 词六级大纲水合为标准词条对象（供 Node SQLite 端与浏览器异步分包端共同复用）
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

export function hydrateSyllabusRows(rows, topics, coreWords = []) {
  const meaningByWord = new Map();
  for (const item of coreWords) {
    meaningByWord.set(item.word.toLowerCase(), `${item.pos} ${item.meaning_zh}`);
  }
  for (const row of rows) {
    meaningByWord.set(row[0].toLowerCase(), `${row[3]} ${row[4]}`);
  }

  return rows.map((row) => {
    const [word, us, uk, pos, meaningZh, topicIdx, exampleEn, exampleZh, isHighFreq, rootHint, confWords] = row;
    const topic = topics[topicIdx] || '学术与社会';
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
}
