"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.logActivity = logActivity;
exports.updateStatsForUser = updateStatsForUser;
const ActivityLog_1 = require("../models/ActivityLog");
const User_1 = require("../models/User");
const Session_1 = require("../models/Session");
async function logActivity(userId, type, relatedId) {
    await ActivityLog_1.ActivityLog.create({
        user: userId,
        type,
        relatedId
    });
    await updateStatsForUser(userId);
}
async function updateStatsForUser(userId) {
    const [conducted, attended, mentorship, answers, resources, completedSessions] = await Promise.all([
        ActivityLog_1.ActivityLog.countDocuments({ user: userId, type: "SESSION_CONDUCTED" }),
        ActivityLog_1.ActivityLog.countDocuments({ user: userId, type: "SESSION_ATTENDED" }),
        ActivityLog_1.ActivityLog.countDocuments({ user: userId, type: "MENTORSHIP" }),
        ActivityLog_1.ActivityLog.countDocuments({ user: userId, type: "ANSWER_GIVEN" }),
        ActivityLog_1.ActivityLog.countDocuments({ user: userId, type: "RESOURCE_SHARED" }),
        Session_1.Session.find({ host: userId, status: "COMPLETED" }, { durationMinutes: 1 }).lean()
    ]);
    const contributionScore = conducted * 10 +
        mentorship * 6 +
        answers * 2 +
        resources * 3 +
        attended * 1;
    const totalSessionDurationMinutes = completedSessions.reduce((acc, s) => acc + (s.durationMinutes || 0), 0);
    await User_1.User.updateOne({ _id: userId }, {
        $set: {
            "contributionStats.sessionsConducted": conducted,
            "contributionStats.sessionsAttended": attended,
            "contributionStats.mentorshipSessions": mentorship,
            "contributionStats.answersGiven": answers,
            "contributionStats.resourcesShared": resources,
            "contributionStats.contributionScore": contributionScore,
            "contributionStats.totalSessionDurationMinutes": totalSessionDurationMinutes
        }
    });
}
