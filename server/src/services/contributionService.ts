import { ActivityLog, ActivityType } from "../models/ActivityLog";
import { User } from "../models/User";
import { Session } from "../models/Session";

export async function logActivity(userId: string, type: ActivityType, relatedId?: string) {
  await ActivityLog.create({
    user: userId,
    type,
    relatedId
  });
  await updateStatsForUser(userId);
}

export async function updateStatsForUser(userId: string) {
  const [conducted, attended, mentorship, answers, resources, completedSessions] = await Promise.all([
    ActivityLog.countDocuments({ user: userId, type: "SESSION_CONDUCTED" }),
    ActivityLog.countDocuments({ user: userId, type: "SESSION_ATTENDED" }),
    ActivityLog.countDocuments({ user: userId, type: "MENTORSHIP" }),
    ActivityLog.countDocuments({ user: userId, type: "ANSWER_GIVEN" }),
    ActivityLog.countDocuments({ user: userId, type: "RESOURCE_SHARED" }),
    Session.find({ host: userId, status: "COMPLETED" }, { durationMinutes: 1 }).lean()
  ]);

  const contributionScore =
    conducted * 10 +
    mentorship * 6 +
    answers * 2 +
    resources * 3 +
    attended * 1;

  const totalSessionDurationMinutes = completedSessions.reduce((acc, s) => acc + (s.durationMinutes || 0), 0);

  await User.updateOne(
    { _id: userId },
    {
      $set: {
        "contributionStats.sessionsConducted": conducted,
        "contributionStats.sessionsAttended": attended,
        "contributionStats.mentorshipSessions": mentorship,
        "contributionStats.answersGiven": answers,
        "contributionStats.resourcesShared": resources,
        "contributionStats.contributionScore": contributionScore,
        "contributionStats.totalSessionDurationMinutes": totalSessionDurationMinutes
      }
    }
  );
}

