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
    deactivateUser
} from "../controllers/user.controller.js";

import { authenticateToken } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";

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
    createUser
);


// IMPORT ACCOUNTS FROM A CLASS LIST
router.post(
    "/import",
    authenticateToken,
    requireRole("admin"),
    importUsers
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


// ID PHOTO
router.put(
    "/:id/photo",
    authenticateToken,
    requireRole("admin"),
    setUserPhoto
);

// UNLOCK AFTER WRONG PASSWORDS
router.post(
    "/:id/unlock",
    authenticateToken,
    requireRole("admin"),
    unlockUser
);

// REMOVE A LOST AUTHENTICATOR APP
router.post(
    "/:id/authenticator/remove",
    authenticateToken,
    requireRole("admin"),
    removeUserAuthenticator
);

// RESET PASSWORD
router.post(
    "/:id/reset-password",
    authenticateToken,
    requireRole("admin"),
    resetPassword
);


// DELETE AN UNUSED ACCOUNT (inactive, no school records)
router.delete(
    "/:id",
    authenticateToken,
    requireRole("admin"),
    deleteUser
);

// DEACTIVATE USER
router.put(
    "/:id/deactivate",
    authenticateToken,
    requireRole("admin"),
    deactivateUser
);


export default router;