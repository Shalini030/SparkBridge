import { Router } from "express";
import mongoose from "mongoose";
import { authMiddleware, AuthRequest } from "../middleware/auth";
import { SkillPod } from "../models/SkillPod";
import { Subscription } from "../models/Subscription";
import { canAddContributor, canAddSeeker } from "../services/membershipService";

export const skillPodRouter = Router();

// Create SkillPod (contributors only, creator becomes admin + initial contributor)
skillPodRouter.post("/", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
    }
    if (user.role !== "CONTRIBUTOR") {
      return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only contributors can create SkillPods" } });
    }

    const { name, description, skillDomain, type } = req.body as {
      name?: string;
      description?: string;
      skillDomain?: string;
      type?: string;
    };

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
    const pod = await SkillPod.create({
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
  } catch (err) {
    console.error("create SkillPod error", err);
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to create SkillPod" } });
  }
});

// List SkillPods with simple filters
skillPodRouter.get("/", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { type, skillDomain } = req.query as { type?: string; skillDomain?: string };
    const filter: Record<string, unknown> = { isActive: true };
    if (type && (type === "BASIC" || type === "PRO")) {
      filter.type = type;
    }
    if (skillDomain) {
      filter.skillDomain = skillDomain;
    }
    const pods = await SkillPod.find(filter)
      .populate("contributors", "name email")
      .populate("seekerMembers", "name email")
      .populate("pendingContributorRequests", "name")
      .lean();
    const normalizedPods = pods.map((pod) => ({
      ...pod,
      contributors: (pod.contributors || []).map((c: any) =>
        typeof c === "string" || c instanceof mongoose.Types.ObjectId ? c : { _id: c._id.toString(), name: c.name }
      ),
      seekerMembers: (pod.seekerMembers || []).map((s: any) =>
        typeof s === "string" || s instanceof mongoose.Types.ObjectId ? s : { _id: s._id.toString(), name: s.name }
      ),
      pendingContributorRequests: (pod.pendingContributorRequests || []).map((p: any) =>
        typeof p === "string" || p instanceof mongoose.Types.ObjectId ? p : { _id: p._id.toString(), name: p.name }
      )
    }));
    res.json(normalizedPods);
  } catch (err) {
    console.error("list SkillPods error", err);
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to list SkillPods" } });
  }
});

// Get SkillPod by id
skillPodRouter.get("/:id", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid SkillPod id" } });
    }
    const pod = await SkillPod.findById(id)
      .populate("admin", "name email")
      .populate("contributors", "name email role")
      .populate("seekerMembers", "name email role")
      .populate("pendingContributorRequests", "name email role")
      .lean();

    if (!pod) {
      return res.status(404).json({ error: { code: "NOT_FOUND", message: "SkillPod not found" } });
    }

    res.json(pod);
  } catch (err) {
    console.error("get SkillPod error", err);
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to load SkillPod" } });
  }
});

// Delete SkillPod (admin only)
skillPodRouter.delete("/:id", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const currentUser = req.user;
    if (!currentUser) {
      return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
    }

    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid SkillPod id" } });
    }

    const pod = await SkillPod.findById(id);
    if (!pod) {
      return res.status(404).json({ error: { code: "NOT_FOUND", message: "SkillPod not found" } });
    }

    if (!pod.admin.equals(currentUser._id)) {
      return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only admin can delete this SkillPod" } });
    }

    await SkillPod.deleteOne({ _id: id });
    await mongoose.model("User").updateMany(
      { $or: [{ contributorPods: id }, { seekerPods: id }] },
      { $pull: { contributorPods: id, seekerPods: id } }
    );

    res.status(200).json({ message: "SkillPod deleted" });
  } catch (err) {
    console.error("delete SkillPod error", err);
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to delete SkillPod" } });
  }
});

// Contributor request to join
skillPodRouter.post("/:id/contributors/request", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
    }
    if (user.role !== "CONTRIBUTOR") {
      return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only contributors can request to join" } });
    }

    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid SkillPod id" } });
    }

    const pod = await SkillPod.findById(id);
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
  } catch (err) {
    console.error("request contributor error", err);
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to request contributor access" } });
  }
});

// Contributor withdraws request
skillPodRouter.post("/:id/contributors/withdraw", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
    }

    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid SkillPod id" } });
    }

    const pod = await SkillPod.findById(id);
    if (!pod || !pod.isActive) {
      return res.status(404).json({ error: { code: "NOT_FOUND", message: "SkillPod not found" } });
    }

    if (!pod.pendingContributorRequests.some((c) => c.equals(user._id))) {
      return res.status(400).json({ error: { code: "NO_PENDING_REQUEST", message: "No pending request to withdraw" } });
    }

    pod.pendingContributorRequests = pod.pendingContributorRequests.filter((c) => !c.equals(user._id));
    await pod.save();

    res.status(200).json({ message: "Contributor request withdrawn" });
  } catch (err) {
    console.error("withdraw contributor request error", err);
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to withdraw request" } });
  }
});

