import { Router } from 'express';
import db from '../db.js';
import { auth, admin } from '../middleware.js';
import { isPlainObject, parsePositiveInt, cleanString, isValidOption } from '../validate.js';

const router = Router();
router.use(auth, admin);

router.get('/stats', async (req, res) => {
  const [[row]] = await db.execute(
    `SELECT (SELECT COUNT(*) FROM users) AS users,
            (SELECT COUNT(*) FROM subjects) AS subjects,
            (SELECT COUNT(*) FROM topics) AS topics,
            (SELECT COUNT(*) FROM questions) AS questions,
            (SELECT COUNT(*) FROM results) AS attempts`
  );
  res.json(row);
});

// ---- subjects ----
router.post('/subjects', async (req, res) => {
  if (!isPlainObject(req.body)) return res.status(400).json({ error: 'Invalid request body' });
  const name = cleanString(req.body.name, { min: 1, max: 100 });
  const description = cleanString(req.body.description ?? '', { min: 0, max: 255 });
  if (!name) return res.status(400).json({ error: 'Subject name must be 1-100 characters' });
  if (description === null) return res.status(400).json({ error: 'Description must be at most 255 characters' });

  await db.execute('INSERT INTO subjects (name, description) VALUES (?, ?)', [name, description]);
  res.status(201).json({ ok: true });
});

router.put('/subjects/:id', async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid subject ID' });
  if (!isPlainObject(req.body)) return res.status(400).json({ error: 'Invalid request body' });

  const name = cleanString(req.body.name, { min: 1, max: 100 });
  const description = cleanString(req.body.description ?? '', { min: 0, max: 255 });
  if (!name) return res.status(400).json({ error: 'Subject name must be 1-100 characters' });
  if (description === null) return res.status(400).json({ error: 'Description must be at most 255 characters' });

  const [r] = await db.execute('UPDATE subjects SET name = ?, description = ? WHERE id = ?', [name, description, id]);
  if (!r.affectedRows) return res.status(404).json({ error: 'Subject not found' });
  res.json({ ok: true });
});

router.delete('/subjects/:id', async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid subject ID' });

  const [r] = await db.execute('DELETE FROM subjects WHERE id = ?', [id]);
  if (!r.affectedRows) return res.status(404).json({ error: 'Subject not found' });
  res.json({ ok: true });
});

// ---- topics ----
router.get('/topics', async (req, res) => {
  const [rows] = await db.execute(
    `SELECT t.id, t.name, t.subject_id, s.name AS subject, COUNT(q.id) AS questions
     FROM topics t JOIN subjects s ON s.id = t.subject_id
     LEFT JOIN questions q ON q.topic_id = t.id
     GROUP BY t.id ORDER BY s.name, t.name`
  );
  res.json(rows);
});

router.post('/topics', async (req, res) => {
  if (!isPlainObject(req.body)) return res.status(400).json({ error: 'Invalid request body' });
  const subjectId = parsePositiveInt(req.body.subject_id);
  const name = cleanString(req.body.name, { min: 1, max: 100 });
  if (!subjectId) return res.status(400).json({ error: 'Valid subject_id is required' });
  if (!name) return res.status(400).json({ error: 'Topic name must be 1-100 characters' });

  try {
    await db.execute('INSERT INTO topics (subject_id, name) VALUES (?, ?)', [subjectId, name]);
  } catch (err) {
    if (err.code === 'ER_NO_REFERENCED_ROW_2') return res.status(400).json({ error: 'Subject not found' });
    throw err;
  }
  res.status(201).json({ ok: true });
});

router.put('/topics/:id', async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid topic ID' });
  if (!isPlainObject(req.body)) return res.status(400).json({ error: 'Invalid request body' });

  const subjectId = parsePositiveInt(req.body.subject_id);
  const name = cleanString(req.body.name, { min: 1, max: 100 });
  if (!subjectId) return res.status(400).json({ error: 'Valid subject_id is required' });
  if (!name) return res.status(400).json({ error: 'Topic name must be 1-100 characters' });

  let r;
  try {
    [r] = await db.execute('UPDATE topics SET subject_id = ?, name = ? WHERE id = ?', [subjectId, name, id]);
  } catch (err) {
    if (err.code === 'ER_NO_REFERENCED_ROW_2') return res.status(400).json({ error: 'Subject not found' });
    throw err;
  }
  if (!r.affectedRows) return res.status(404).json({ error: 'Topic not found' });
  res.json({ ok: true });
});

