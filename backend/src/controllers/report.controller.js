import pool from '../config/database.js';
import { dbErrorResponse } from '../utils/dbErrors.js';

// Older admin-only endpoints (the admin portal uses Reports & Logs).

// Get overall system/academic summary reports
export const getSystemReport = async (req, res) => {
  try {
    const [[counts]] = await pool.query(
      `SELECT (SELECT COUNT(*) FROM users) AS total_users,
              (SELECT COUNT(*) FROM subjects) AS total_subjects,
              (SELECT COUNT(*) FROM assignments WHERE assigned_at IS NOT NULL) AS total_assignments,
              (SELECT COUNT(*) FROM submissions) AS total_submissions`
    );

    res.json({
      totalUsers: counts.total_users,
      totalSubjects: counts.total_subjects,
      totalAssignments: counts.total_assignments,
      totalSubmissions: counts.total_submissions,
    });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('System report error:', error);
    res.status(500).json({ success: false, message: 'Error generating report' });
  }
};

// Get student performance report for a specific subject
export const getSubjectReport = async (req, res) => {
  const { subjectId } = req.params;
  try {
    const [rows] = await pool.query(
      `SELECT u.user_id AS student_id, CONCAT(u.first_name, ' ', u.last_name) AS name,
              COUNT(s.submission_id) AS submissions_count
       FROM submissions s
       JOIN assignments a ON a.assignment_id = s.assignment_id
       JOIN users u ON u.user_id = s.student_id
       WHERE a.subject_id = ? AND s.status <> 'draft'
       GROUP BY u.user_id, u.first_name, u.last_name
       ORDER BY name`,
      [subjectId]
    );
    res.json(rows);
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Subject report error:', error);
    res.status(500).json({ success: false, message: 'Error fetching subject report' });
  }
};
