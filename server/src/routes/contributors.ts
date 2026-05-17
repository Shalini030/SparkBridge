import { Router } from "express";
import mongoose from "mongoose";
import { authMiddleware, AuthRequest } from "../middleware/auth";
import { User } from "../models/User";

export const contributorRouter = Router();

// Get contributor contribution score and stats
contributorRouter.get("/contributors/:id/score", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid contributor id" } });
    }

    const user = await User.findById(id).lean();
    if (!user || user.role !== "CONTRIBUTOR") {
      return res.status(404).json({ error: { code: "NOT_FOUND", message: "Contributor not found" } });
    }

    res.json({
      id: user._id,
      name: user.name,
      contributionStats: user.contributionStats
    });
  } catch (err) {
    console.error("get contributor score error", err);
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to load contributor score" } });
  }
});

