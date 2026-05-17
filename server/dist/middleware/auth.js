"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authMiddleware = authMiddleware;
exports.requireRole = requireRole;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const env_1 = require("../config/env");
const User_1 = require("../models/User");
function authMiddleware(req, res, next) {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
        return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Missing or invalid authorization header" } });
    }
    const token = header.substring("Bearer ".length);
    try {
        const decoded = jsonwebtoken_1.default.verify(token, env_1.env.jwtSecret);
        User_1.User.findById(decoded.userId)
            .then((user) => {
            if (!user) {
                return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "User not found" } });
            }
            req.user = user;
            next();
        })
            .catch((err) => {
            console.error("authMiddleware error", err);
            res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to authenticate" } });
        });
    }
    catch (err) {
        return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Invalid token" } });
    }
}
function requireRole(role) {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
        }
        if (req.user.role !== role) {
            return res.status(403).json({ error: { code: "FORBIDDEN", message: "Insufficient permissions" } });
        }
        next();
    };
}
