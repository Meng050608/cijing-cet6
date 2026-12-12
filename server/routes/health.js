import { Router } from 'express';
import { db, getDbFilePath } from '../db.js';

const router = Router();

router.get('/health', (_req, res) => {
  const countRow = db.prepare('SELECT COUNT(*) AS count FROM words').get();
  const settingsRow = db.prepare('SELECT learner_name, daily_goal, accent, ai_mode FROM app_settings WHERE id = 1').get();

  res.json({
    ok: true,
    data: {
      service: 'cijing-cet6-api',
      version: '0.1.0',
      nodeVersion: process.version,
      sqliteReady: true,
      dbFile: getDbFilePath().split(/[\\/]/).slice(-2).join('/'),
      totalWords: Number(countRow?.count || 0),
      learnerName: settingsRow?.learner_name || '六级备考同学',
      dailyGoal: Number(settingsRow?.daily_goal || 10),
      aiMode: settingsRow?.ai_mode || 'builtin',
      timestamp: new Date().toISOString(),
    },
  });
});

router.get('/stats/summary', (_req, res) => {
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
  const mistakeCount = Number(
    db.prepare('SELECT COUNT(*) AS count FROM word_progress WHERE mistake_count > 0 OR status = ?').get('fuzzy')?.count || 0
  );
  const sessionsCount = Number(
    db.prepare('SELECT COUNT(*) AS count FROM study_sessions').get()?.count || 0
  );
  const settings = db.prepare('SELECT learner_name, daily_goal, accent, ai_mode FROM app_settings WHERE id = 1').get();

  res.json({
    ok: true,
    data: {
      totalWords,
      ...counts,
      mistakeCount,
      sessionsCount,
      learnerName: settings?.learner_name || '六级备考同学',
      dailyGoal: Number(settings?.daily_goal || 10),
      accent: settings?.accent || 'us',
      aiMode: settings?.ai_mode || 'builtin',
    },
  });
});

export default router;
