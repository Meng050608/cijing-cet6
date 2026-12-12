export function speakText(text, accent = 'us', rate = 0.92) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text) {
    return false;
  }
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = accent === 'uk' ? 'en-GB' : 'en-US';
  utter.rate = rate;
  window.speechSynthesis.speak(utter);
  return true;
}

export function stopSpeaking() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export const STATUS_META = {
  new: { label: '未学', tone: 'neutral' },
  learning: { label: '学习中', tone: 'sage' },
  fuzzy: { label: '模糊', tone: 'amber' },
  mastered: { label: '已掌握', tone: 'mastered' },
};

export function formatShortTime(dateStr) {
  if (!dateStr) return '尚未安排';
  // 形如 '2026-12-12 23:55:00' -> '12-12 23:55'
  const parts = String(dateStr).split(' ');
  if (parts.length !== 2) return dateStr;
  return `${parts[0].slice(5)} ${parts[1].slice(0, 5)}`;
}

/**
 * 将英文例句中的目标词（含常见屈折词形）拆分为高亮片段数组
 */
export function highlightWordParts(sentence, targetWord) {
  if (!sentence || !targetWord) return [{ text: sentence || '', match: false }];
  const escaped = targetWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const stem = escaped.length > 5 && escaped.endsWith('e') ? escaped.slice(0, -1) : escaped;
  const regex = new RegExp(`(\\b(?:${escaped}|${stem})(?:s|es|ed|d|ing|er|ly)?\\b)`, 'gi');
  const tokens = sentence.split(regex);
  return tokens
    .filter((t) => t.length > 0)
    .map((token, idx) => ({
      key: idx,
      text: token,
      match: regex.test(token) && ((regex.lastIndex = 0) || true),
    }));
}

/**
 * 在微短文段落中同时识别并高亮多个目标单词（含常见词尾变化），供点击划词查看释义
 */
export function tokenizePassageWithWords(paragraph, wordItems = []) {
  if (!paragraph || !Array.isArray(wordItems) || wordItems.length === 0) {
    return [{ key: 0, text: paragraph || '', wordItem: null }];
  }

  const entries = wordItems
    .filter((item) => item && item.word)
    .map((item) => {
      const raw = String(item.word).trim();
      const escaped = raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const stem =
        escaped.length > 5 && escaped.endsWith('e')
          ? escaped.slice(0, -1)
          : escaped.length > 5 && escaped.endsWith('y')
            ? escaped.slice(0, -1)
            : escaped;
      const pattern = `(?:${escaped}|${stem})(?:s|es|ies|ed|d|ing|er|ly)?`;
      return {
        item,
        rawLower: raw.toLowerCase(),
        pattern,
        matcher: new RegExp(`^${pattern}$`, 'i'),
      };
    })
    .sort((a, b) => b.rawLower.length - a.rawLower.length);

  if (entries.length === 0) {
    return [{ key: 0, text: paragraph, wordItem: null }];
  }

  const unionRegex = new RegExp(
    `(\\b(?:${entries.map((e) => e.pattern).join('|')})\\b)`,
    'gi'
  );

  return paragraph
    .split(unionRegex)
    .filter((seg) => seg.length > 0)
    .map((seg, idx) => {
      const hit = entries.find((e) => e.matcher.test(seg));
      return {
        key: idx,
        text: seg,
        wordItem: hit ? hit.item : null,
      };
    });
}
