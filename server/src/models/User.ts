import mongoose, { Schema, Document } from "mongoose";

export type UserRole = "CONTRIBUTOR" | "SEEKER";

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  skills: string[];
  experience?: string;
  contributorPods: mongoose.Types.ObjectId[];
  seekerPods: mongoose.Types.ObjectId[];
  contributionStats?: {
    sessionsConducted: number;
    sessionsAttended: number;
    mentorshipSessions: number;
    answersGiven: number;
    resourcesShared: number;
    contributionScore: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const ContributionStatsSchema = new Schema(
  {
    sessionsConducted: { type: Number, default: 0 },
    sessionsAttended: { type: Number, default: 0 },
    mentorshipSessions: { type: Number, default: 0 },
    answersGiven: { type: Number, default: 0 },
    resourcesShared: { type: Number, default: 0 },
    contributionScore: { type: Number, default: 0 },
    totalSessionDurationMinutes: { type: Number, default: 0 }
  },
  { _id: false }
);

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, index: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["CONTRIBUTOR", "SEEKER"], required: true },
    skills: { type: [String], default: [] },
    experience: { type: String },
    contributorPods: [{ type: Schema.Types.ObjectId, ref: "SkillPod" }],
    seekerPods: [{ type: Schema.Types.ObjectId, ref: "SkillPod" }],
    contributionStats: { type: ContributionStatsSchema, default: () => ({}) }
  },
  { timestamps: true }
);

export const User = mongoose.model<IUser>("User", UserSchema);

