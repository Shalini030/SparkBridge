import mongoose, { Schema, Document } from "mongoose";

export type SeekerPlan = "BASIC" | "PRO";

export interface ISubscription extends Document {
  user: mongoose.Types.ObjectId;
  plan: SeekerPlan;
  status: "ACTIVE" | "CANCELLED";
  startDate: Date;
  endDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const SubscriptionSchema = new Schema<ISubscription>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    plan: { type: String, enum: ["BASIC", "PRO"], default: "BASIC" },
    status: { type: String, enum: ["ACTIVE", "CANCELLED"], default: "ACTIVE" },
    startDate: { type: Date, default: () => new Date() },
    endDate: { type: Date }
  },
  { timestamps: true }
);

export const Subscription = mongoose.model<ISubscription>("Subscription", SubscriptionSchema);

