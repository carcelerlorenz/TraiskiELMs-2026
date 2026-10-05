import pool from '../config/database.js';
import { dbErrorResponse } from '../utils/dbErrors.js';

// Older admin-only endpoints (students submit through /api/student).

// Get all submissions
export const getSubmissions = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM submissions ORDER BY submission_id DESC');
    res.json(rows);
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Get submissions error:', error);
    res.status(500).json({ success: false, message: 'Error fetching submissions' });
  }
};

// Record a written submission for a student
export const createSubmission = async (req, res) => {
  const { assignment_id, student_id, content } = req.body;
  if (!assignment_id || !student_id || !content) {
    return res.status(400).json({ success: false, message: 'Assignment, student and content are required.' });
  }
  try {
    const [result] = await pool.query(
      `INSERT INTO submissions (assignment_id, student_id, submission_text, status, attempts, submitted_at)
       VALUES (?, ?, ?, 'pending', 1, NOW())`,
      [assignment_id, student_id, content]
    );
    res.status(201).json({ message: 'Submission uploaded successfully', submissionId: result.insertId });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: 'This student already has a submission for the assignment.' });
    }
    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({ success: false, message: 'The assignment or student does not exist.' });
    }
    if (dbErrorResponse(res, error)) return;
    console.error('Create submission error:', error);
    res.status(500).json({ success: false, message: 'Error creating submission' });
  }
};