router.delete('/topics/:id', async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid topic ID' });

  const [r] = await db.execute('DELETE FROM topics WHERE id = ?', [id]);
  if (!r.affectedRows) return res.status(404).json({ error: 'Topic not found' });
  res.json({ ok: true });
});

// ---- questions ----
router.get('/topics/:id/questions', async (req, res) => {
  const topicId = parsePositiveInt(req.params.id);
  if (!topicId) return res.status(400).json({ error: 'Invalid topic ID' });

  const [rows] = await db.execute(
    'SELECT id, topic_id, question, option_a, option_b, option_c, option_d, correct FROM questions WHERE topic_id = ? ORDER BY id',
    [topicId]
  );
  res.json(rows);
});

function validateQuestionBody(body) {
  const question = cleanString(body.question, { min: 1, max: 500 });
  const option_a = cleanString(body.option_a, { min: 1, max: 255 });
  const option_b = cleanString(body.option_b, { min: 1, max: 255 });
  const option_c = cleanString(body.option_c, { min: 1, max: 255 });
  const option_d = cleanString(body.option_d, { min: 1, max: 255 });
  const correct = body.correct;

  if (!question) return { error: 'Question must be 1-500 characters' };
  if (!option_a || !option_b || !option_c || !option_d) {
    return { error: 'All four options must be 1-255 characters' };
  }
  if (!isValidOption(correct)) return { error: 'Correct option must be a, b, c, or d' };
  return { question, option_a, option_b, option_c, option_d, correct };
}

router.post('/questions', async (req, res) => {
  if (!isPlainObject(req.body)) return res.status(400).json({ error: 'Invalid request body' });
  const topicId = parsePositiveInt(req.body.topic_id);
  if (!topicId) return res.status(400).json({ error: 'Valid topic_id is required' });

  const parsed = validateQuestionBody(req.body);
  if (parsed.error) return res.status(400).json({ error: parsed.error });

  try {
    await db.execute(
      `INSERT INTO questions (topic_id, question, option_a, option_b, option_c, option_d, correct)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [topicId, parsed.question, parsed.option_a, parsed.option_b, parsed.option_c, parsed.option_d, parsed.correct]
    );
  } catch (err) {
    if (err.code === 'ER_NO_REFERENCED_ROW_2') return res.status(400).json({ error: 'Topic not found' });
    throw err;
  }
  res.status(201).json({ ok: true });
});

router.put('/questions/:id', async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid question ID' });
  if (!isPlainObject(req.body)) return res.status(400).json({ error: 'Invalid request body' });

  const parsed = validateQuestionBody(req.body);
  if (parsed.error) return res.status(400).json({ error: parsed.error });

  const [r] = await db.execute(
    `UPDATE questions SET question = ?, option_a = ?, option_b = ?, option_c = ?, option_d = ?, correct = ?
     WHERE id = ?`,
    [parsed.question, parsed.option_a, parsed.option_b, parsed.option_c, parsed.option_d, parsed.correct, id]
  );
  if (!r.affectedRows) return res.status(404).json({ error: 'Question not found' });
  res.json({ ok: true });
});

router.delete('/questions/:id', async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid question ID' });

  const [r] = await db.execute('DELETE FROM questions WHERE id = ?', [id]);
  if (!r.affectedRows) return res.status(404).json({ error: 'Question not found' });
  res.json({ ok: true });
});

// ---- users & results ----
router.get('/users', async (req, res) => {
  const [rows] = await db.execute(
    `SELECT u.id, u.name, u.email, u.role, u.created_at, COUNT(r.id) AS attempts
     FROM users u LEFT JOIN results r ON r.user_id = u.id GROUP BY u.id ORDER BY u.id`
  );
  res.json(rows);
});

router.delete('/users/:id', async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid user ID' });
  if (id === req.user.id) return res.status(400).json({ error: "You can't delete yourself" });

  const [[target]] = await db.execute('SELECT id, role FROM users WHERE id = ?', [id]);
  if (!target) return res.status(404).json({ error: 'User not found' });
  if (target.role === 'admin') return res.status(403).json({ error: 'Cannot delete admin accounts' });

  await db.execute('DELETE FROM users WHERE id = ?', [id]);
  res.json({ ok: true });
});

router.get('/results', async (req, res) => {
  const [rows] = await db.execute(
    `SELECT r.id, r.score, r.total, r.created_at, u.name AS user, t.name AS topic, s.name AS subject
     FROM results r JOIN users u ON u.id = r.user_id
     JOIN topics t ON t.id = r.topic_id JOIN subjects s ON s.id = t.subject_id
     ORDER BY r.created_at DESC LIMIT 100`
  );
  res.json(rows);
});

export default router;
