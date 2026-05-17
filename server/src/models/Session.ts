import mongoose, { Schema, Document } from "mongoose";

export interface ISession extends Document {
  skillPod: mongoose.Types.ObjectId;
  host: mongoose.Types.ObjectId;
  title: string;
  description?: string;
  scheduledAt: Date;
  durationMinutes: number;
  meetingLink: string;
  status: "SCHEDULED" | "COMPLETED" | "CANCELLED";
  attendees: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const SessionSchema = new Schema<ISession>(
  {
    skillPod: { type: Schema.Types.ObjectId, ref: "SkillPod", required: true },
    host: { type: Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true },
    description: { type: String },
    scheduledAt: { type: Date, required: true },
    durationMinutes: { type: Number, required: true },
    meetingLink: { type: String, required: true },
    status: { type: String, enum: ["SCHEDULED", "COMPLETED", "CANCELLED"], default: "SCHEDULED" },
    attendees: [{ type: Schema.Types.ObjectId, ref: "User" }]
  },
  { timestamps: true }
);

export const Session = mongoose.model<ISession>("Session", SessionSchema);

