"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.contributorRouter = void 0;
const express_1 = require("express");
const mongoose_1 = __importDefault(require("mongoose"));
const auth_1 = require("../middleware/auth");
const User_1 = require("../models/User");
exports.contributorRouter = (0, express_1.Router)();
// Get contributor contribution score and stats
exports.contributorRouter.get("/contributors/:id/score", auth_1.authMiddleware, async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose_1.default.isValidObjectId(id)) {
            return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid contributor id" } });
        }
        const user = await User_1.User.findById(id).lean();
        if (!user || user.role !== "CONTRIBUTOR") {
            return res.status(404).json({ error: { code: "NOT_FOUND", message: "Contributor not found" } });
        }
        res.json({
            id: user._id,
            name: user.name,
            contributionStats: user.contributionStats
        });
    }
    catch (err) {
        console.error("get contributor score error", err);
        res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to load contributor score" } });
    }
});
