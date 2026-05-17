import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { apiGet, createSession, getPodSessions } from "../api/client";

interface UserMe {
  id: string;
  role: "CONTRIBUTOR" | "SEEKER";
}

interface SessionData {
  _id: string;
  title: string;
  description?: string;
  scheduledAt: string;
  durationMinutes: number;
  meetingLink: string;
  status: "SCHEDULED" | "COMPLETED" | "CANCELLED";
  host: string;
}

export function PodSessionsPage() {
  const { podId } = useParams<{ podId: string }>();
  const navigate = useNavigate();
  const [user, setUser] = useState<UserMe | null>(null);
  const [sessions, setSessions] = useState<SessionData[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [newTitle, setNewTitle] = useState("");
  const [newDuration, setNewDuration] = useState("30");
  const [newScheduledAt, setNewScheduledAt] = useState("");
  const [newDescription, setNewDescription] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const me = await apiGet<UserMe>("/users/me");
        setUser(me);
        if (podId) {
          const sessionsData = await getPodSessions(podId);
          setSessions(sessionsData);
        }
      } catch (err) {
        setError((err as Error).message);
      }
    }
    load();
  }, [podId]);

  async function handleScheduleSession() {
    if (!podId || !user || user.role !== "CONTRIBUTOR") return;
    if (!newTitle.trim() || !newScheduledAt || !newDuration) {
      setError("Please fill out all required fields.");
      return;
    }

    setLoading(true);
    try {
      const meetingLink = `SB-${podId.substring(podId.length - 8)}-${Date.now()}`;
      const newSession = await createSession(podId, {
        title: newTitle.trim(),
        description: newDescription.trim(),
        scheduledAt: new Date(newScheduledAt).toISOString(),
        durationMinutes: parseInt(newDuration, 10),
        meetingLink
      });
      setSessions((prev) => [newSession, ...prev]);
      setNewTitle("");
      setNewDescription("");
      setNewScheduledAt("");
      setNewDuration("30");
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  function handleJoinMeeting(sessionId: string) {
    navigate(`/pod/${podId}/live/${sessionId}`);
  }

  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
        <h2>Live Sessions</h2>
        <button className="secondary-btn" onClick={() => navigate("/dashboard")}>Back</button>
      </div>
      
      {error && <div className="error-banner" style={{ marginBottom: "1rem" }}>{error}</div>}

      {user?.role === "CONTRIBUTOR" && (
        <div style={{ background: "rgba(15,23,42,0.5)", padding: "1rem", borderRadius: "8px", marginBottom: "2rem", border: "1px solid #334155" }}>
          <h4>Schedule a Session</h4>
          <div style={{ display: "grid", gap: "0.5rem", marginTop: "1rem" }}>
            <input type="text" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Session Title" style={{ width: "100%", padding: "0.4rem", borderRadius: "5px", border: "1px solid #ccc" }} />
            <input type="text" value={newDescription} onChange={(e) => setNewDescription(e.target.value)} placeholder="Description (optional)" style={{ width: "100%", padding: "0.4rem", borderRadius: "5px", border: "1px solid #ccc" }} />
            <input type="datetime-local" value={newScheduledAt} onChange={(e) => setNewScheduledAt(e.target.value)} style={{ width: "100%", padding: "0.4rem", borderRadius: "5px", border: "1px solid #ccc" }} />
            <input type="number" min="1" value={newDuration} onChange={(e) => setNewDuration(e.target.value)} placeholder="Duration (minutes)" style={{ width: "100%", padding: "0.4rem", borderRadius: "5px", border: "1px solid #ccc" }} />
            <button className="primary-btn" onClick={handleScheduleSession} disabled={loading}>{loading ? "Scheduling..." : "Schedule"}</button>
          </div>
        </div>
      )}

      <h3>Upcoming & Past Sessions</h3>
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem", marginTop: "1rem" }}>
        {sessions.length === 0 ? (
          <p className="muted">No sessions found for this pod.</p>
        ) : (
          sessions.map((session) => {
            const isCompleted = session.status === "COMPLETED";
            return (
              <div key={session._id} style={{ border: "1px solid #334155", borderRadius: "8px", padding: "1rem", background: "rgba(30,41,59,0.5)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <h4 style={{ margin: "0 0 0.5rem 0" }}>{session.title}</h4>
                    {session.description && <p className="muted" style={{ margin: "0 0 0.5rem 0", fontSize: "0.9rem" }}>{session.description}</p>}
                    <p className="muted" style={{ margin: "0 0 0.25rem 0", fontSize: "0.85rem" }}>
                      ⏰ {new Date(session.scheduledAt).toLocaleString()} ({session.durationMinutes} mins)
                    </p>
                    <p className="muted" style={{ margin: 0, fontSize: "0.85rem" }}>
                      Status: <strong>{session.status}</strong>
                    </p>
                  </div>
                  {!isCompleted && session.status !== "CANCELLED" && (
                    <button className="primary-btn" onClick={() => handleJoinMeeting(session._id)}>
                      {user?.id === session.host ? "Start Meeting" : "Join Meeting"}
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
