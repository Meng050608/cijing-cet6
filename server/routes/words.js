import { Router } from 'express';
import { db } from '../db.js';

const router = Router();

function mapWordDto(row) {
  let confusable = [];
  try {
    confusable = JSON.parse(row.confusable_json || '[]');
  } catch {
    confusable = [];
  }

  return {
    id: row.id,
    word: row.word,
    phoneticUs: row.phonetic_us,
    phoneticUk: row.phonetic_uk,
    pos: row.pos,
    meaningZh: row.meaning_zh,
    cefrTag: row.cefr_tag,
    rootBreakdown: row.root_breakdown,
    mnemonic: row.mnemonic,
    exampleEn: row.example_en,
    exampleZh: row.example_zh,
    blankSentence: row.blank_sentence,
    sceneKey: row.scene_key,
    sceneCaption: row.scene_caption,
    topic: row.topic,
    confusable,
    progress: {
      status: row.status || 'new',
      familiarity: Number(row.familiarity || 0),
      reviewCount: Number(row.review_count || 0),
      mistakeCount: Number(row.mistake_count || 0),
      nextReviewAt: row.next_review_at || null,
    },
  };
}

router.get('/', (req, res) => {
  const search = String(req.query.search || '').trim();
  const topic = String(req.query.topic || '').trim();

  const clauses = [];
  const params = [];

  if (search) {
    clauses.push('(w.word LIKE ? OR w.meaning_zh LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }
  if (topic && topic !== '全部') {
    clauses.push('w.topic = ?');
    params.push(topic);
  }

  const whereSql = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = db.prepare(`
    SELECT
      w.*,
      p.status, p.familiarity, p.review_count, p.mistake_count, p.next_review_at
    FROM words w
    LEFT JOIN word_progress p ON p.word_id = w.id
    ${whereSql}
    ORDER BY w.id ASC
  `).all(...params);

  const topics = db.prepare('SELECT DISTINCT topic FROM words ORDER BY topic ASC').all().map((r) => r.topic);

  res.json({
    ok: true,
    data: {
      items: rows.map(mapWordDto),
      topics,
      total: rows.length,
    },
  });
});

export default router;
