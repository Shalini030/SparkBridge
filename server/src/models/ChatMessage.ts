import mongoose, { Schema, Document } from "mongoose";

export type ChatMessageType = "text" | "image" | "file" | "audio";

export interface IChatMessage extends Document {
  pod: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  userName: string;
  role: "CONTRIBUTOR" | "SEEKER";
  type: ChatMessageType;
  content: string;
  fileName?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ChatMessageSchema = new Schema<IChatMessage>(
  {
    pod: { type: Schema.Types.ObjectId, ref: "SkillPod", required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    userName: { type: String, required: true },
    role: { type: String, enum: ["CONTRIBUTOR", "SEEKER"], required: true },
    type: { type: String, enum: ["text", "image", "file", "audio"], default: "text" },
    content: { type: String, required: true },
    fileName: { type: String }
  },
  { timestamps: true }
);

export const ChatMessage = mongoose.model<IChatMessage>("ChatMessage", ChatMessageSchema);
