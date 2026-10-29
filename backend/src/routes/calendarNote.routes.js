import express from "express";
import { createNote, deleteNote, listNotes, updateNote } from "../controllers/calendarNote.controller.js";
import { authenticateToken } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";

const router = express.Router();

// Personal calendar notes: each teacher or student sees only their own.
router.use(authenticateToken, requireRole("teacher", "student"));
router.get("/", listNotes);
router.post("/", createNote);
router.put("/:id", updateNote);
router.delete("/:id", deleteNote);

export default router;
