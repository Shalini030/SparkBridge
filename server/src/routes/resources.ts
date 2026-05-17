import { Router } from "express";
import mongoose from "mongoose";
import { authMiddleware, AuthRequest } from "../middleware/auth";
import { Resource } from "../models/Resource";
import { SkillPod } from "../models/SkillPod";
import { logActivity } from "../services/contributionService";

export const resourceRouter = Router();

// Create resource
resourceRouter.post("/skillpods/:podId/resources", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
    }
    if (user.role !== "CONTRIBUTOR") {
      return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only contributors can share resources" } });
    }

    const { podId } = req.params;
    if (!mongoose.isValidObjectId(podId)) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid SkillPod id" } });
    }

    const pod = await SkillPod.findById(podId);
    if (!pod) {
      return res.status(404).json({ error: { code: "NOT_FOUND", message: "SkillPod not found" } });
    }

    const { title, description, type, url } = req.body as {
      title?: string;
      description?: string;
      type?: string;
      url?: string;
    };

    if (!title || !type) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "title and type are required" } });
    }

    const resource = await Resource.create({
      skillPod: pod._id,
      uploadedBy: user._id,
      title,
      description,
      type,
      url
    });

    await logActivity(user.id, "RESOURCE_SHARED", resource.id);

    res.status(201).json(resource);
  } catch (err) {
    console.error("create resource error", err);
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to create resource" } });
  }
});

// List resources
resourceRouter.get("/skillpods/:podId/resources", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { podId } = req.params;
    if (!mongoose.isValidObjectId(podId)) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid SkillPod id" } });
    }
    const resources = await Resource.find({ skillPod: podId }).sort({ createdAt: -1 }).lean();
    res.json(resources);
  } catch (err) {
    console.error("list resources error", err);
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to list resources" } });
  }
});

