"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.canAddContributor = canAddContributor;
exports.canAddSeeker = canAddSeeker;
function canAddContributor(pod, currentContributorsCount) {
    const totalMembers = currentContributorsCount + pod.seekerMembers.length;
    if (currentContributorsCount >= pod.maxContributors) {
        return { ok: false, reason: "Maximum contributors reached for this SkillPod" };
    }
    if (totalMembers >= pod.maxMembers) {
        return { ok: false, reason: "Maximum total members reached for this SkillPod" };
    }
    return { ok: true };
}
function canAddSeeker(pod, seeker, seekerCurrentPodsCount, plan) {
    const totalMembers = pod.contributors.length + pod.seekerMembers.length;
    if (pod.blockedSeekers.some((id) => id.equals(seeker._id))) {
        return { ok: false, reason: "You are blocked from this SkillPod" };
    }
    if (pod.seekerMembers.length >= pod.maxSeekers) {
        return { ok: false, reason: "Maximum seekers reached for this SkillPod" };
    }
    if (totalMembers >= pod.maxMembers) {
        return { ok: false, reason: "Maximum total members reached for this SkillPod" };
    }
    if (plan === "BASIC" && seekerCurrentPodsCount >= 2) {
        return { ok: false, reason: "Basic seekers can only join up to 2 SkillPods" };
    }
    if (plan === "PRO" && seekerCurrentPodsCount >= 5) {
        return { ok: false, reason: "Pro seekers can only join up to 5 SkillPods" };
    }
    return { ok: true };
}
