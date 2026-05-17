import { Router } from "express";
import mongoose from "mongoose";
import { authMiddleware, AuthRequest } from "../middleware/auth";
import { SkillPod } from "../models/SkillPod";
import { ChatMessage } from "../models/ChatMessage";

export const chatRouter = Router();

chatRouter.get("/:id/chat/messages", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid SkillPod id" } });
    }

    const pod = await SkillPod.findById(id);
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

    const messages = await ChatMessage.find({ pod: id })
      .sort({ createdAt: 1 })
      .lean();

    res.json(messages);
  } catch (err) {
    console.error("fetch chat messages", err);
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to fetch chat messages" } });
  }
});

chatRouter.post("/:id/chat/messages", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { type, content, fileName } = req.body as {
      type?: "text" | "image" | "file" | "audio";
      content?: string;
      fileName?: string;
    };

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid SkillPod id" } });
    }

    if (!content || !content.trim()) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Message content is required" } });
    }

    const pod = await SkillPod.findById(id);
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

    const message = await ChatMessage.create({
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
      console.log(`Emitting newMessage to pod ${id}`);
      io.to(id).emit("newMessage", message);
    } else {
      console.log("ERROR: socket.io not found on req.app");
    }

    res.status(201).json(message);
  } catch (err) {
    console.error("post chat message", err);
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to send chat message" } });
  }
});
