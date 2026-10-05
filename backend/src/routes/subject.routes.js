import express from "express";

import {
    getSubjects,
    getSubjectById,
    createSubject,
    updateSubject,
    deleteSubject
} from "../controllers/subject.controller.js";

import { authenticateToken } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";
const router = express.Router();


// GET ALL SUBJECTS
router.get(
    "/",
    authenticateToken,
    getSubjects
);


// GET SUBJECT BY ID
router.get(
    "/:id",
    authenticateToken,
    getSubjectById
);


// CREATE SUBJECT
router.post(
    "/",
    authenticateToken,
    requireRole("admin"),
    createSubject
);


// UPDATE SUBJECT
router.put(
    "/:id",
    authenticateToken,
    requireRole("admin"),
    updateSubject
);


// DELETE SUBJECT
router.delete(
    "/:id",
    authenticateToken,
    requireRole("admin"),
    deleteSubject
);


export default router;