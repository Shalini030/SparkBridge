import mongoose, { Schema, Document } from "mongoose";

export type ActivityType =
  | "SESSION_CONDUCTED"
  | "SESSION_ATTENDED"
  | "MENTORSHIP"
  | "ANSWER_GIVEN"
  | "RESOURCE_SHARED";

export interface IActivityLog extends Document {
  user: mongoose.Types.ObjectId;
  type: ActivityType;
  relatedId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ActivityLogSchema = new Schema<IActivityLog>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: {
      type: String,
      enum: ["SESSION_CONDUCTED", "SESSION_ATTENDED", "MENTORSHIP", "ANSWER_GIVEN", "RESOURCE_SHARED"],
      required: true
    },
    relatedId: { type: Schema.Types.ObjectId }
  },
  { timestamps: true }
);

export const ActivityLog = mongoose.model<IActivityLog>("ActivityLog", ActivityLogSchema);

