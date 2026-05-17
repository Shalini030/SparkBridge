import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { apiGet, apiDelete, joinSkillPodAPI, leaveSkillPodAPI, apiPost } from "../api/client";

type Role = "CONTRIBUTOR" | "SEEKER";

interface UserMe {
  id: string;
  name: string;
  email: string;
  role: Role;
  skills: string[];
  seekerPods?: string[];
  experience?: string;
  contributionStats?: {
     podsCreated: number;
     seekerCountInPods: number;
     totalSessionDurationMinutes: number;
     sessionsAttended: number;
  };
}

interface SkillPodSummary {
  _id: string;
  name: string;
  type: "BASIC" | "PRO";
  skillDomain: string;
  contributors: Array<string | { _id: string; name: string }>;
  seekerMembers: Array<string | { _id: string; name: string }>;
  pendingContributorRequests?: Array<{ _id: string; name: string }>;
  admin: string;
}

export function DashboardPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<UserMe | null>(null);
  const [pods, setPods] = useState<SkillPodSummary[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [joiningPodId, setJoiningPodId] = useState<string | null>(null);
  const [requestingContributorPodId, setRequestingContributorPodId] = useState<string | null>(null);
  const [searchDomain, setSearchDomain] = useState("");

  useEffect(() => {
    if (location.state?.successMessage) {
      setError(location.state.successMessage as string);
      window.history.replaceState({}, document.title);
    }
    async function load() {
      try {
        const me = await apiGet<UserMe>("/users/me");
        setUser(me);
        const podsData = await apiGet<SkillPodSummary[]>("/skillpods");
        setPods(podsData);
      } catch (err) {
        setError((err as Error).message);
      }
    }
    load();
  }, [location.state]);

  async function handleDeletePod(podId: string) {
    if (!user || user.role !== "CONTRIBUTOR") return;
    try {
      await apiDelete<void>(`/skillpods/${podId}`);
      setPods((prev) => prev.filter((pod) => pod._id !== podId));
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function handleRequestContributorAccess(podId: string) {
    if (!user || user.role !== "CONTRIBUTOR") return;
    try {
      setRequestingContributorPodId(podId);
      await apiPost<void>(`/skillpods/${podId}/contributors/request`);
      setPods((prev) =>
        prev.map((pod) =>
          pod._id === podId
            ? { ...pod, pendingContributorRequests: [...(pod.pendingContributorRequests || []), { _id: user!.id, name: user!.name }] }
            : pod
        )
      );
      setError("Contributor request submitted. Admin approval pending.");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setRequestingContributorPodId(null);
    }
  }

  async function handleWithdrawRequest(podId: string) {
    if (!user || user.role !== "CONTRIBUTOR") return;
    try {
      setRequestingContributorPodId(podId);
      await apiPost<void>(`/skillpods/${podId}/contributors/withdraw`);
      setPods((prev) =>
        prev.map((pod) =>
          pod._id === podId
            ? { ...pod, pendingContributorRequests: (pod.pendingContributorRequests || []).filter((r) => r._id !== user.id) }
            : pod
        )
      );
      setError("Request withdrawn.");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setRequestingContributorPodId(null);
    }
  }

  async function handleJoinPod(podId: string) {
    if (!user || user.role !== "SEEKER") return;
    try {
      setJoiningPodId(podId);
      await joinSkillPodAPI(podId);
      setPods((prev) =>
        prev.map((pod) =>
          pod._id === podId
            ? { ...pod, seekerMembers: [...pod.seekerMembers, user.id] }
            : pod
        )
      );
      setUser((prev) =>
        prev
          ? {
              ...prev,
              seekerPods: [...(prev.seekerPods ?? []), podId]
            }
          : prev
      );
    } catch (err) {
      if ((err as Error).message.includes("up to 2 SkillPods")) {
         setError("Basic seekers can only join up to 2 SkillPods");
      } else {
         setError((err as Error).message);
      }
    } finally {
      setJoiningPodId(null);
    }
  }

  async function handleLeavePod(podId: string) {
    if (!user || user.role !== "SEEKER") return;
    try {
      setJoiningPodId(podId);
      await leaveSkillPodAPI(podId);
      setPods((prev) =>
        prev.map((pod) =>
          pod._id === podId
            ? { ...pod, seekerMembers: pod.seekerMembers.filter((member) => getMemberId(member) !== user.id) }
            : pod
        )
      );
      setUser((prev) =>
        prev
          ? {
              ...prev,
              seekerPods: (prev.seekerPods ?? []).filter((id) => id !== podId)
            }
          : prev
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setJoiningPodId(null);
    }
  }

  function getMemberId(member: string | { _id: string; name: string }): string {
    return typeof member === "string" ? member : member._id;
  }

  function isMemberInList(members: Array<string | { _id: string; name: string }>, memberId: string): boolean {
    return members.some((m) => getMemberId(m) === memberId);
  }

  return (
    <div className="card" style={{ maxWidth: "1200px" }}>
      {error && (
        <div className="error-banner" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", marginBottom: "1.5rem" }}>
          <span style={{ flex: 1 }}>{error}</span>
          {user?.role === "SEEKER" && error === "Basic seekers can only join up to 2 SkillPods" && (
            <button
              className="primary-btn"
              style={{ fontSize: "0.75rem", padding: "0.3rem 0.75rem", margin: "0" }}
              onClick={() => navigate("/subscription")}
            >
              Upgrade plan
            </button>
          )}
          <button
            onClick={() => setError(null)}
            className="link-btn"
            style={{ color: "#f87171", fontSize: "1.25rem", padding: "0 0.2rem" }}
          >
            ×
          </button>
        </div>
      )}

      {user ? (
        <>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
            <div>
              <h2 style={{ margin: "0 0 0.5rem 0" }}>Welcome, {user.name}</h2>
              <span className="pill active">{user.role}</span>
            </div>
            
            {user.role === "CONTRIBUTOR" && (
              <button className="primary-btn" onClick={() => navigate("/create-pod")}>
                + Create SkillPod
              </button>
            )}
            {user.role === "SEEKER" && (
              <button className="secondary-btn" onClick={() => navigate("/subscription")}>
                View Subscription
              </button>
            )}
          </div>

          {/* Analytics Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1.25rem", marginBottom: "2rem" }}>
            {user.role === "CONTRIBUTOR" ? (
              <>
                <div style={{ background: "rgba(99, 102, 241, 0.1)", border: "1px solid rgba(99, 102, 241, 0.2)", borderRadius: "1rem", padding: "1.25rem" }}>
                  <div className="muted" style={{ fontSize: "0.85rem", marginBottom: "0.5rem" }}>Pods Mentoring</div>
                  <div style={{ fontSize: "1.75rem", fontWeight: 700, color: "#e2e8f0" }}>
                    {pods.filter(p => p.admin === user.id).length}
                  </div>
                </div>
                <div style={{ background: "rgba(34, 211, 238, 0.1)", border: "1px solid rgba(34, 211, 238, 0.2)", borderRadius: "1rem", padding: "1.25rem" }}>
                  <div className="muted" style={{ fontSize: "0.85rem", marginBottom: "0.5rem" }}>Mentoring Minutes</div>
                  <div style={{ fontSize: "1.75rem", fontWeight: 700, color: "#22d3ee" }}>
                    {user.contributionStats?.totalSessionDurationMinutes || 0}
                  </div>
                </div>
                <div style={{ background: "rgba(16, 185, 129, 0.1)", border: "1px solid rgba(16, 185, 129, 0.2)", borderRadius: "1rem", padding: "1.25rem" }}>
                  <div className="muted" style={{ fontSize: "0.85rem", marginBottom: "0.5rem" }}>Total Seekers</div>
                  <div style={{ fontSize: "1.75rem", fontWeight: 700, color: "#10b981" }}>
                    {pods.filter(p => p.admin === user.id).reduce((acc, pod) => acc + pod.seekerMembers.length, 0)}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div style={{ background: "rgba(99, 102, 241, 0.1)", border: "1px solid rgba(99, 102, 241, 0.2)", borderRadius: "1rem", padding: "1.25rem" }}>
                  <div className="muted" style={{ fontSize: "0.85rem", marginBottom: "0.5rem" }}>Pods Enrolled</div>
                  <div style={{ fontSize: "1.75rem", fontWeight: 700, color: "#e2e8f0" }}>{user.seekerPods?.length || 0}</div>
                </div>
                <div style={{ background: "rgba(34, 211, 238, 0.1)", border: "1px solid rgba(34, 211, 238, 0.2)", borderRadius: "1rem", padding: "1.25rem" }}>
                  <div className="muted" style={{ fontSize: "0.85rem", marginBottom: "0.5rem" }}>Sessions Attended</div>
                  <div style={{ fontSize: "1.75rem", fontWeight: 700, color: "#22d3ee" }}>{user.contributionStats?.sessionsAttended || 0}</div>
                </div>
              </>
            )}
          </div>

          <h3 style={{ borderBottom: "1px solid rgba(255,255,255,0.1)", paddingBottom: "1rem", marginBottom: "1.5rem" }}>Explore SkillPods</h3>
          
          <div style={{ marginBottom: "1.5rem" }}>
            <input
              type="text"
              value={searchDomain}
              onChange={(e) => setSearchDomain(e.target.value)}
              placeholder="Search by skill domain or name..."
              style={{ width: "100%", padding: "0.75rem 1rem", borderRadius: "0.75rem", background: "rgba(0,0,0,0.2)", border: "1px solid rgba(255,255,255,0.1)" }}
            />
          </div>

          <div className="pod-grid">
            {pods
              .filter((pod) =>
                searchDomain.trim().length === 0 ||
                pod.skillDomain.toLowerCase().includes(searchDomain.trim().toLowerCase()) ||
                pod.name.toLowerCase().includes(searchDomain.trim().toLowerCase())
              )
              .map((pod) => {
                const isAdmin = user.role === "CONTRIBUTOR" && pod.admin === user.id;
                const isJoinedAsSeeker = user.role === "SEEKER" && isMemberInList(pod.seekerMembers, user.id);
                const isJoinedAsContributor = user.role === "CONTRIBUTOR" && isMemberInList(pod.contributors, user.id);

                return (
                  <div key={pod._id} className="pod-card">
                    <div>
                      <div className="pod-header">
                        <h4 style={{ margin: 0, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                          {pod.name}
                          {isAdmin && <span className="pill small active" style={{ fontSize: "0.65rem", padding: "0.15rem 0.4rem", height: "fit-content" }}>Admin</span>}
                        </h4>
                        <span className="pill small">{pod.type}</span>
                      </div>
                      <p className="muted" style={{ marginBottom: "0.5rem" }}>{pod.skillDomain}</p>
                      <p className="muted" style={{ fontSize: "0.8rem", marginBottom: "1rem" }}>
                        {pod.contributors.length} contributors · {pod.seekerMembers.length} seekers
                      </p>
                    </div>

                    <div className="button-row" style={{ display: "flex", gap: "0.5rem" }}>
                      {user.role === "SEEKER" && (
                        isJoinedAsSeeker ? (
                          <>
                            <button className="primary-btn" style={{ fontSize: "0.8rem", padding: "0.4rem 1rem", flex: 1 }} onClick={() => navigate(`/pod/${pod._id}/workspace`)}>
                              Workspace
                            </button>
                            <button className="danger-btn" style={{ fontSize: "0.8rem", padding: "0.4rem 1rem", flex: "0 0 auto" }} onClick={() => handleLeavePod(pod._id)} disabled={joiningPodId === pod._id}>
                              {joiningPodId === pod._id ? "Leaving..." : "Leave"}
                            </button>
                          </>
                        ) : (
                          <button className="primary-btn" style={{ fontSize: "0.8rem", padding: "0.4rem 1rem", flex: 1 }} onClick={() => handleJoinPod(pod._id)} disabled={joiningPodId === pod._id}>
                            {joiningPodId === pod._id ? "Joining..." : "Join Pod"}
                          </button>
                        )
                      )}

                      {user.role === "CONTRIBUTOR" && (
                        isAdmin || isJoinedAsContributor ? (
                           <>
                             <button className="primary-btn" style={{ fontSize: "0.8rem", padding: "0.4rem 1rem", flex: 1 }} onClick={() => navigate(`/pod/${pod._id}/workspace`)}>
                               Workspace
                             </button>
                             {isAdmin && (
                               <button className="danger-btn" style={{ fontSize: "0.8rem", padding: "0.4rem 1rem", flex: "0 0 auto" }} onClick={() => handleDeletePod(pod._id)}>
                                 Delete
                               </button>
                             )}
                           </>
                        ) : isMemberInList(pod.pendingContributorRequests || [], user.id) ? (
                           <button 
                             className="secondary-btn" 
                             style={{ fontSize: "0.8rem", padding: "0.4rem 1rem", flex: 1 }} 
                             onClick={() => handleWithdrawRequest(pod._id)}
                             disabled={requestingContributorPodId === pod._id}
                           >
                             {requestingContributorPodId === pod._id ? "Withdrawing..." : "Withdraw Request"}
                           </button>
                        ) : (
                           <button className="secondary-btn" style={{ fontSize: "0.8rem", padding: "0.4rem 1rem", flex: 1 }} onClick={() => handleRequestContributorAccess(pod._id)} disabled={requestingContributorPodId === pod._id}>
                             {requestingContributorPodId === pod._id ? "Requesting..." : "Request Access"}
                           </button>
                        )
                      )}
                    </div>
                  </div>
                );
              })}
            {pods.filter((pod) =>
              searchDomain.trim().length === 0 ||
              pod.skillDomain.toLowerCase().includes(searchDomain.trim().toLowerCase()) ||
              pod.name.toLowerCase().includes(searchDomain.trim().toLowerCase())
            ).length === 0 && <p className="muted" style={{ gridColumn: "1 / -1", textAlign: "center", padding: "2rem 0" }}>No SkillPods match your search.</p>}
          </div>

        </>
      ) : (
        <p className="muted">Loading profile...</p>
      )}
    </div>
  );
}
