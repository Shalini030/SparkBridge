"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.io = void 0;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const mongoose_1 = __importDefault(require("mongoose"));
const env_1 = require("./config/env");
const auth_1 = require("./routes/auth");
const users_1 = require("./routes/users");
const skillpods_1 = require("./routes/skillpods");
const subscriptions_1 = require("./routes/subscriptions");
const discussions_1 = require("./routes/discussions");
const resources_1 = require("./routes/resources");
const sessions_1 = require("./routes/sessions");
const mentorship_1 = require("./routes/mentorship");
const contributors_1 = require("./routes/contributors");
const chat_1 = require("./routes/chat");
const http_1 = __importDefault(require("http"));
const socket_io_1 = require("socket.io");
const app = (0, express_1.default)();
const httpServer = http_1.default.createServer(app);
exports.io = new socket_io_1.Server(httpServer, {
    cors: { origin: "*", methods: ["GET", "POST", "PUT", "DELETE", "PATCH"] }
});
exports.io.on("connection", (socket) => {
    socket.on("join_pod", (podId) => {
        socket.join(podId);
    });
});
app.set("io", exports.io);
app.use((0, cors_1.default)());
app.use(express_1.default.json());
app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
});
app.use("/api/auth", auth_1.authRouter);
app.use("/api/users", users_1.userRouter);
app.use("/api/skillpods", skillpods_1.skillPodRouter);
app.use("/api/skillpods", chat_1.chatRouter);
app.use("/api/subscriptions", subscriptions_1.subscriptionRouter);
app.use("/api", discussions_1.discussionRouter);
app.use("/api", resources_1.resourceRouter);
app.use("/api", sessions_1.sessionRouter);
app.use("/api", mentorship_1.mentorshipRouter);
app.use("/api", contributors_1.contributorRouter);
async function start() {
    try {
        await mongoose_1.default.connect(env_1.env.mongoUri);
        console.log("Connected to MongoDB");
        httpServer.listen(env_1.env.port, () => {
            console.log(`Spark Bridge API listening on port ${env_1.env.port}`);
        });
    }
    catch (err) {
        console.error("Failed to start server", err);
        process.exit(1);
    }
}
start();
