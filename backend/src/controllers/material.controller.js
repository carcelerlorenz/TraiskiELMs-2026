import pool from '../config/database.js';
import { dbErrorResponse } from '../utils/dbErrors.js';

// Older admin-only endpoints (materials are managed in Content Monitoring).

// Get all learning materials
export const getMaterials = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM materials ORDER BY material_id DESC');
    res.json(rows);
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Get materials error:', error);
    res.status(500).json({ success: false, message: 'Error fetching materials' });
  }
};

// Create a new material
export const createMaterial = async (req, res) => {
  const { title, file_name, description, subject_id } = req.body;
  if (!title || !subject_id) {
    return res.status(400).json({ success: false, message: 'Title and subject are required.' });
  }
  try {
    const [result] = await pool.query(
      'INSERT INTO materials (title, file_name, description, subject_id, uploaded_by) VALUES (?, ?, ?, ?, ?)',
      [title, file_name || null, description || null, subject_id, req.user.user_id]
    );
    res.status(201).json({ message: 'Material added successfully', materialId: result.insertId });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Create material error:', error);
    res.status(500).json({ success: false, message: 'Error creating material' });
  }
};
