"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.resourceRouter = void 0;
const express_1 = require("express");
const mongoose_1 = __importDefault(require("mongoose"));
const auth_1 = require("../middleware/auth");
const Resource_1 = require("../models/Resource");
const SkillPod_1 = require("../models/SkillPod");
const contributionService_1 = require("../services/contributionService");
exports.resourceRouter = (0, express_1.Router)();
// Create resource
exports.resourceRouter.post("/skillpods/:podId/resources", auth_1.authMiddleware, async (req, res) => {
    try {
        const user = req.user;
        if (!user) {
            return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
        }
        if (user.role !== "CONTRIBUTOR") {
            return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only contributors can share resources" } });
        }
        const { podId } = req.params;
        if (!mongoose_1.default.isValidObjectId(podId)) {
            return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid SkillPod id" } });
        }
        const pod = await SkillPod_1.SkillPod.findById(podId);
        if (!pod) {
            return res.status(404).json({ error: { code: "NOT_FOUND", message: "SkillPod not found" } });
        }
        const { title, description, type, url } = req.body;
        if (!title || !type) {
            return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "title and type are required" } });
        }
        const resource = await Resource_1.Resource.create({
            skillPod: pod._id,
            uploadedBy: user._id,
            title,
            description,
            type,
            url
        });
        await (0, contributionService_1.logActivity)(user.id, "RESOURCE_SHARED", resource.id);
        res.status(201).json(resource);
    }
    catch (err) {
        console.error("create resource error", err);
        res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to create resource" } });
    }
});
// List resources
exports.resourceRouter.get("/skillpods/:podId/resources", auth_1.authMiddleware, async (req, res) => {
    try {
        const { podId } = req.params;
        if (!mongoose_1.default.isValidObjectId(podId)) {
            return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid SkillPod id" } });
        }
        const resources = await Resource_1.Resource.find({ skillPod: podId }).sort({ createdAt: -1 }).lean();
        res.json(resources);
    }
    catch (err) {
        console.error("list resources error", err);
        res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to list resources" } });
    }
});
