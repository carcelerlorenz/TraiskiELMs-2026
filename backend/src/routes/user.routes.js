import express from "express";
import {
    getUsers,
    createUser,
    importUsers,
    setUserPhoto,
    getUserAvatar,
    unlockUser,
    deleteUser,
    removeUserAuthenticator,
    getUserById,
    updateUser,
    resetPassword,
    deactivateUser,
    checkAccountFields,
    getAdvisorySections
} from "../controllers/user.controller.js";

import { authenticateToken } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";
import { protectAdminAccounts, requireOwner } from "../middleware/owner.middleware.js";
import { approveBatch, closeBatch, getBatches, rejectBatch, requestBatch } from "../controllers/batch.controller.js";

const router = express.Router();


// ID PHOTO AS A PICTURE (any signed-in user)
router.get(
    "/:id/avatar",
    authenticateToken,
    getUserAvatar
);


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
    protectAdminAccounts,
    createUser
);


// WHAT THE ACCOUNT FORM CHECKS WHILE TYPING (username, school email, mobile number)
router.get(
    "/check",
    authenticateToken,
    requireRole("admin"),
    checkAccountFields
);


// IMPORT ACCOUNTS FROM A CLASS LIST
router.post(
    "/import",
    authenticateToken,
    requireRole("admin"),
    importUsers
);

// BATCH REGISTRATION: up to 50 students, made when the Super Admin approves
router.get("/batches", authenticateToken, requireRole("admin"), getBatches);
router.post("/batches", authenticateToken, requireRole("admin"), requestBatch);
router.post("/batches/:id/approve", authenticateToken, requireRole("admin"), requireOwner, approveBatch);
router.post("/batches/:id/reject", authenticateToken, requireRole("admin"), requireOwner, rejectBatch);
router.post("/batches/:id/close", authenticateToken, requireRole("admin"), closeBatch);

// THE SECTIONS A TEACHER'S ADVISORY IS CHOSEN FROM
router.get("/advisory-sections", authenticateToken, requireRole("admin"), getAdvisorySections);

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
    protectAdminAccounts,
    updateUser
);


// ID PHOTO
router.put(
    "/:id/photo",
    authenticateToken,
    requireRole("admin"),
    protectAdminAccounts,
    setUserPhoto
);

// UNLOCK AFTER WRONG PASSWORDS
router.post(
    "/:id/unlock",
    authenticateToken,
    requireRole("admin"),
    protectAdminAccounts,
    unlockUser
);

// REMOVE A LOST AUTHENTICATOR APP
router.post(
    "/:id/authenticator/remove",
    authenticateToken,
    requireRole("admin"),
    protectAdminAccounts,
    removeUserAuthenticator
);

// RESET PASSWORD
router.post(
    "/:id/reset-password",
    authenticateToken,
    requireRole("admin"),
    protectAdminAccounts,
    resetPassword
);


// DELETE AN UNUSED ACCOUNT (inactive, no school records)
router.delete(
    "/:id",
    authenticateToken,
    requireRole("admin"),
    protectAdminAccounts,
    deleteUser
);

// ARCHIVE USER (older path; PUT with status inactive does the same)
router.put(
    "/:id/deactivate",
    authenticateToken,
    requireRole("admin"),
    protectAdminAccounts,
    deactivateUser
);


export default router;