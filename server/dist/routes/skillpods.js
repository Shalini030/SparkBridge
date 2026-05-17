"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.skillPodRouter = void 0;
const express_1 = require("express");
const mongoose_1 = __importDefault(require("mongoose"));
const auth_1 = require("../middleware/auth");
const SkillPod_1 = require("../models/SkillPod");
const Subscription_1 = require("../models/Subscription");
const membershipService_1 = require("../services/membershipService");
exports.skillPodRouter = (0, express_1.Router)();
// Create SkillPod (contributors only, creator becomes admin + initial contributor)
exports.skillPodRouter.post("/", auth_1.authMiddleware, async (req, res) => {
    try {
        const user = req.user;
        if (!user) {
            return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
        }
        if (user.role !== "CONTRIBUTOR") {
            return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only contributors can create SkillPods" } });
        }
        const { name, description, skillDomain, type } = req.body;
        if (!name || !skillDomain || !type) {
            return res.status(400).json({
                error: { code: "VALIDATION_ERROR", message: "name, skillDomain and type are required" }
            });
        }
        if (type !== "BASIC" && type !== "PRO") {
            return res.status(400).json({
                error: { code: "VALIDATION_ERROR", message: "type must be BASIC or PRO" }
            });
        }
        // Placeholder payment check – always succeeds for MVP
        const pod = await SkillPod_1.SkillPod.create({
            name,
            description,
            skillDomain,
            type,
            createdBy: user._id,
            admin: user._id,
            contributors: [user._id],
            seekerMembers: [],
            blockedSeekers: [],
            pendingContributorRequests: [],
            isPaid: true
        });
        user.contributorPods.push(pod._id);
        await user.save();
        res.status(201).json(pod);
    }
    catch (err) {
        console.error("create SkillPod error", err);
        res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to create SkillPod" } });
    }
});
// List SkillPods with simple filters
exports.skillPodRouter.get("/", auth_1.authMiddleware, async (req, res) => {
    try {
        const { type, skillDomain } = req.query;
        const filter = { isActive: true };
        if (type && (type === "BASIC" || type === "PRO")) {
            filter.type = type;
        }
        if (skillDomain) {
            filter.skillDomain = skillDomain;
        }
        const pods = await SkillPod_1.SkillPod.find(filter)
            .populate("contributors", "name email")
            .populate("seekerMembers", "name email")
            .populate("pendingContributorRequests", "name")
            .lean();
        const normalizedPods = pods.map((pod) => ({
            ...pod,
            contributors: (pod.contributors || []).map((c) => typeof c === "string" || c instanceof mongoose_1.default.Types.ObjectId ? c : { _id: c._id.toString(), name: c.name }),
            seekerMembers: (pod.seekerMembers || []).map((s) => typeof s === "string" || s instanceof mongoose_1.default.Types.ObjectId ? s : { _id: s._id.toString(), name: s.name }),
            pendingContributorRequests: (pod.pendingContributorRequests || []).map((p) => typeof p === "string" || p instanceof mongoose_1.default.Types.ObjectId ? p : { _id: p._id.toString(), name: p.name })
        }));
        res.json(normalizedPods);
    }
    catch (err) {
        console.error("list SkillPods error", err);
        res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to list SkillPods" } });
    }
});
// Get SkillPod by id
exports.skillPodRouter.get("/:id", auth_1.authMiddleware, async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose_1.default.isValidObjectId(id)) {
            return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid SkillPod id" } });
        }
        const pod = await SkillPod_1.SkillPod.findById(id)
            .populate("admin", "name email")
            .populate("contributors", "name email role")
            .populate("seekerMembers", "name email role")
            .lean();
        if (!pod) {
            return res.status(404).json({ error: { code: "NOT_FOUND", message: "SkillPod not found" } });
        }
        res.json(pod);
    }
    catch (err) {
        console.error("get SkillPod error", err);
        res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to load SkillPod" } });
    }
});
// Delete SkillPod (admin only)
exports.skillPodRouter.delete("/:id", auth_1.authMiddleware, async (req, res) => {
    try {
        const currentUser = req.user;
        if (!currentUser) {
            return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
        }
        const { id } = req.params;
        if (!mongoose_1.default.isValidObjectId(id)) {
            return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid SkillPod id" } });
        }
        const pod = await SkillPod_1.SkillPod.findById(id);
        if (!pod) {
            return res.status(404).json({ error: { code: "NOT_FOUND", message: "SkillPod not found" } });
        }
        if (!pod.admin.equals(currentUser._id)) {
            return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only admin can delete this SkillPod" } });
        }
        await SkillPod_1.SkillPod.deleteOne({ _id: id });
        await mongoose_1.default.model("User").updateMany({ $or: [{ contributorPods: id }, { seekerPods: id }] }, { $pull: { contributorPods: id, seekerPods: id } });
        res.status(200).json({ message: "SkillPod deleted" });
    }
    catch (err) {
        console.error("delete SkillPod error", err);
        res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to delete SkillPod" } });
    }
});
// Contributor request to join
exports.skillPodRouter.post("/:id/contributors/request", auth_1.authMiddleware, async (req, res) => {
    try {
        const user = req.user;
        if (!user) {
            return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
        }
        if (user.role !== "CONTRIBUTOR") {
            return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only contributors can request to join" } });
        }
        const { id } = req.params;
        if (!mongoose_1.default.isValidObjectId(id)) {
            return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid SkillPod id" } });
        }
        const pod = await SkillPod_1.SkillPod.findById(id);
        if (!pod || !pod.isActive) {
            return res.status(404).json({ error: { code: "NOT_FOUND", message: "SkillPod not found" } });
        }
        if (pod.contributors.some((c) => c.equals(user._id))) {
            return res.status(400).json({ error: { code: "ALREADY_MEMBER", message: "Already a contributor" } });
        }
        if (!pod.pendingContributorRequests.some((c) => c.equals(user._id))) {
            pod.pendingContributorRequests.push(user._id);
            await pod.save();
        }
        res.status(200).json({ message: "Contributor request submitted" });
    }
    catch (err) {
        console.error("request contributor error", err);
        res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to request contributor access" } });
    }
});
// Admin approves contributor
exports.skillPodRouter.post("/:id/contributors/:userId/approve", auth_1.authMiddleware, async (req, res) => {
    try {
        const currentUser = req.user;
        if (!currentUser) {
            return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
        }
        const { id, userId } = req.params;
        if (!mongoose_1.default.isValidObjectId(id) || !mongoose_1.default.isValidObjectId(userId)) {
            return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid id" } });
        }
        const pod = await SkillPod_1.SkillPod.findById(id);
        if (!pod) {
            return res.status(404).json({ error: { code: "NOT_FOUND", message: "SkillPod not found" } });
        }
        if (!pod.admin.equals(currentUser._id)) {
            return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only admin can approve contributors" } });
        }
        const targetId = new mongoose_1.default.Types.ObjectId(userId);
        if (!pod.pendingContributorRequests.some((c) => c.equals(targetId))) {
            return res.status(400).json({ error: { code: "NO_PENDING_REQUEST", message: "No pending request from this user" } });
        }
        const validation = (0, membershipService_1.canAddContributor)(pod, pod.contributors.length);
        if (!validation.ok) {
            return res.status(400).json({ error: { code: "LIMIT_REACHED", message: validation.reason } });
        }
        pod.pendingContributorRequests = pod.pendingContributorRequests.filter((c) => !c.equals(targetId));
        if (!pod.contributors.some((c) => c.equals(targetId))) {
            pod.contributors.push(targetId);
        }
        await pod.save();
        await mongoose_1.default.model("User").updateOne({ _id: targetId }, { $addToSet: { contributorPods: pod._id } });
        res.status(200).json({ message: "Contributor approved" });
    }
    catch (err) {
        console.error("approve contributor error", err);
        res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to approve contributor" } });
    }
});
// Admin declines contributor request
exports.skillPodRouter.post("/:id/contributors/:userId/decline", auth_1.authMiddleware, async (req, res) => {
    try {
        const currentUser = req.user;
        if (!currentUser) {
            return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
        }
        const { id, userId } = req.params;
        if (!mongoose_1.default.isValidObjectId(id) || !mongoose_1.default.isValidObjectId(userId)) {
            return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid id" } });
        }
        const pod = await SkillPod_1.SkillPod.findById(id);
        if (!pod) {
            return res.status(404).json({ error: { code: "NOT_FOUND", message: "SkillPod not found" } });
        }
        if (!pod.admin.equals(currentUser._id)) {
            return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only admin can decline contributor requests" } });
        }
        const targetId = new mongoose_1.default.Types.ObjectId(userId);
        if (!pod.pendingContributorRequests.some((c) => c.equals(targetId))) {
            return res.status(400).json({ error: { code: "NO_PENDING_REQUEST", message: "No pending request from this user" } });
        }
        pod.pendingContributorRequests = pod.pendingContributorRequests.filter((c) => !c.equals(targetId));
        await pod.save();
        res.status(200).json({ message: "Contributor request declined" });
    }
    catch (err) {
        console.error("decline contributor error", err);
        res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to decline contributor request" } });
    }
});
// Admin removes contributor
exports.skillPodRouter.delete("/:id/contributors/:userId", auth_1.authMiddleware, async (req, res) => {
    try {
        const currentUser = req.user;
        if (!currentUser) {
            return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
        }
        const { id, userId } = req.params;
        if (!mongoose_1.default.isValidObjectId(id) || !mongoose_1.default.isValidObjectId(userId)) {
            return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid id" } });
        }
        const pod = await SkillPod_1.SkillPod.findById(id);
        if (!pod) {
            return res.status(404).json({ error: { code: "NOT_FOUND", message: "SkillPod not found" } });
        }
        if (!pod.admin.equals(currentUser._id)) {
            return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only admin can remove contributors" } });
        }
        const targetId = new mongoose_1.default.Types.ObjectId(userId);
        if (pod.admin.equals(targetId)) {
            return res.status(400).json({ error: { code: "CANNOT_REMOVE_ADMIN", message: "Cannot remove admin contributor" } });
        }
        pod.contributors = pod.contributors.filter((c) => !c.equals(targetId));
        await pod.save();
        await mongoose_1.default.model("User").updateOne({ _id: targetId }, { $pull: { contributorPods: pod._id } });
        res.status(200).json({ message: "Contributor removed" });
    }
    catch (err) {
        console.error("remove contributor error", err);
        res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to remove contributor" } });
    }
});
// Admin removes any member (contributor or seeker)
exports.skillPodRouter.delete("/:id/members/:memberId", auth_1.authMiddleware, async (req, res) => {
    try {
        const currentUser = req.user;
        if (!currentUser) {
            return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
        }
        const { id, memberId } = req.params;
        if (!mongoose_1.default.isValidObjectId(id) || !mongoose_1.default.isValidObjectId(memberId)) {
            return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid id" } });
        }
        const pod = await SkillPod_1.SkillPod.findById(id);
        if (!pod) {
            return res.status(404).json({ error: { code: "NOT_FOUND", message: "SkillPod not found" } });
        }
        if (!pod.admin.equals(currentUser._id)) {
            return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only admin can remove members" } });
        }
        const targetId = new mongoose_1.default.Types.ObjectId(memberId);
        if (pod.admin.equals(targetId)) {
            return res.status(400).json({ error: { code: "CANNOT_REMOVE_ADMIN", message: "Cannot remove admin" } });
        }
        let removed = false;
        if (pod.contributors.some((c) => c.equals(targetId))) {
            pod.contributors = pod.contributors.filter((c) => !c.equals(targetId));
            await mongoose_1.default.model("User").updateOne({ _id: targetId }, { $pull: { contributorPods: pod._id } });
            removed = true;
        }
        if (pod.seekerMembers.some((s) => s.equals(targetId))) {
            pod.seekerMembers = pod.seekerMembers.filter((s) => !s.equals(targetId));
            await mongoose_1.default.model("User").updateOne({ _id: targetId }, { $pull: { seekerPods: pod._id } });
            removed = true;
        }
        if (!removed) {
            return res.status(400).json({ error: { code: "NOT_MEMBER", message: "User is not a member of this pod" } });
        }
        await pod.save();
        res.status(200).json({ message: "Member removed" });
    }
    catch (err) {
        console.error("remove member error", err);
        res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to remove member" } });
    }
});
// Seeker joins directly
exports.skillPodRouter.post("/:id/join", auth_1.authMiddleware, async (req, res) => {
    try {
        const user = req.user;
        if (!user) {
            return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
        }
        if (user.role !== "SEEKER") {
            return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only seekers can join as seekers" } });
        }
        const { id } = req.params;
        if (!mongoose_1.default.isValidObjectId(id)) {
            return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid SkillPod id" } });
        }
        const pod = await SkillPod_1.SkillPod.findById(id);
        if (!pod || !pod.isActive) {
            return res.status(404).json({ error: { code: "NOT_FOUND", message: "SkillPod not found" } });
        }
        if (pod.seekerMembers.some((m) => m.equals(user._id))) {
            return res.status(400).json({ error: { code: "ALREADY_MEMBER", message: "Already a seeker in this SkillPod" } });
        }
        const subscription = await Subscription_1.Subscription.findOne({ user: user._id });
        const plan = subscription?.plan || "BASIC";
        const seekerCurrentPodsCount = user.seekerPods.length;
        const validation = (0, membershipService_1.canAddSeeker)(pod, user, seekerCurrentPodsCount, plan);
        if (!validation.ok) {
            return res.status(400).json({ error: { code: "LIMIT_REACHED", message: validation.reason } });
        }
        pod.seekerMembers.push(user._id);
        await pod.save();
        user.seekerPods.push(pod._id);
        await user.save();
        res.status(200).json({ message: "Joined SkillPod as seeker" });
    }
    catch (err) {
        console.error("seeker join error", err);
        res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to join SkillPod" } });
    }
});
// Seeker leaves pod
exports.skillPodRouter.post("/:id/leave", auth_1.authMiddleware, async (req, res) => {
    try {
        const user = req.user;
        if (!user) {
            return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
        }
        if (user.role !== "SEEKER") {
            return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only seekers can leave as seekers" } });
        }
        const { id } = req.params;
        if (!mongoose_1.default.isValidObjectId(id)) {
            return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid SkillPod id" } });
        }
        const pod = await SkillPod_1.SkillPod.findById(id);
        if (!pod || !pod.isActive) {
            return res.status(404).json({ error: { code: "NOT_FOUND", message: "SkillPod not found" } });
        }
        pod.seekerMembers = pod.seekerMembers.filter((m) => !m.equals(user._id));
        await pod.save();
        user.seekerPods = user.seekerPods.filter((p) => !p.equals(pod._id));
        await user.save();
        res.status(200).json({ message: "Left SkillPod" });
    }
    catch (err) {
        console.error("seeker leave error", err);
        res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to leave SkillPod" } });
    }
});
// Admin removes seeker
exports.skillPodRouter.delete("/:id/seekers/:userId", auth_1.authMiddleware, async (req, res) => {
    try {
        const currentUser = req.user;
        if (!currentUser) {
            return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
        }
        const { id, userId } = req.params;
        if (!mongoose_1.default.isValidObjectId(id) || !mongoose_1.default.isValidObjectId(userId)) {
            return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid id" } });
        }
        const pod = await SkillPod_1.SkillPod.findById(id);
        if (!pod) {
            return res.status(404).json({ error: { code: "NOT_FOUND", message: "SkillPod not found" } });
        }
        if (!pod.admin.equals(currentUser._id)) {
            return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only admin can remove seekers" } });
        }
        const targetId = new mongoose_1.default.Types.ObjectId(userId);
        pod.seekerMembers = pod.seekerMembers.filter((s) => !s.equals(targetId));
        await pod.save();
        await mongoose_1.default.model("User").updateOne({ _id: targetId }, { $pull: { seekerPods: pod._id } });
        res.status(200).json({ message: "Seeker removed" });
    }
    catch (err) {
        console.error("remove seeker error", err);
        res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to remove seeker" } });
    }
});
// Admin blocks seeker
exports.skillPodRouter.post("/:id/seekers/:userId/block", auth_1.authMiddleware, async (req, res) => {
    try {
        const currentUser = req.user;
        if (!currentUser) {
            return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
        }
        const { id, userId } = req.params;
        if (!mongoose_1.default.isValidObjectId(id) || !mongoose_1.default.isValidObjectId(userId)) {
            return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid id" } });
        }
        const pod = await SkillPod_1.SkillPod.findById(id);
        if (!pod) {
            return res.status(404).json({ error: { code: "NOT_FOUND", message: "SkillPod not found" } });
        }
        if (!pod.admin.equals(currentUser._id)) {
            return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only admin can block seekers" } });
        }
        const targetId = new mongoose_1.default.Types.ObjectId(userId);
        if (!pod.blockedSeekers.some((s) => s.equals(targetId))) {
            pod.blockedSeekers.push(targetId);
        }
        pod.seekerMembers = pod.seekerMembers.filter((s) => !s.equals(targetId));
        await pod.save();
        await mongoose_1.default.model("User").updateOne({ _id: targetId }, { $pull: { seekerPods: pod._id } });
        res.status(200).json({ message: "Seeker blocked" });
    }
    catch (err) {
        console.error("block seeker error", err);
        res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to block seeker" } });
    }
});
