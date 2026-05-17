"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authRouter = void 0;
const express_1 = require("express");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const User_1 = require("../models/User");
const env_1 = require("../config/env");
exports.authRouter = (0, express_1.Router)();
exports.authRouter.post("/signup", async (req, res) => {
    try {
        const { name, email, password, role } = req.body;
        if (!name || !email || !password || !role) {
            return res.status(400).json({
                error: { code: "VALIDATION_ERROR", message: "name, email, password and role are required" }
            });
        }
        if (role !== "CONTRIBUTOR" && role !== "SEEKER") {
            return res.status(400).json({
                error: { code: "VALIDATION_ERROR", message: "role must be CONTRIBUTOR or SEEKER" }
            });
        }
        const existing = await User_1.User.findOne({ email });
        if (existing) {
            return res.status(409).json({
                error: { code: "EMAIL_IN_USE", message: "Email already registered" }
            });
        }
        const passwordHash = await bcryptjs_1.default.hash(password, 10);
        const user = await User_1.User.create({
            name,
            email,
            passwordHash,
            role,
            skills: []
        });
        const signOptions = { expiresIn: env_1.env.jwtExpiresIn };
        const token = jsonwebtoken_1.default.sign({ userId: user.id, role: user.role }, env_1.env.jwtSecret, signOptions);
        res.status(201).json({
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                skills: user.skills,
                experience: user.experience,
                contributionStats: user.contributionStats
            }
        });
    }
    catch (err) {
        console.error("signup error", err);
        res.status(500).json({
            error: { code: "INTERNAL_ERROR", message: "Failed to sign up" }
        });
    }
});
exports.authRouter.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({
                error: { code: "VALIDATION_ERROR", message: "email and password are required" }
            });
        }
        const user = await User_1.User.findOne({ email });
        if (!user) {
            return res.status(401).json({
                error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password" }
            });
        }
        const match = await bcryptjs_1.default.compare(password, user.passwordHash);
        if (!match) {
            return res.status(401).json({
                error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password" }
            });
        }
        const signOptions = { expiresIn: env_1.env.jwtExpiresIn };
        const token = jsonwebtoken_1.default.sign({ userId: user.id, role: user.role }, env_1.env.jwtSecret, signOptions);
        res.json({
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                skills: user.skills,
                experience: user.experience,
                contributionStats: user.contributionStats
            }
        });
    }
    catch (err) {
        console.error("login error", err);
        res.status(500).json({
            error: { code: "INTERNAL_ERROR", message: "Failed to login" }
        });
    }
});
