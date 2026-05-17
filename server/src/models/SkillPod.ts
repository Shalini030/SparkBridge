import mongoose, { Schema, Document } from "mongoose";

export type SkillPodType = "BASIC" | "PRO";

export interface ISkillPod extends Document {
  name: string;
  description?: string;
  skillDomain: string;
  type: SkillPodType;
  createdBy: mongoose.Types.ObjectId;
  admin: mongoose.Types.ObjectId;
  contributors: mongoose.Types.ObjectId[];
  seekerMembers: mongoose.Types.ObjectId[];
  blockedSeekers: mongoose.Types.ObjectId[];
  pendingContributorRequests: mongoose.Types.ObjectId[];
  maxContributors: number;
  maxSeekers: number;
  maxMembers: number;
  isActive: boolean;
  isPaid: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const SkillPodSchema = new Schema<ISkillPod>(
  {
    name: { type: String, required: true },
    description: { type: String },
    skillDomain: { type: String, required: true },
    type: { type: String, enum: ["BASIC", "PRO"], required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    admin: { type: Schema.Types.ObjectId, ref: "User", required: true },
    contributors: [{ type: Schema.Types.ObjectId, ref: "User" }],
    seekerMembers: [{ type: Schema.Types.ObjectId, ref: "User" }],
    blockedSeekers: [{ type: Schema.Types.ObjectId, ref: "User" }],
    pendingContributorRequests: [{ type: Schema.Types.ObjectId, ref: "User" }],
    maxContributors: { type: Number, default: 5, min: 1 },
    maxSeekers: { type: Number, default: 25, min: 0 },
    maxMembers: { type: Number, default: 30, min: 1 },
    isActive: { type: Boolean, default: true },
    isPaid: { type: Boolean, default: false }
  },
  { timestamps: true }
);

export const SkillPod = mongoose.model<ISkillPod>("SkillPod", SkillPodSchema);

