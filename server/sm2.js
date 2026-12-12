// SM-2 遗忘曲线间隔重复纯函数模块
// 所有日期均以本地 'YYYY-MM-DD HH:MM:SS' 格式落库，与 SQLite datetime('now', 'localtime') 完全一致

export const VALID_RATINGS = ['know', 'fuzzy', 'forget'];

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function formatLocalDateTime(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  return (
    `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ` +
    `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`
  );
}

export function formatLocalDate(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function addMinutes(date, minutes) {
  return new Date(date.getTime() + minutes * 60 * 1000);
}

function addDays(date, days) {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

export function describeInterval(intervalDays, rating) {
  if (rating === 'forget' || intervalDays <= 0) {
    return '10 分钟后回炉';
  }
  if (intervalDays < 1) {
    const hours = Math.max(1, Math.round(intervalDays * 24));
    return `${hours} 小时后巩固`;
  }
  const rounded = Math.round(intervalDays * 10) / 10;
  return `${rounded} 天后复习`;
}

/**
 * 计算单次背词评分后的 SM-2 记忆曲线新状态
 * @param {object} progress 当前 word_progress 记录
 * @param {'know'|'fuzzy'|'forget'} rating 评分档位
 * @param {Date} now 当前时间
 */
export function computeSm2Review(progress, rating, now = new Date()) {
  if (!VALID_RATINGS.includes(rating)) {
    throw new Error(`无效评分档位：${rating}`);
  }

  const prevStatus = progress?.status || 'new';
  const prevFamiliarity = Number(progress?.familiarity || 0);
  const prevReviewCount = Number(progress?.review_count || 0);
  const prevMistakeCount = Number(progress?.mistake_count || 0);
  const prevIntervalDays = Number(progress?.interval_days || 0);
  const prevEaseFactor = Number(progress?.ease_factor || 2.5);

  // 评分映射到 SM-2 质量分 q：认识=5，模糊=3，忘记=1
  const quality = rating === 'know' ? 5 : rating === 'fuzzy' ? 3 : 1;
  const efDelta = 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02);
  const nextEaseFactor = Math.round(Math.max(1.3, Math.min(3.0, prevEaseFactor + efDelta)) * 100) / 100;

  let nextIntervalDays = 0;
  let nextFamiliarity = prevFamiliarity;
  let nextStatus = prevStatus;
  let nextMistakeCount = prevMistakeCount;
  let nextReviewDate = now;

  if (rating === 'forget') {
    nextIntervalDays = 0;
    nextFamiliarity = prevFamiliarity > 0 ? Math.max(10, prevFamiliarity - 25) : 10;
    nextStatus = 'learning';
    nextMistakeCount = prevMistakeCount + 1;
    nextReviewDate = addMinutes(now, 10);
  } else if (rating === 'fuzzy') {
    nextIntervalDays =
      prevIntervalDays < 1
        ? 0.5
        : Math.max(1, Math.round(prevIntervalDays * 0.6 * 10) / 10);
    nextFamiliarity =
      prevFamiliarity >= 60
        ? Math.max(40, prevFamiliarity - 15)
        : Math.min(65, Math.max(25, prevFamiliarity + 20));
    nextStatus = 'fuzzy';
    nextMistakeCount = prevMistakeCount + 1;
    nextReviewDate = addDays(now, nextIntervalDays);
  } else {
    // rating === 'know'
    if (prevIntervalDays < 1) {
      nextIntervalDays = 1;
    } else if (prevIntervalDays < 6) {
      nextIntervalDays = 6;
    } else {
      nextIntervalDays = Math.min(180, Math.round(prevIntervalDays * nextEaseFactor));
    }
    nextFamiliarity = Math.min(100, prevFamiliarity === 0 ? 45 : prevFamiliarity + 35);
    nextStatus = nextFamiliarity >= 80 || nextIntervalDays >= 6 ? 'mastered' : 'learning';
    nextReviewDate = addDays(now, nextIntervalDays);
  }

  return {
    status: nextStatus,
    familiarity: nextFamiliarity,
    review_count: prevReviewCount + 1,
    mistake_count: nextMistakeCount,
    interval_days: nextIntervalDays,
    ease_factor: nextEaseFactor,
    last_reviewed_at: formatLocalDateTime(now),
    next_review_at: formatLocalDateTime(nextReviewDate),
    meta: {
      rating,
      previousStatus: prevStatus,
      nextStatus,
      previousFamiliarity: prevFamiliarity,
      nextFamiliarity,
      previousEaseFactor: Math.round(prevEaseFactor * 100) / 100,
      nextEaseFactor,
      previousIntervalDays: prevIntervalDays,
      nextIntervalDays,
      nextReviewAt: formatLocalDateTime(nextReviewDate),
      nextReviewLabel: describeInterval(nextIntervalDays, rating),
      requeueSuggested: rating === 'forget',
    },
  };
}

/**
 * 预估三档评分分别对应的下次复习间隔提示文案
 */
export function previewSm2Options(progress, now = new Date()) {
  return {
    forget: computeSm2Review(progress, 'forget', now).meta.nextReviewLabel,
    fuzzy: computeSm2Review(progress, 'fuzzy', now).meta.nextReviewLabel,
    know: computeSm2Review(progress, 'know', now).meta.nextReviewLabel,
  };
}
