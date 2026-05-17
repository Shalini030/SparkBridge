"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.discussionRouter = void 0;
const express_1 = require("express");
const mongoose_1 = __importDefault(require("mongoose"));
const auth_1 = require("../middleware/auth");
const Discussion_1 = require("../models/Discussion");
const SkillPod_1 = require("../models/SkillPod");
const contributionService_1 = require("../services/contributionService");
exports.discussionRouter = (0, express_1.Router)();
// Create thread within a SkillPod
exports.discussionRouter.post("/skillpods/:podId/threads", auth_1.authMiddleware, async (req, res) => {
    try {
        const user = req.user;
        if (!user) {
            return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
        }
        const { podId } = req.params;
        if (!mongoose_1.default.isValidObjectId(podId)) {
            return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid SkillPod id" } });
        }
        const pod = await SkillPod_1.SkillPod.findById(podId);
        if (!pod) {
            return res.status(404).json({ error: { code: "NOT_FOUND", message: "SkillPod not found" } });
        }
        const { title, tag } = req.body;
        if (!title) {
            return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "title is required" } });
        }
        const thread = await Discussion_1.DiscussionThread.create({
            skillPod: pod._id,
            createdBy: user._id,
            title,
            tag
        });
        res.status(201).json(thread);
    }
    catch (err) {
        console.error("create thread error", err);
        res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to create thread" } });
    }
});
// List threads for a SkillPod
exports.discussionRouter.get("/skillpods/:podId/threads", auth_1.authMiddleware, async (req, res) => {
    try {
        const { podId } = req.params;
        if (!mongoose_1.default.isValidObjectId(podId)) {
            return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid SkillPod id" } });
        }
        const threads = await Discussion_1.DiscussionThread.find({ skillPod: podId }).sort({ createdAt: -1 }).lean();
        res.json(threads);
    }
    catch (err) {
        console.error("list threads error", err);
        res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to list threads" } });
    }
});
// Post message in thread
exports.discussionRouter.post("/threads/:threadId/messages", auth_1.authMiddleware, async (req, res) => {
    try {
        const user = req.user;
        if (!user) {
            return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
        }
        const { threadId } = req.params;
        if (!mongoose_1.default.isValidObjectId(threadId)) {
            return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid thread id" } });
        }
        const thread = await Discussion_1.DiscussionThread.findById(threadId);
        if (!thread) {
            return res.status(404).json({ error: { code: "NOT_FOUND", message: "Thread not found" } });
        }
        const { content, isAnswer } = req.body;
        if (!content) {
            return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "content is required" } });
        }
        const message = await Discussion_1.DiscussionMessage.create({
            thread: thread._id,
            author: user._id,
            content,
            isAnswer: Boolean(isAnswer && user.role === "CONTRIBUTOR")
        });
        if (message.isAnswer && user.role === "CONTRIBUTOR") {
            await (0, contributionService_1.logActivity)(user.id, "ANSWER_GIVEN", message.id);
        }
        res.status(201).json(message);
    }
    catch (err) {
        console.error("post message error", err);
        res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to post message" } });
    }
});
