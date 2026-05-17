import { Router } from "express";
import mongoose from "mongoose";
import { authMiddleware, AuthRequest } from "../middleware/auth";
import { DiscussionThread, DiscussionMessage } from "../models/Discussion";
import { SkillPod } from "../models/SkillPod";
import { logActivity } from "../services/contributionService";

export const discussionRouter = Router();

// Create thread within a SkillPod
discussionRouter.post("/skillpods/:podId/threads", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
    }
    const { podId } = req.params;
    if (!mongoose.isValidObjectId(podId)) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid SkillPod id" } });
    }
    const pod = await SkillPod.findById(podId);
    if (!pod) {
      return res.status(404).json({ error: { code: "NOT_FOUND", message: "SkillPod not found" } });
    }

    const { title, tag } = req.body as { title?: string; tag?: string };
    if (!title) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "title is required" } });
    }

    const thread = await DiscussionThread.create({
      skillPod: pod._id,
      createdBy: user._id,
      title,
      tag
    });

    res.status(201).json(thread);
  } catch (err) {
    console.error("create thread error", err);
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to create thread" } });
  }
});

// List threads for a SkillPod
discussionRouter.get("/skillpods/:podId/threads", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { podId } = req.params;
    if (!mongoose.isValidObjectId(podId)) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid SkillPod id" } });
    }
    const threads = await DiscussionThread.find({ skillPod: podId }).sort({ createdAt: -1 }).lean();
    res.json(threads);
  } catch (err) {
    console.error("list threads error", err);
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to list threads" } });
  }
});

// Post message in thread
discussionRouter.post("/threads/:threadId/messages", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
    }
    const { threadId } = req.params;
    if (!mongoose.isValidObjectId(threadId)) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid thread id" } });
    }

    const thread = await DiscussionThread.findById(threadId);
    if (!thread) {
      return res.status(404).json({ error: { code: "NOT_FOUND", message: "Thread not found" } });
    }

    const { content, isAnswer } = req.body as { content?: string; isAnswer?: boolean };
    if (!content) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "content is required" } });
    }

    const message = await DiscussionMessage.create({
      thread: thread._id,
      author: user._id,
      content,
      isAnswer: Boolean(isAnswer && user.role === "CONTRIBUTOR")
    });

    if (message.isAnswer && user.role === "CONTRIBUTOR") {
      await logActivity(user.id, "ANSWER_GIVEN", message.id);
    }

    res.status(201).json(message);
  } catch (err) {
    console.error("post message error", err);
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to post message" } });
  }
});

