import mongoose, { Schema, Document } from "mongoose";

export type ThreadTag = "QUESTION" | "ANNOUNCEMENT" | "GENERAL";

export interface IDiscussionThread extends Document {
  skillPod: mongoose.Types.ObjectId;
  createdBy: mongoose.Types.ObjectId;
  title: string;
  tag?: ThreadTag;
  createdAt: Date;
  updatedAt: Date;
}

export interface IDiscussionMessage extends Document {
  thread: mongoose.Types.ObjectId;
  author: mongoose.Types.ObjectId;
  content: string;
  isAnswer: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const DiscussionThreadSchema = new Schema<IDiscussionThread>(
  {
    skillPod: { type: Schema.Types.ObjectId, ref: "SkillPod", required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true },
    tag: { type: String, enum: ["QUESTION", "ANNOUNCEMENT", "GENERAL"] }
  },
  { timestamps: true }
);

const DiscussionMessageSchema = new Schema<IDiscussionMessage>(
  {
    thread: { type: Schema.Types.ObjectId, ref: "DiscussionThread", required: true },
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: String, required: true },
    isAnswer: { type: Boolean, default: false }
  },
  { timestamps: true }
);

export const DiscussionThread = mongoose.model<IDiscussionThread>("DiscussionThread", DiscussionThreadSchema);
export const DiscussionMessage = mongoose.model<IDiscussionMessage>("DiscussionMessage", DiscussionMessageSchema);

