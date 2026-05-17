"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.subscriptionRouter = void 0;
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const Subscription_1 = require("../models/Subscription");
exports.subscriptionRouter = (0, express_1.Router)();
// Get current seeker subscription
exports.subscriptionRouter.get("/me", auth_1.authMiddleware, async (req, res) => {
    try {
        const user = req.user;
        if (!user) {
            return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
        }
        if (user.role !== "SEEKER") {
            return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only seekers have subscriptions" } });
        }
        let sub = await Subscription_1.Subscription.findOne({ user: user._id });
        if (!sub) {
            sub = await Subscription_1.Subscription.create({
                user: user._id,
                plan: "BASIC",
                status: "ACTIVE"
            });
        }
        res.json(sub.toObject());
    }
    catch (err) {
        console.error("get subscription error", err);
        res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to load subscription" } });
    }
});
// Upgrade to PRO (simulated payment)
exports.subscriptionRouter.post("/upgrade", auth_1.authMiddleware, async (req, res) => {
    try {
        const user = req.user;
        if (!user) {
            return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Not authenticated" } });
        }
        if (user.role !== "SEEKER") {
            return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only seekers can upgrade" } });
        }
        const now = new Date();
        const sub = await Subscription_1.Subscription.findOneAndUpdate({ user: user._id }, {
            user: user._id,
            plan: "PRO",
            status: "ACTIVE",
            startDate: now,
            endDate: undefined
        }, { upsert: true, new: true });
        res.json({
            subscription: sub,
            paymentStatus: "SIMULATED_SUCCESS"
        });
    }
    catch (err) {
        console.error("upgrade subscription error", err);
        res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Failed to upgrade subscription" } });
    }
});
