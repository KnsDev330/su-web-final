import { Router } from 'express';
import db from '../db.js';
import { auth } from '../middleware.js';
import { parsePositiveInt, isPlainObject, isValidOption } from '../validate.js';

const router = Router();

// public overview stats for homepage
router.get('/public-stats', async (req, res) => {
  const [[row]] = await db.execute(
    `SELECT (SELECT COUNT(*) FROM subjects) AS subjects,
            (SELECT COUNT(*) FROM topics) AS topics,
            (SELECT COUNT(*) FROM questions) AS questions,
            (SELECT COUNT(*) FROM results) AS attempts`
  );
  res.json(row);
});

// list subjects (with topic and question counts)
router.get('/subjects', async (req, res) => {
  const [rows] = await db.execute(
    `SELECT s.id, s.name, s.description,
            COUNT(DISTINCT t.id) AS topics,
            COUNT(q.id) AS questions
     FROM subjects s
     LEFT JOIN topics t ON t.subject_id = s.id
     LEFT JOIN questions q ON q.topic_id = t.id
     GROUP BY s.id ORDER BY s.name`
  );
  res.json(rows);
});

// list topics of a subject
router.get('/subjects/:id/topics', async (req, res) => {
  const subjectId = parsePositiveInt(req.params.id);
  if (!subjectId) return res.status(400).json({ error: 'Invalid subject ID' });

  const [[subject]] = await db.execute('SELECT id, name, description FROM subjects WHERE id = ?', [subjectId]);
  if (!subject) return res.status(404).json({ error: 'Subject not found' });

  const [topics] = await db.execute(
    `SELECT t.id, t.name, COUNT(q.id) AS questions
     FROM topics t LEFT JOIN questions q ON q.topic_id = t.id
     WHERE t.subject_id = ? GROUP BY t.id ORDER BY t.name`,
    [subjectId]
  );
  res.json({ subject, topics });
});

// questions of a topic (without the answers)
router.get('/topics/:id/questions', auth, async (req, res) => {
  const topicId = parsePositiveInt(req.params.id);
  if (!topicId) return res.status(400).json({ error: 'Invalid topic ID' });

  const [[topic]] = await db.execute(
    `SELECT t.id, t.name, s.name AS subject FROM topics t
     JOIN subjects s ON s.id = t.subject_id WHERE t.id = ?`,
    [topicId]
  );
  if (!topic) return res.status(404).json({ error: 'Topic not found' });

  const [questions] = await db.execute(
    'SELECT id, question, option_a, option_b, option_c, option_d FROM questions WHERE topic_id = ? ORDER BY id',
    [topicId]
  );
  res.json({ topic, questions });
});

// submit answers: { answers: { questionId: 'a' | 'b' | 'c' | 'd' } }
router.post('/topics/:id/submit', auth, async (req, res) => {
  const topicId = parsePositiveInt(req.params.id);
  if (!topicId) return res.status(400).json({ error: 'Invalid topic ID' });

  if (!isPlainObject(req.body) || !isPlainObject(req.body.answers)) {
    return res.status(400).json({ error: 'Answers must be an object' });
  }
  const answers = req.body.answers;

  const [[topic]] = await db.execute('SELECT id FROM topics WHERE id = ?', [topicId]);
  if (!topic) return res.status(404).json({ error: 'Topic not found' });

  const [questions] = await db.execute('SELECT id, correct FROM questions WHERE topic_id = ? ORDER BY id', [topicId]);
  if (!questions.length) return res.status(400).json({ error: 'This topic has no questions' });

  let answeredCount = 0;
  let score = 0;
  const review = questions.map((q) => {
    const key = String(q.id);
    const raw = Object.prototype.hasOwnProperty.call(answers, key) ? answers[key] : null;
    const chosen = isValidOption(raw) ? raw : null;
    if (chosen) answeredCount++;
    if (chosen === q.correct) score++;
    return { id: q.id, chosen, correct: q.correct };
  });

  if (answeredCount === 0) {
    return res.status(400).json({ error: 'Please answer at least one question before submitting' });
  }

  await db.execute('INSERT INTO results (user_id, topic_id, score, total) VALUES (?, ?, ?, ?)', [
    req.user.id,
    topicId,
    score,
    questions.length,
  ]);
  res.json({ score, total: questions.length, review });
});

// dashboard data for the logged-in user
router.get('/my-results', auth, async (req, res) => {
  const [results] = await db.execute(
    `SELECT r.id, r.score, r.total, r.created_at, t.name AS topic, s.name AS subject
     FROM results r JOIN topics t ON t.id = r.topic_id JOIN subjects s ON s.id = t.subject_id
     WHERE r.user_id = ? ORDER BY r.created_at DESC`,
    [req.user.id]
  );
  res.json(results);
});

export default router;
