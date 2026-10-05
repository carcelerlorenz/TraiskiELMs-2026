import pool from '../config/database.js';
import { dbErrorResponse } from '../utils/dbErrors.js';

// Older admin-only endpoints (class schedules are set on each class).

// Get all schedules
export const getSchedules = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM schedules ORDER BY schedule_id DESC');
    res.json(rows);
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Get schedules error:', error);
    res.status(500).json({ success: false, message: 'Error fetching schedules' });
  }
};

// Create a new schedule
export const createSchedule = async (req, res) => {
  const { subject_id, teacher_id, day_of_week, start_time, end_time, room } = req.body;
  if (!subject_id || !day_of_week || !start_time || !end_time) {
    return res.status(400).json({ success: false, message: 'Subject, day, start time and end time are required.' });
  }
  try {
    const [result] = await pool.query(
      'INSERT INTO schedules (subject_id, teacher_id, day_of_week, start_time, end_time, room) VALUES (?, ?, ?, ?, ?, ?)',
      [subject_id, teacher_id || null, day_of_week, start_time, end_time, room || null]
    );
    res.status(201).json({ message: 'Schedule created successfully', scheduleId: result.insertId });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Create schedule error:', error);
    res.status(500).json({ success: false, message: 'Error creating schedule' });
  }
};
