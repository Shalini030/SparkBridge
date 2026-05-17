import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import { env } from "./config/env";
import { authRouter } from "./routes/auth";
import { userRouter } from "./routes/users";
import { skillPodRouter } from "./routes/skillpods";
import { subscriptionRouter } from "./routes/subscriptions";
import { discussionRouter } from "./routes/discussions";
import { resourceRouter } from "./routes/resources";
import { sessionRouter } from "./routes/sessions";
import { mentorshipRouter } from "./routes/mentorship";
import { contributorRouter } from "./routes/contributors";
import { chatRouter } from "./routes/chat";
import http from "http";
import { Server } from "socket.io";

const app = express();
const httpServer = http.createServer(app);
export const io = new Server(httpServer, {
  cors: { origin: "*", methods: ["GET", "POST", "PUT", "DELETE", "PATCH"] }
});

io.on("connection", (socket) => {
  console.log("A user connected to Socket.io:", socket.id);
  socket.on("join_pod", (podId: string) => {
    console.log(`Socket ${socket.id} joining pod: ${podId}`);
    socket.join(podId);
  });
  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });
});

app.set("io", io);

app.use(cors());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRouter);
app.use("/api/users", userRouter);
app.use("/api/skillpods", skillPodRouter);
app.use("/api/skillpods", chatRouter);
app.use("/api/subscriptions", subscriptionRouter);
app.use("/api", discussionRouter);
app.use("/api", resourceRouter);
app.use("/api", sessionRouter);
app.use("/api", mentorshipRouter);
app.use("/api", contributorRouter);

async function start() {
  try {
    await mongoose.connect(env.mongoUri);
    console.log("Connected to MongoDB");

    httpServer.listen(env.port, () => {
      console.log(`Spark Bridge API listening on port ${env.port}`);
    });
  } catch (err) {
    console.error("Failed to start server", err);
    process.exit(1);
  }
}

start();

