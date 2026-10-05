import pool from "../config/database.js";
import { dbErrorResponse } from "../utils/dbErrors.js";

// Older admin-only endpoints (the portals use /api/teacher and /api/student).

// Get all assignments
export const getAssignments = async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM assignments ORDER BY assignment_id DESC");
    res.json(rows);
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error("Get assignments error:", error);
    res.status(500).json({ success: false, message: "Error fetching assignments" });
  }
};

// Create a new assignment
export const createAssignment = async (req, res) => {
  const { title, description, due_date, subject_id } = req.body;
  if (!title || !due_date || !subject_id) {
    return res.status(400).json({ success: false, message: "Title, due date and subject are required." });
  }
  try {
    const [result] = await pool.query(
      "INSERT INTO assignments (title, description, due_date, subject_id, created_by) VALUES (?, ?, ?, ?, ?)",
      [title, description || null, due_date, subject_id, req.user.user_id]
    );
    res.status(201).json({ message: "Assignment created successfully", assignmentId: result.insertId });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error("Create assignment error:", error);
    res.status(500).json({ success: false, message: "Error creating assignment" });
  }
};
