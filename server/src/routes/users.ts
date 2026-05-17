import { Router } from "express";
import { authMiddleware, AuthRequest } from "../middleware/auth";

export const userRouter = Router();

userRouter.get("/me", authMiddleware, (req: AuthRequest, res) => {
  if (!req.user) {
    return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
  }

  const user = req.user;

  res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    skills: user.skills,
    experience: user.experience,
    contributorPods: user.contributorPods,
    seekerPods: user.seekerPods,
    contributionStats: user.contributionStats
  });
});

userRouter.put("/me", authMiddleware, async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
    }

    const { name, skills, experience } = req.body as {
      name?: string;
      skills?: string[];
      experience?: string;
    };

    if (name !== undefined) {
      req.user.name = name;
    }
    if (skills !== undefined) {
      req.user.skills = Array.isArray(skills) ? skills : [];
    }
    if (experience !== undefined) {
      req.user.experience = experience;
    }

    await req.user.save();

    res.json({
      id: req.user.id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      skills: req.user.skills,
      experience: req.user.experience,
      contributorPods: req.user.contributorPods,
      seekerPods: req.user.seekerPods,
      contributionStats: req.user.contributionStats
    });
  } catch (err) {
    console.error("update profile error", err);
    res.status(500).json({
      error: { code: "INTERNAL_ERROR", message: "Failed to update profile" }
    });
  }
});

