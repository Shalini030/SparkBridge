import mongoose, { Schema, Document } from "mongoose";

export interface IMentorship extends Document {
  skillPod: mongoose.Types.ObjectId;
  seeker: mongoose.Types.ObjectId;
  contributor: mongoose.Types.ObjectId;
  topic: string;
  status: "REQUESTED" | "ACCEPTED" | "COMPLETED" | "CANCELLED";
  notes?: string;
  requestedAt: Date;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const MentorshipSchema = new Schema<IMentorship>(
  {
    skillPod: { type: Schema.Types.ObjectId, ref: "SkillPod", required: true },
    seeker: { type: Schema.Types.ObjectId, ref: "User", required: true },
    contributor: { type: Schema.Types.ObjectId, ref: "User", required: true },
    topic: { type: String, required: true },
    status: {
      type: String,
      enum: ["REQUESTED", "ACCEPTED", "COMPLETED", "CANCELLED"],
      default: "REQUESTED"
    },
    notes: { type: String },
    requestedAt: { type: Date, default: () => new Date() },
    completedAt: { type: Date }
  },
  { timestamps: true }
);

export const Mentorship = mongoose.model<IMentorship>("Mentorship", MentorshipSchema);

