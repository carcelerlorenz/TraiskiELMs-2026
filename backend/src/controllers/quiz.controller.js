import pool from '../config/database.js';
import { dbErrorResponse } from '../utils/dbErrors.js';

// Older admin-only endpoints.

// Get all quizzes
export const getQuizzes = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM quizzes ORDER BY quiz_id DESC');
    res.json(rows);
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Get quizzes error:', error);
    res.status(500).json({ success: false, message: 'Error fetching quizzes' });
  }
};

// Create a new quiz
export const createQuiz = async (req, res) => {
  const { title, description, time_limit, subject_id } = req.body;
  if (!title || !subject_id) {
    return res.status(400).json({ success: false, message: 'Title and subject are required.' });
  }
  try {
    const [result] = await pool.query(
      'INSERT INTO quizzes (title, description, time_limit, subject_id, created_by) VALUES (?, ?, ?, ?, ?)',
      [title, description || null, time_limit || null, subject_id, req.user.user_id]
    );
    res.status(201).json({ message: 'Quiz created successfully', quizId: result.insertId });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Create quiz error:', error);
    res.status(500).json({ success: false, message: 'Error creating quiz' });
  }
};
