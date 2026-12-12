import { Router } from 'express';
import { db, getDbFilePath } from '../db.js';
import { formatLocalDate, formatLocalDateTime } from '../sm2.js';

const router = Router();

export function getStatsSummary() {
  const now = new Date();
  const nowStr = formatLocalDateTime(now);
  const todayStr = formatLocalDate(now);

  const statusRows = db.prepare(`
    SELECT status, COUNT(*) AS count
    FROM word_progress
    GROUP BY status
  `).all();

  const counts = { new: 0, learning: 0, fuzzy: 0, mastered: 0 };
  for (const row of statusRows) {
    if (row.status in counts) {
      counts[row.status] = Number(row.count);
    }
  }

  const totalWords = counts.new + counts.learning + counts.fuzzy + counts.mastered;
  const studiedWords = counts.learning + counts.fuzzy + counts.mastered;

  const mistakeCount = Number(
    db.prepare('SELECT COUNT(*) AS count FROM word_progress WHERE mistake_count > 0 OR status = ?').get('fuzzy')?.count || 0
  );
  const sessionsCount = Number(
    db.prepare('SELECT COUNT(*) AS count FROM study_sessions').get()?.count || 0
  );
  const reviewedToday = Number(
    db.prepare(`
      SELECT COUNT(*) AS count
      FROM word_progress
      WHERE last_reviewed_at IS NOT NULL AND substr(last_reviewed_at, 1, 10) = ?
    `).get(todayStr)?.count || 0
  );
  const dueCount = Number(
    db.prepare(`
      SELECT COUNT(*) AS count
      FROM word_progress
      WHERE status != 'new' AND next_review_at IS NOT NULL AND next_review_at <= ?
    `).get(nowStr)?.count || 0
  );
  const avgRow = db.prepare(`
    SELECT AVG(familiarity) AS avg_fam
    FROM word_progress
    WHERE status != 'new'
  `).get();
  const avgFamiliarity = studiedWords > 0 ? Math.round(Number(avgRow?.avg_fam || 0)) : 0;

  const settings = db.prepare(`
    SELECT learner_name, daily_goal, accent, ai_mode, llm_base_url, llm_model, llm_api_key
    FROM app_settings
    WHERE id = 1
  `).get();

  const dailyGoal = Number(settings?.daily_goal || 10);

  return {
    totalWords,
    studiedWords,
    ...counts,
    mistakeCount,
    sessionsCount,
    reviewedToday,
    dueCount,
    remainingDailyGoal: Math.max(0, dailyGoal - reviewedToday),
    avgFamiliarity,
    learnerName: settings?.learner_name || '六级备考同学',
    dailyGoal,
    accent: settings?.accent || 'us',
    aiMode: settings?.ai_mode || 'builtin',
    hasApiKey: Boolean(settings?.llm_api_key && settings.llm_api_key.trim()),
  };
}

router.get('/health', (_req, res) => {
  const summary = getStatsSummary();

  res.json({
    ok: true,
    data: {
      service: 'cijing-cet6-api',
      version: '0.3.0',
      nodeVersion: process.version,
      sqliteReady: true,
      dbFile: getDbFilePath().split(/[\\/]/).slice(-2).join('/'),
      totalWords: summary.totalWords,
      dueCount: summary.dueCount,
      reviewedToday: summary.reviewedToday,
      learnerName: summary.learnerName,
      dailyGoal: summary.dailyGoal,
      accent: summary.accent,
      aiMode: summary.aiMode,
      timestamp: new Date().toISOString(),
    },
  });
});

router.get('/stats/summary', (_req, res) => {
  res.json({
    ok: true,
    data: getStatsSummary(),
  });
});

router.get('/settings', (_req, res) => {
  const row = db.prepare(`
    SELECT learner_name, daily_goal, accent, ai_mode, llm_base_url, llm_model, llm_api_key, updated_at
    FROM app_settings
    WHERE id = 1
  `).get();

  res.json({
    ok: true,
    data: {
      learnerName: row?.learner_name || '六级备考同学',
      dailyGoal: Number(row?.daily_goal || 10),
      accent: row?.accent || 'us',
      aiMode: row?.ai_mode || 'builtin',
      llmBaseUrl: row?.llm_base_url || '',
      llmModel: row?.llm_model || '',
      hasApiKey: Boolean(row?.llm_api_key && row.llm_api_key.trim()),
      updatedAt: row?.updated_at || null,
    },
  });
});

