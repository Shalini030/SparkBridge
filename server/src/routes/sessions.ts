import { Router } from "express";
import mongoose from "mongoose";
import { authMiddleware, AuthRequest } from "../middleware/auth";
import { SkillPod } from "../models/SkillPod";
import { Session } from "../models/Session";
import { logActivity } from "../services/contributionService";

export const sessionRouter = Router();

// Schedule session (Pro pods only, contributors)
sessionRouter.post("/skillpods/:podId/sessions", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
    }
    if (user.role !== "CONTRIBUTOR") {
      return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only contributors can schedule sessions" } });
    }
    const { podId } = req.params;
    if (!mongoose.isValidObjectId(podId)) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid SkillPod id" } });
    }

    const pod = await SkillPod.findById(podId);
    if (!pod) {
      return res.status(404).json({ error: { code: "NOT_FOUND", message: "SkillPod not found" } });
    }

    if (pod.type !== "PRO") {
      return res.status(400).json({ error: { code: "INVALID_POD_TYPE", message: "Only Pro SkillPods can host live sessions" } });
    }

    if (!pod.contributors.some((c) => c.equals(user._id))) {
      return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only pod contributors can host sessions" } });
    }

    const { title, description, scheduledAt, durationMinutes, meetingLink } = req.body as {
      title?: string;
      description?: string;
      scheduledAt?: string;
      durationMinutes?: number;
      meetingLink?: string;
    };

    if (!title || !scheduledAt || !durationMinutes || !meetingLink) {
      return res.status(400).json({
        error: { code: "VALIDATION_ERROR", message: "title, scheduledAt, durationMinutes, meetingLink are required" }
      });
    }

    const session = await Session.create({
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
  } catch (err) {
    console.error("create session error", err);
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to schedule session" } });
  }
});

// List sessions for pod
sessionRouter.get("/skillpods/:podId/sessions", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { podId } = req.params;
    if (!mongoose.isValidObjectId(podId)) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid SkillPod id" } });
    }
    const sessions = await Session.find({ skillPod: podId }).sort({ scheduledAt: -1 }).lean();
    res.json(sessions);
  } catch (err) {
    console.error("list sessions error", err);
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to list sessions" } });
  }
});

// Mark session complete and log activities
sessionRouter.post("/sessions/:sessionId/complete", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
    }
    const { sessionId } = req.params;
    if (!mongoose.isValidObjectId(sessionId)) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid session id" } });
    }

    const session = await Session.findById(sessionId);
    if (!session) {
      return res.status(404).json({ error: { code: "NOT_FOUND", message: "Session not found" } });
    }

    if (!session.host.equals(user._id)) {
      return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only host can complete session" } });
    }

    session.status = "COMPLETED";
    await session.save();

    await logActivity(user.id, "SESSION_CONDUCTED", session.id);

    for (const attendeeId of session.attendees) {
      await logActivity(attendeeId.toString(), "SESSION_ATTENDED", session.id);
    }

    res.status(200).json({ message: "Session marked as completed" });
  } catch (err) {
    console.error("complete session error", err);
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to complete session" } });
  }
});

// Join session (track attendance)
sessionRouter.post("/sessions/:sessionId/join", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
    }
    const { sessionId } = req.params;
    if (!mongoose.isValidObjectId(sessionId)) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid session id" } });
    }

    const session = await Session.findById(sessionId);
    if (!session) {
      return res.status(404).json({ error: { code: "NOT_FOUND", message: "Session not found" } });
    }

    // Don't add host to attendees
    if (!session.host.equals(user._id)) {
      await Session.updateOne(
        { _id: sessionId },
        { $addToSet: { attendees: user._id } }
      );
    }

    res.status(200).json({ message: "Joined session" });
  } catch (err) {
    console.error("join session error", err);
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to join session" } });
  }
});

