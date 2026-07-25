const express = require("express");
const router = express.Router();
const rateLimit = require("express-rate-limit");
const {
    register,
    verifyEmail,
    login,
    adminLogin,
    logout,
    forgotPassword,
    resetPassword,
    getMe
} = require("../controllers/authController");
const { protect } = require("../middleware/auth");

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: { message: "Too many attempts. Please try again later." }
});

router.post("/register", authLimiter, register);
router.get("/verify-email", verifyEmail);
router.post("/login", authLimiter, login);
router.post("/admin/login", authLimiter, adminLogin);
router.post("/logout", logout);
router.post("/forgot-password", authLimiter, forgotPassword);
router.post("/reset-password", authLimiter, resetPassword);
router.get("/me", protect, getMe);

module.exports = router;
