"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.chatRouter = void 0;
const express_1 = require("express");
const mongoose_1 = __importDefault(require("mongoose"));
const auth_1 = require("../middleware/auth");
const SkillPod_1 = require("../models/SkillPod");
const ChatMessage_1 = require("../models/ChatMessage");
exports.chatRouter = (0, express_1.Router)();
exports.chatRouter.get("/:id/chat/messages", auth_1.authMiddleware, async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose_1.default.isValidObjectId(id)) {
            return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid SkillPod id" } });
        }
        const pod = await SkillPod_1.SkillPod.findById(id);
        if (!pod) {
            return res.status(404).json({ error: { code: "NOT_FOUND", message: "SkillPod not found" } });
        }
        const user = req.user;
        if (!user) {
            return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
        }
        const isContributor = pod.contributors.some((c) => c.equals(user._id));
        const isSeeker = pod.seekerMembers.some((s) => s.equals(user._id));
        const isAdmin = pod.admin.equals(user._id);
        if (!isContributor && !isSeeker && !isAdmin) {
            return res.status(403).json({ error: { code: "FORBIDDEN", message: "Not a member of this SkillPod" } });
        }
        const messages = await ChatMessage_1.ChatMessage.find({ pod: id })
            .sort({ createdAt: 1 })
            .lean();
        res.json(messages);
    }
    catch (err) {
        console.error("fetch chat messages", err);
        res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to fetch chat messages" } });
    }
});
exports.chatRouter.post("/:id/chat/messages", auth_1.authMiddleware, async (req, res) => {
    try {
        const { id } = req.params;
        const { type, content, fileName } = req.body;
        if (!mongoose_1.default.isValidObjectId(id)) {
            return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid SkillPod id" } });
        }
        if (!content || !content.trim()) {
            return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Message content is required" } });
        }
        const pod = await SkillPod_1.SkillPod.findById(id);
        if (!pod) {
            return res.status(404).json({ error: { code: "NOT_FOUND", message: "SkillPod not found" } });
        }
        const user = req.user;
        if (!user) {
            return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
        }
        const isContributor = pod.contributors.some((c) => c.equals(user._id));
        const isSeeker = pod.seekerMembers.some((s) => s.equals(user._id));
        const isAdmin = pod.admin.equals(user._id);
        if (!isContributor && !isSeeker && !isAdmin) {
            return res.status(403).json({ error: { code: "FORBIDDEN", message: "Not a member of this SkillPod" } });
        }
        const normalizedType = type && ["text", "image", "file", "audio"].includes(type) ? type : "text";
        const message = await ChatMessage_1.ChatMessage.create({
            pod: id,
            user: user._id,
            userName: user.name,
            role: user.role,
            type: normalizedType,
            content: content.trim(),
            fileName: fileName?.trim()
        });
        const io = req.app.get("io");
        if (io) {
            io.to(id).emit("newMessage", message);
        }
        res.status(201).json(message);
    }
    catch (err) {
        console.error("post chat message", err);
        res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to send chat message" } });
    }
});
