import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { apiGet, completeSession, getPodSessions, joinSession } from "../api/client";
import { JitsiMeeting } from "@jitsi/react-sdk";

export function LiveSessionPage() {
  const { podId, sessionId } = useParams<{ podId: string; sessionId: string }>();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [meetingUrl, setMeetingUrl] = useState<string | null>(null);
  const [isHost, setIsHost] = useState(false);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<{ id: string; name: string } | null>(null);

  useEffect(() => {
    async function init() {
      try {
        const me = await apiGet<{ id: string; name: string }>("/users/me");
        setUser(me);
        if (podId && sessionId) {
          const sessions = await getPodSessions(podId);
          const session = sessions.find((s) => s._id === sessionId);
          if (!session) {
            setError("Session not found");
          } else {
            console.log("Loading session:", session.title, "Room:", session.meetingLink);
            setMeetingUrl(session.meetingLink);
            
            const hostStatus = session.host === me.id;
            setIsHost(hostStatus);

            // If participant (not host), record attendance
            if (!hostStatus) {
              try {
                await joinSession(sessionId);
              } catch (e) {
                console.error("Failed to join session as attendee", e);
              }
            }
          }
        }
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [podId, sessionId]);

  async function handleEndSession() {
    if (!sessionId) return;
    try {
      await completeSession(sessionId);
      navigate(`/pod/${podId}/sessions`, { state: { successMessage: "Session completed successfully." } });
    } catch (err) {
      setError((err as Error).message);
    }
  }

  function handleLeaverSession() {
    navigate(`/pod/${podId}/sessions`);
  }

  if (loading) return <div className="card">Loading session...</div>;

  return (
    <div style={{ width: "100%", height: "85vh", display: "flex", flexDirection: "column" }}>
      {error && <div className="error-banner" style={{ margin: "1rem" }}>{error}</div>}
      
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "1rem", background: "rgba(15, 23, 42, 0.9)", borderBottom: "1px solid var(--glass-border)" }}>
        <h3 style={{ margin: 0 }}>Live Session: {meetingUrl || "Connecting..."}</h3>
        <div style={{ display: "flex", gap: "1rem" }}>
          {isHost ? (
             <button className="danger-btn" onClick={handleEndSession}>End & Complete Session</button>
          ) : (
             <button className="secondary-btn" onClick={handleLeaverSession}>Leave Meeting</button>
          )}
        </div>
      </div>
      
      {meetingUrl && user && (
        <div style={{ flex: 1, position: "relative", minHeight: "500px" }}>
          <JitsiMeeting
             domain="meet.jit.si"
             roomName={meetingUrl}
             configOverwrite={{
               startWithAudioMuted: true,
               disableModeratorIndicator: true,
               startScreenSharing: true,
               enableEmailInStats: false,
               prejoinPageEnabled: false,
               prejoinConfig: { enabled: false }, // Additional parameter to skip prejoin
               disableDeepLinking: true,
               disableThirdPartyRequests: true,
               p2p: { enabled: false } // Force bridge connection for better reliability
             }}
             interfaceConfigOverwrite={{
               DISABLE_JOIN_LEAVE_NOTIFICATIONS: true,
               SHOW_JITSI_WATERMARK: false
             }}
             userInfo={{
               displayName: user.name,
               email: ""
             }}
             onApiReady={(externalApi) => {
               console.log("Jitsi External API ready");
               externalApi.addEventListener("videoConferenceJoined", () => {
                 console.log("Local user joined the conference");
               });
               // Using consistent addEventListener
               externalApi.addEventListener("videoConferenceFailed", () => {
                 console.error("Video conference failed");
                 setError("Failed to connect to the video conference. This might be due to network restrictions or firewall blocking Jitsi (UDP port 10000).");
               });
             }}
             getIFrameRef={(iframeRef) => {
               iframeRef.style.height = "100%";
               iframeRef.style.width = "100%";
               iframeRef.style.border = "none";
             }}
          />
        </div>
      )}
    </div>
  );
}