// Admin approves contributor
skillPodRouter.post("/:id/contributors/:userId/approve", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const currentUser = req.user;
    if (!currentUser) {
      return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
    }

    const { id, userId } = req.params;
    if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(userId)) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid id" } });
    }

    const pod = await SkillPod.findById(id);
    if (!pod) {
      return res.status(404).json({ error: { code: "NOT_FOUND", message: "SkillPod not found" } });
    }

    if (!pod.admin.equals(currentUser._id)) {
      return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only admin can approve contributors" } });
    }

    const targetId = new mongoose.Types.ObjectId(userId);
    if (!pod.pendingContributorRequests.some((c) => c.equals(targetId))) {
      return res.status(400).json({ error: { code: "NO_PENDING_REQUEST", message: "No pending request from this user" } });
    }

    const validation = canAddContributor(pod, pod.contributors.length);
    if (!validation.ok) {
      return res.status(400).json({ error: { code: "LIMIT_REACHED", message: validation.reason } });
    }

    pod.pendingContributorRequests = pod.pendingContributorRequests.filter((c) => !c.equals(targetId));
    if (!pod.contributors.some((c) => c.equals(targetId))) {
      pod.contributors.push(targetId);
    }
    await pod.save();

    await mongoose.model("User").updateOne(
      { _id: targetId },
      { $addToSet: { contributorPods: pod._id } }
    );

    res.status(200).json({ message: "Contributor approved" });
  } catch (err) {
    console.error("approve contributor error", err);
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to approve contributor" } });
  }
});

// Admin declines contributor request
skillPodRouter.post("/:id/contributors/:userId/decline", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const currentUser = req.user;
    if (!currentUser) {
      return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
    }

    const { id, userId } = req.params;
    if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(userId)) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid id" } });
    }

    const pod = await SkillPod.findById(id);
    if (!pod) {
      return res.status(404).json({ error: { code: "NOT_FOUND", message: "SkillPod not found" } });
    }

    if (!pod.admin.equals(currentUser._id)) {
      return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only admin can decline contributor requests" } });
    }

    const targetId = new mongoose.Types.ObjectId(userId);
    if (!pod.pendingContributorRequests.some((c) => c.equals(targetId))) {
      return res.status(400).json({ error: { code: "NO_PENDING_REQUEST", message: "No pending request from this user" } });
    }

    pod.pendingContributorRequests = pod.pendingContributorRequests.filter((c) => !c.equals(targetId));
    await pod.save();

    res.status(200).json({ message: "Contributor request declined" });
  } catch (err) {
    console.error("decline contributor error", err);
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to decline contributor request" } });
  }
});

// Admin removes contributor
skillPodRouter.delete("/:id/contributors/:userId", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const currentUser = req.user;
    if (!currentUser) {
      return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
    }

    const { id, userId } = req.params;
    if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(userId)) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid id" } });
    }

    const pod = await SkillPod.findById(id);
    if (!pod) {
      return res.status(404).json({ error: { code: "NOT_FOUND", message: "SkillPod not found" } });
    }

    if (!pod.admin.equals(currentUser._id)) {
      return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only admin can remove contributors" } });
    }

    const targetId = new mongoose.Types.ObjectId(userId);
    if (pod.admin.equals(targetId)) {
      return res.status(400).json({ error: { code: "CANNOT_REMOVE_ADMIN", message: "Cannot remove admin contributor" } });
    }

    pod.contributors = pod.contributors.filter((c) => !c.equals(targetId));
    await pod.save();

    await mongoose.model("User").updateOne(
      { _id: targetId },
      { $pull: { contributorPods: pod._id } }
    );

    res.status(200).json({ message: "Contributor removed" });
  } catch (err) {
    console.error("remove contributor error", err);
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to remove contributor" } });
  }
});

// Admin removes any member (contributor or seeker)
skillPodRouter.delete("/:id/members/:memberId", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const currentUser = req.user;
    if (!currentUser) {
      return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
    }

    const { id, memberId } = req.params;
    if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(memberId)) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid id" } });
    }

    const pod = await SkillPod.findById(id);
    if (!pod) {
      return res.status(404).json({ error: { code: "NOT_FOUND", message: "SkillPod not found" } });
    }

    if (!pod.admin.equals(currentUser._id)) {
      return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only admin can remove members" } });
    }

    const targetId = new mongoose.Types.ObjectId(memberId);
    if (pod.admin.equals(targetId)) {
      return res.status(400).json({ error: { code: "CANNOT_REMOVE_ADMIN", message: "Cannot remove admin" } });
    }

    let removed = false;

    if (pod.contributors.some((c) => c.equals(targetId))) {
      pod.contributors = pod.contributors.filter((c) => !c.equals(targetId));
      await mongoose.model("User").updateOne({ _id: targetId }, { $pull: { contributorPods: pod._id } });
      removed = true;
    }

    if (pod.seekerMembers.some((s) => s.equals(targetId))) {
      pod.seekerMembers = pod.seekerMembers.filter((s) => !s.equals(targetId));
      await mongoose.model("User").updateOne({ _id: targetId }, { $pull: { seekerPods: pod._id } });
      removed = true;
    }

    if (!removed) {
      return res.status(400).json({ error: { code: "NOT_MEMBER", message: "User is not a member of this pod" } });
    }

    await pod.save();
    res.status(200).json({ message: "Member removed" });
  } catch (err) {
    console.error("remove member error", err);
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to remove member" } });
  }
});

