import express from "express";
import {
    getUsers,
    createUser,
    getUserById,
    updateUser,
    resetPassword,
    deactivateUser
} from "../controllers/user.controller.js";

import { authenticateToken } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";

const router = express.Router();


// GET ALL USERS
router.get(
    "/",
    authenticateToken,
    requireRole("admin"),
    getUsers
);


// CREATE USER
router.post(
    "/",
    authenticateToken,
    requireRole("admin"),
    createUser
);


// GET USER BY ID
router.get(
    "/:id",
    authenticateToken,
    requireRole("admin"),
    getUserById
);


// UPDATE USER
router.put(
    "/:id",
    authenticateToken,
    requireRole("admin"),
    updateUser
);


// RESET PASSWORD
router.post(
    "/:id/reset-password",
    authenticateToken,
    requireRole("admin"),
    resetPassword
);


// DEACTIVATE USER
router.put(
    "/:id/deactivate",
    authenticateToken,
    requireRole("admin"),
    deactivateUser
);


export default router;