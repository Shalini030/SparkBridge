"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sessionRouter = void 0;
const express_1 = require("express");
const mongoose_1 = __importDefault(require("mongoose"));
const auth_1 = require("../middleware/auth");
const SkillPod_1 = require("../models/SkillPod");
const Session_1 = require("../models/Session");
const contributionService_1 = require("../services/contributionService");
exports.sessionRouter = (0, express_1.Router)();
// Schedule session (Pro pods only, contributors)
exports.sessionRouter.post("/skillpods/:podId/sessions", auth_1.authMiddleware, async (req, res) => {
    try {
        const user = req.user;
        if (!user) {
            return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
        }
        if (user.role !== "CONTRIBUTOR") {
            return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only contributors can schedule sessions" } });
        }
        const { podId } = req.params;
        if (!mongoose_1.default.isValidObjectId(podId)) {
            return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid SkillPod id" } });
        }
        const pod = await SkillPod_1.SkillPod.findById(podId);
        if (!pod) {
            return res.status(404).json({ error: { code: "NOT_FOUND", message: "SkillPod not found" } });
        }
        if (pod.type !== "PRO") {
            return res.status(400).json({ error: { code: "INVALID_POD_TYPE", message: "Only Pro SkillPods can host live sessions" } });
        }
        if (!pod.contributors.some((c) => c.equals(user._id))) {
            return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only pod contributors can host sessions" } });
        }
        const { title, description, scheduledAt, durationMinutes, meetingLink } = req.body;
        if (!title || !scheduledAt || !durationMinutes || !meetingLink) {
            return res.status(400).json({
                error: { code: "VALIDATION_ERROR", message: "title, scheduledAt, durationMinutes, meetingLink are required" }
            });
        }
        const session = await Session_1.Session.create({
            skillPod: pod._id,
            host: user._id,
            title,
            description,
            scheduledAt: new Date(scheduledAt),
            durationMinutes,
            meetingLink,
            attendees: []
        });
        res.status(201).json(session);
    }
    catch (err) {
        console.error("create session error", err);
        res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to schedule session" } });
    }
});
// List sessions for pod
exports.sessionRouter.get("/skillpods/:podId/sessions", auth_1.authMiddleware, async (req, res) => {
    try {
        const { podId } = req.params;
        if (!mongoose_1.default.isValidObjectId(podId)) {
            return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid SkillPod id" } });
        }
        const sessions = await Session_1.Session.find({ skillPod: podId }).sort({ scheduledAt: -1 }).lean();
        res.json(sessions);
    }
    catch (err) {
        console.error("list sessions error", err);
        res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to list sessions" } });
    }
});
// Mark session complete and log activities
exports.sessionRouter.post("/sessions/:sessionId/complete", auth_1.authMiddleware, async (req, res) => {
    try {
        const user = req.user;
        if (!user) {
            return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
        }
        const { sessionId } = req.params;
        if (!mongoose_1.default.isValidObjectId(sessionId)) {
            return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid session id" } });
        }
        const session = await Session_1.Session.findById(sessionId);
        if (!session) {
            return res.status(404).json({ error: { code: "NOT_FOUND", message: "Session not found" } });
        }
        if (!session.host.equals(user._id)) {
            return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only host can complete session" } });
        }
        session.status = "COMPLETED";
        await session.save();
        await (0, contributionService_1.logActivity)(user.id, "SESSION_CONDUCTED", session.id);
        for (const attendeeId of session.attendees) {
            await (0, contributionService_1.logActivity)(attendeeId.toString(), "SESSION_ATTENDED", session.id);
        }
        res.status(200).json({ message: "Session marked as completed" });
    }
    catch (err) {
        console.error("complete session error", err);
        res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to complete session" } });
    }
});