// Seeker joins directly
skillPodRouter.post("/:id/join", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
    }
    if (user.role !== "SEEKER") {
      return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only seekers can join as seekers" } });
    }

    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid SkillPod id" } });
    }

    const pod = await SkillPod.findById(id);
    if (!pod || !pod.isActive) {
      return res.status(404).json({ error: { code: "NOT_FOUND", message: "SkillPod not found" } });
    }

    if (pod.seekerMembers.some((m) => m.equals(user._id))) {
      return res.status(400).json({ error: { code: "ALREADY_MEMBER", message: "Already a seeker in this SkillPod" } });
    }

    const subscription = await Subscription.findOne({ user: user._id });
    const plan = subscription?.plan || "BASIC";
    const seekerCurrentPodsCount = user.seekerPods.length;

    const validation = canAddSeeker(pod, user, seekerCurrentPodsCount, plan);
    if (!validation.ok) {
      return res.status(400).json({ error: { code: "LIMIT_REACHED", message: validation.reason } });
    }

    pod.seekerMembers.push(user._id);
    await pod.save();

    user.seekerPods.push(pod._id);
    await user.save();

    res.status(200).json({ message: "Joined SkillPod as seeker" });
  } catch (err) {
    console.error("seeker join error", err);
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to join SkillPod" } });
  }
});

// Seeker leaves pod
skillPodRouter.post("/:id/leave", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
    }
    if (user.role !== "SEEKER") {
      return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only seekers can leave as seekers" } });
    }

    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid SkillPod id" } });
    }

    const pod = await SkillPod.findById(id);
    if (!pod || !pod.isActive) {
      return res.status(404).json({ error: { code: "NOT_FOUND", message: "SkillPod not found" } });
    }

    pod.seekerMembers = pod.seekerMembers.filter((m) => !m.equals(user._id));
    await pod.save();

    user.seekerPods = user.seekerPods.filter((p) => !p.equals(pod._id));
    await user.save();

    res.status(200).json({ message: "Left SkillPod" });
  } catch (err) {
    console.error("seeker leave error", err);
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to leave SkillPod" } });
  }
});

// Admin removes seeker
skillPodRouter.delete("/:id/seekers/:userId", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const currentUser = req.user;
    if (!currentUser) {
      return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
    }

    const { id, userId } = req.params;
    if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(userId)) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid id" } });
    }

    const pod = await SkillPod.findById(id);
    if (!pod) {
      return res.status(404).json({ error: { code: "NOT_FOUND", message: "SkillPod not found" } });
    }

    if (!pod.admin.equals(currentUser._id)) {
      return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only admin can remove seekers" } });
    }

    const targetId = new mongoose.Types.ObjectId(userId);
    pod.seekerMembers = pod.seekerMembers.filter((s) => !s.equals(targetId));
    await pod.save();

    await mongoose.model("User").updateOne(
      { _id: targetId },
      { $pull: { seekerPods: pod._id } }
    );

    res.status(200).json({ message: "Seeker removed" });
  } catch (err) {
    console.error("remove seeker error", err);
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to remove seeker" } });
  }
});

// Admin blocks seeker
skillPodRouter.post("/:id/seekers/:userId/block", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const currentUser = req.user;
    if (!currentUser) {
      return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
    }

    const { id, userId } = req.params;
    if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(userId)) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid id" } });
    }

    const pod = await SkillPod.findById(id);
    if (!pod) {
      return res.status(404).json({ error: { code: "NOT_FOUND", message: "SkillPod not found" } });
    }

    if (!pod.admin.equals(currentUser._id)) {
      return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only admin can block seekers" } });
    }

    const targetId = new mongoose.Types.ObjectId(userId);
    if (!pod.blockedSeekers.some((s) => s.equals(targetId))) {
      pod.blockedSeekers.push(targetId);
    }
    pod.seekerMembers = pod.seekerMembers.filter((s) => !s.equals(targetId));
    await pod.save();

    await mongoose.model("User").updateOne(
      { _id: targetId },
      { $pull: { seekerPods: pod._id } }
    );

    res.status(200).json({ message: "Seeker blocked" });
  } catch (err) {
    console.error("block seeker error", err);
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to block seeker" } });
  }
});

