"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.mentorshipRouter = void 0;
const express_1 = require("express");
const mongoose_1 = __importDefault(require("mongoose"));
const auth_1 = require("../middleware/auth");
const SkillPod_1 = require("../models/SkillPod");
const Mentorship_1 = require("../models/Mentorship");
const contributionService_1 = require("../services/contributionService");
exports.mentorshipRouter = (0, express_1.Router)();
// Seeker requests mentorship
exports.mentorshipRouter.post("/skillpods/:podId/mentorships", auth_1.authMiddleware, async (req, res) => {
    try {
        const user = req.user;
        if (!user) {
            return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
        }
        if (user.role !== "SEEKER") {
            return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only seekers can request mentorship" } });
        }
        const { podId } = req.params;
        if (!mongoose_1.default.isValidObjectId(podId)) {
            return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid SkillPod id" } });
        }
        const pod = await SkillPod_1.SkillPod.findById(podId);
        if (!pod) {
            return res.status(404).json({ error: { code: "NOT_FOUND", message: "SkillPod not found" } });
        }
        const { contributorId, topic, notes } = req.body;
        if (!topic) {
            return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "topic is required" } });
        }
        let targetContributorId;
        if (contributorId) {
            if (!mongoose_1.default.isValidObjectId(contributorId)) {
                return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid contributor id" } });
            }
            const cid = new mongoose_1.default.Types.ObjectId(contributorId);
            if (!pod.contributors.some((c) => c.equals(cid))) {
                return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Contributor not in this SkillPod" } });
            }
            targetContributorId = cid;
        }
        else if (pod.contributors.length > 0) {
            targetContributorId = pod.contributors[0];
        }
        else {
            return res.status(400).json({ error: { code: "NO_CONTRIBUTORS", message: "No contributors available for mentorship" } });
        }
        const mentorship = await Mentorship_1.Mentorship.create({
            skillPod: pod._id,
            seeker: user._id,
            contributor: targetContributorId,
            topic,
            notes
        });
        res.status(201).json(mentorship);
    }
    catch (err) {
        console.error("request mentorship error", err);
        res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to request mentorship" } });
    }
});
// Contributor accepts mentorship
exports.mentorshipRouter.post("/mentorships/:id/accept", auth_1.authMiddleware, async (req, res) => {
    try {
        const user = req.user;
        if (!user) {
            return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
        }
        const { id } = req.params;
        if (!mongoose_1.default.isValidObjectId(id)) {
            return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid mentorship id" } });
        }
        const mentorship = await Mentorship_1.Mentorship.findById(id);
        if (!mentorship) {
            return res.status(404).json({ error: { code: "NOT_FOUND", message: "Mentorship not found" } });
        }
        if (!mentorship.contributor.equals(user._id)) {
            return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only assigned contributor can accept" } });
        }
        mentorship.status = "ACCEPTED";
        await mentorship.save();
        res.status(200).json({ message: "Mentorship accepted" });
    }
    catch (err) {
        console.error("accept mentorship error", err);
        res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to accept mentorship" } });
    }
});
// Contributor completes mentorship
exports.mentorshipRouter.post("/mentorships/:id/complete", auth_1.authMiddleware, async (req, res) => {
    try {
        const user = req.user;
        if (!user) {
            return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
        }
        const { id } = req.params;
        if (!mongoose_1.default.isValidObjectId(id)) {
            return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid mentorship id" } });
        }
        const mentorship = await Mentorship_1.Mentorship.findById(id);
        if (!mentorship) {
            return res.status(404).json({ error: { code: "NOT_FOUND", message: "Mentorship not found" } });
        }
        if (!mentorship.contributor.equals(user._id)) {
            return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only assigned contributor can complete" } });
        }
        mentorship.status = "COMPLETED";
        mentorship.completedAt = new Date();
        await mentorship.save();
        await (0, contributionService_1.logActivity)(user.id, "MENTORSHIP", mentorship.id);
        res.status(200).json({ message: "Mentorship completed" });
    }
    catch (err) {
        console.error("complete mentorship error", err);
        res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to complete mentorship" } });
    }
});
