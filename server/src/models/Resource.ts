import mongoose, { Schema, Document } from "mongoose";

export interface IResource extends Document {
  skillPod: mongoose.Types.ObjectId;
  uploadedBy: mongoose.Types.ObjectId;
  title: string;
  description?: string;
  type: "LINK" | "FILE" | "DOC";
  url?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ResourceSchema = new Schema<IResource>(
  {
    skillPod: { type: Schema.Types.ObjectId, ref: "SkillPod", required: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true },
    description: { type: String },
    type: { type: String, enum: ["LINK", "FILE", "DOC"], required: true },
    url: { type: String }
  },
  { timestamps: true }
);

export const Resource = mongoose.model<IResource>("Resource", ResourceSchema);

