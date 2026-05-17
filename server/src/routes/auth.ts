import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models/User";
import { env } from "../config/env";

export const authRouter = Router();

authRouter.post("/signup", async (req, res) => {
  try {
    const { name, email, password, role } = req.body as {
      name?: string;
      email?: string;
      password?: string;
      role?: string;
    };

    if (!name || !email || !password || !role) {
      return res.status(400).json({
        error: { code: "VALIDATION_ERROR", message: "name, email, password and role are required" }
      });
    }

    if (role !== "CONTRIBUTOR" && role !== "SEEKER") {
      return res.status(400).json({
        error: { code: "VALIDATION_ERROR", message: "role must be CONTRIBUTOR or SEEKER" }
      });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({
        error: { code: "EMAIL_IN_USE", message: "Email already registered" }
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      passwordHash,
      role,
      skills: []
    });

    const signOptions: jwt.SignOptions = { expiresIn: env.jwtExpiresIn };
    const token = jwt.sign({ userId: user.id, role: user.role }, env.jwtSecret, signOptions);

    res.status(201).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        skills: user.skills,
        experience: user.experience,
        contributionStats: user.contributionStats
      }
    });
  } catch (err) {
    console.error("signup error", err);
    res.status(500).json({
      error: { code: "INTERNAL_ERROR", message: "Failed to sign up" }
    });
  }
});

authRouter.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body as {
      email?: string;
      password?: string;
    };

    if (!email || !password) {
      return res.status(400).json({
        error: { code: "VALIDATION_ERROR", message: "email and password are required" }
      });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({
        error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password" }
      });
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return res.status(401).json({
        error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password" }
      });
    }

    const signOptions: jwt.SignOptions = { expiresIn: env.jwtExpiresIn };
    const token = jwt.sign({ userId: user.id, role: user.role }, env.jwtSecret, signOptions);

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        skills: user.skills,
        experience: user.experience,
        contributionStats: user.contributionStats
      }
    });
  } catch (err) {
    console.error("login error", err);
    res.status(500).json({
      error: { code: "INTERNAL_ERROR", message: "Failed to login" }
    });
  }
});