router.put('/settings', (req, res) => {
  const body = req.body || {};
  const current = db.prepare('SELECT * FROM app_settings WHERE id = 1').get();

  const nextDailyGoal =
    body.dailyGoal !== undefined ? Number(body.dailyGoal) : Number(current?.daily_goal || 10);
  if (!Number.isInteger(nextDailyGoal) || nextDailyGoal < 5 || nextDailyGoal > 30) {
    return res.status(400).json({
      ok: false,
      error: { code: 'INVALID_DAILY_GOAL', message: '每日背词目标需为 5 到 30 之间的整数' },
    });
  }

  const nextAccent = body.accent !== undefined ? String(body.accent) : current?.accent || 'us';
  if (!['us', 'uk'].includes(nextAccent)) {
    return res.status(400).json({
      ok: false,
      error: { code: 'INVALID_ACCENT', message: '发音偏好仅支持美音（us）或英音（uk）' },
    });
  }

  let nextLearnerName = current?.learner_name || '六级备考同学';
  if (body.learnerName !== undefined) {
    const trimmed = String(body.learnerName).trim();
    if (!trimmed) {
      return res.status(400).json({
        ok: false,
        error: { code: 'EMPTY_LEARNER_NAME', message: '学习称呼不能为空，请输入 1–20 个字符' },
      });
    }
    if (trimmed.length > 20) {
      return res.status(400).json({
        ok: false,
        error: { code: 'LEARNER_NAME_TOO_LONG', message: '学习称呼长度请控制在 20 个字符以内' },
      });
    }
    nextLearnerName = trimmed;
  }

  const nextAiMode =
    body.aiMode !== undefined ? String(body.aiMode).trim() : current?.ai_mode || 'builtin';
  if (!['builtin', 'custom_llm'].includes(nextAiMode)) {
    return res.status(400).json({
      ok: false,
      error: { code: 'INVALID_AI_MODE', message: 'AI 串词引擎模式仅支持 builtin 或 custom_llm' },
    });
  }

  let nextBaseUrl = current?.llm_base_url || '';
  if (body.llmBaseUrl !== undefined) {
    const trimmedUrl = String(body.llmBaseUrl).trim();
    if (trimmedUrl && !/^https?:\/\/.+/i.test(trimmedUrl)) {
      return res.status(400).json({
        ok: false,
        error: { code: 'INVALID_LLM_URL', message: '接口地址需以 http:// 或 https:// 开头' },
      });
    }
    if (trimmedUrl.length > 200) {
      return res.status(400).json({
        ok: false,
        error: { code: 'LLM_URL_TOO_LONG', message: '接口地址长度请控制在 200 个字符以内' },
      });
    }
    nextBaseUrl = trimmedUrl;
  }

  let nextModel = current?.llm_model || '';
  if (body.llmModel !== undefined) {
    const trimmedModel = String(body.llmModel).trim();
    if (trimmedModel.length > 80) {
      return res.status(400).json({
        ok: false,
        error: { code: 'LLM_MODEL_TOO_LONG', message: '模型名称长度请控制在 80 个字符以内' },
      });
    }
    nextModel = trimmedModel;
  }

  let nextApiKey = current?.llm_api_key || '';
  if (body.clearApiKey === true) {
    nextApiKey = '';
  } else if (typeof body.llmApiKey === 'string' && body.llmApiKey.trim()) {
    nextApiKey = body.llmApiKey.trim();
  }

  const nowStr = formatLocalDateTime(new Date());

  db.prepare(`
    UPDATE app_settings
    SET learner_name = @learner_name,
        daily_goal = @daily_goal,
        accent = @accent,
        ai_mode = @ai_mode,
        llm_base_url = @llm_base_url,
        llm_model = @llm_model,
        llm_api_key = @llm_api_key,
        updated_at = @updated_at
    WHERE id = 1
  `).run({
    learner_name: nextLearnerName,
    daily_goal: nextDailyGoal,
    accent: nextAccent,
    ai_mode: nextAiMode,
    llm_base_url: nextBaseUrl,
    llm_model: nextModel,
    llm_api_key: nextApiKey,
    updated_at: nowStr,
  });

  return res.json({
    ok: true,
    data: {
      learnerName: nextLearnerName,
      dailyGoal: nextDailyGoal,
      accent: nextAccent,
      aiMode: nextAiMode,
      llmBaseUrl: nextBaseUrl,
      llmModel: nextModel,
      hasApiKey: Boolean(nextApiKey),
      updatedAt: nowStr,
      summary: getStatsSummary(),
    },
  });
});

export default router;
