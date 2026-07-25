const crypto = require("crypto");
const User = require("../models/User");
const sendEmail = require("../utils/sendEmail");
const { generateToken, sendTokenCookie } = require("../utils/generateToken");

const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_TIME = 15 * 60 * 1000;

async function register(req, res, next) {
    try {
        const { name, email, password, phone } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ message: "Name, email, and password are required." });
        }

        if (password.length < 8) {
            return res.status(400).json({ message: "Password must be at least 8 characters." });
        }

        const existing = await User.findOne({ email });
        if (existing) {
            return res.status(400).json({ message: "An account with this email already exists." });
        }

        const user = await User.create({ name, email, password, phone, role: "customer" });

        const rawToken = user.createVerificationToken();
        await user.save({ validateBeforeSave: false });

        const verifyUrl = `${process.env.CLIENT_URL}/verify-email?token=${rawToken}`;

        try {
            await sendEmail({
                to: user.email,
                subject: "Verify your Roselle Algérie account",
                html: `<p>Hi ${user.name},</p><p>Please verify your email by clicking the link below:</p><p><a href="${verifyUrl}">${verifyUrl}</a></p><p>This link expires in 24 hours.</p>`
            });
        } catch (emailError) {
            console.error("Verification email failed to send:", emailError.message);
        }

        res.status(201).json({
            message: "Account created. Check your email to verify your account."
        });
    } catch (error) {
        next(error);
    }
}

async function verifyEmail(req, res, next) {
    try {
        const { token } = req.query;
        if (!token) {
            return res.status(400).json({ message: "Verification token missing." });
        }

        const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

        const user = await User.findOne({
            verificationToken: hashedToken,
            verificationTokenExpires: { $gt: Date.now() }
        });

        if (!user) {
            return res.status(400).json({ message: "Invalid or expired verification link." });
        }

        user.isVerified = true;
        user.verificationToken = undefined;
        user.verificationTokenExpires = undefined;
        await user.save({ validateBeforeSave: false });

        res.json({ message: "Email verified. You can now log in." });
    } catch (error) {
        next(error);
    }
}

async function login(req, res, next) {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: "Email and password are required." });
        }

        const user = await User.findOne({ email }).select("+password");

        if (!user) {
            return res.status(401).json({ message: "Invalid email or password." });
        }

        if (user.isLocked()) {
            const minutesLeft = Math.ceil((user.lockUntil - Date.now()) / 60000);
            return res.status(423).json({ message: `Account locked. Try again in ${minutesLeft} minute(s).` });
        }

        const isMatch = await user.matchPassword(password);

        if (!isMatch) {
            user.loginAttempts += 1;
            if (user.loginAttempts >= MAX_LOGIN_ATTEMPTS) {
                user.lockUntil = Date.now() + LOCK_TIME;
                user.loginAttempts = 0;
            }
            await user.save({ validateBeforeSave: false });
            return res.status(401).json({ message: "Invalid email or password." });
        }

        if (!user.isVerified) {
            return res.status(403).json({ message: "Please verify your email before logging in." });
        }

        user.loginAttempts = 0;
        user.lockUntil = undefined;
        await user.save({ validateBeforeSave: false });

        const token = generateToken(user._id);
        sendTokenCookie(res, token);

        res.json({
            message: "Logged in successfully.",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        next(error);
    }
}

async function adminLogin(req, res, next) {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email, role: "admin" }).select("+password");

        if (!user) {
            return res.status(401).json({ message: "Invalid admin credentials." });
        }

        if (user.isLocked()) {
            const minutesLeft = Math.ceil((user.lockUntil - Date.now()) / 60000);
            return res.status(423).json({ message: `Account locked. Try again in ${minutesLeft} minute(s).` });
        }

        const isMatch = await user.matchPassword(password);

        if (!isMatch) {
            user.loginAttempts += 1;
            if (user.loginAttempts >= MAX_LOGIN_ATTEMPTS) {
                user.lockUntil = Date.now() + LOCK_TIME;
                user.loginAttempts = 0;
            }
            await user.save({ validateBeforeSave: false });
            return res.status(401).json({ message: "Invalid admin credentials." });
        }

        user.loginAttempts = 0;
        await user.save({ validateBeforeSave: false });

        const token = generateToken(user._id);
        sendTokenCookie(res, token);

        res.json({
            message: "Admin logged in.",
            token,
            user: { id: user._id, name: user.name, email: user.email, role: user.role }
        });
    } catch (error) {
        next(error);
    }
}

function logout(req, res) {
    res.clearCookie("token");
    res.json({ message: "Logged out successfully." });
}

async function forgotPassword(req, res, next) {
    try {
        const { email } = req.body;
        const user = await User.findOne({ email });

        if (!user) {
            return res.json({ message: "If an account exists for this email, a reset link has been sent." });
        }

        const rawToken = user.createPasswordResetToken();
        await user.save({ validateBeforeSave: false });

        const resetUrl = `${process.env.CLIENT_URL}/reset-password?token=${rawToken}`;

        try {
            await sendEmail({
                to: user.email,
                subject: "Reset your Roselle Algérie password",
                html: `<p>Hi ${user.name},</p><p>Click the link below to reset your password. This link expires in 1 hour.</p><p><a href="${resetUrl}">${resetUrl}</a></p><p>If you didn't request this, ignore this email.</p>`
            });
        } catch (emailError) {
            user.resetPasswordToken = undefined;
            user.resetPasswordExpires = undefined;
            await user.save({ validateBeforeSave: false });
            return res.status(500).json({ message: "Could not send reset email. Try again later." });
        }

        res.json({ message: "If an account exists for this email, a reset link has been sent." });
    } catch (error) {
        next(error);
    }
}

async function resetPassword(req, res, next) {
    try {
        const { token, password } = req.body;

        if (!token || !password) {
            return res.status(400).json({ message: "Token and new password are required." });
        }

        if (password.length < 8) {
            return res.status(400).json({ message: "Password must be at least 8 characters." });
        }

        const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

        const user = await User.findOne({
            resetPasswordToken: hashedToken,
            resetPasswordExpires: { $gt: Date.now() }
        });

        if (!user) {
            return res.status(400).json({ message: "Invalid or expired reset link." });
        }

        user.password = password;
        user.resetPasswordToken = undefined;
        user.resetPasswordExpires = undefined;
        await user.save();

        res.json({ message: "Password reset successfully. You can now log in." });
    } catch (error) {
        next(error);
    }
}

async function getMe(req, res) {
    res.json({
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        phone: req.user.phone,
        address: req.user.address,
        role: req.user.role
    });
}

module.exports = {
    register,
    verifyEmail,
    login,
    adminLogin,
    logout,
    forgotPassword,
    resetPassword,
    getMe
};
