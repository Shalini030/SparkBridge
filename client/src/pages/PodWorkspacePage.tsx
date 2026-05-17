import { ChangeEvent, useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { apiGet, apiPost, getChatMessages, sendChatMessage, ChatMessage as ChatMessageType } from "../api/client";
import { io, Socket } from "socket.io-client";
import EmojiPicker from "emoji-picker-react";

interface PodMember {
  _id: string;
  name: string;
  email: string;
}

interface UserMe {
  id: string;
  name: string;
  email: string;
}

interface PodInfo {
  _id: string;
  name: string;
  skillDomain: string;
  type: "BASIC" | "PRO";
  admin: PodMember;
  contributors: PodMember[];
  seekerMembers: PodMember[];
  pendingContributorRequests: PodMember[];
}

export function PodWorkspacePage() {
  const { podId } = useParams<{ podId: string }>();
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState<UserMe | null>(null);
  const [pod, setPod] = useState<PodInfo | null>(null);
  const [messages, setMessages] = useState<ChatMessageType[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<Socket | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadMessages = async () => {
    if (!podId) return;
    try {
      const data = await getChatMessages(podId);
      setMessages(data);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const loadPodAndUser = async () => {
    if (!podId) return;
    try {
      const [podData, me] = await Promise.all([
        apiGet<PodInfo>(`/skillpods/${podId}`),
        apiGet<UserMe>("/users/me")
      ]);
      setPod(podData);
      setCurrentUser(me);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  useEffect(() => {
    loadPodAndUser();
    loadMessages();

    // Setup Socket Connect
    const backendUrl = import.meta.env.VITE_API_BASE?.replace("/api", "") || "http://localhost:4000";
    socketRef.current = io(backendUrl);
    
    socketRef.current.on("connect", () => {
      socketRef.current?.emit("join_pod", podId);
    });

    socketRef.current.on("newMessage", (msg: ChatMessageType) => {
      setMessages((prev) => {
        if (prev.find((m) => m._id === msg._id)) return prev;
        return [...prev, msg];
      });
    });

    return () => {
      socketRef.current?.disconnect();
    };
  }, [podId]);

  const sendTextMessage = async () => {
    if (!text.trim() || !podId) return;
    setSending(true);
    setShowEmojiPicker(false);
    try {
      await sendChatMessage(podId, { type: "text", content: text.trim() });
      setText("");
      await loadMessages();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  };

  const sendFileMessage = async (file: File) => {
    if (!podId) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const content = reader.result as string;
      const type = file.type.startsWith("image/")
        ? "image"
        : file.type.startsWith("audio/")
        ? "audio"
        : "file";

      setSending(true);
      try {
        await sendChatMessage(podId, {
          type,
          content,
          fileName: file.name
        });
        await loadMessages();
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setSending(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    await sendFileMessage(file);
    event.target.value = "";
  };

  const handleApprove = async (userId: string) => {
    if (!podId) return;
    try {
      await apiPost(`/skillpods/${podId}/contributors/${userId}/approve`);
      await loadPodAndUser();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleDecline = async (userId: string) => {
    if (!podId) return;
    try {
      await apiPost(`/skillpods/${podId}/contributors/${userId}/decline`);
      await loadPodAndUser();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const onEmojiClick = (emojiData: { emoji: string }) => {
    setText((prev) => prev + emojiData.emoji);
  };

  if (!pod) {
    return <div className="card">Loading workspace...</div>;
  }

  return (
    <div className="card" style={{ maxWidth: "1200px", width: "100%", display: "flex", flexWrap: "wrap", gap: "2.5rem" }}>
      {error && (
        <div style={{ width: "100%" }} className="error-banner">
          {error}
          <button onClick={() => setError(null)} className="link-btn" style={{ float: "right", color: "white" }}>×</button>
        </div>
      )}

      {/* Left Column (Details) */}
      <div style={{ flex: "1 1 300px", borderRight: "1px solid rgba(255,255,255,0.1)", paddingRight: "1.5rem" }}>
         <button className="link-btn" onClick={() => navigate("/dashboard")} style={{ marginBottom: "1rem" }}>← Back to dashboard</button>
         
         <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
           <h3 style={{ margin: "0" }}>{pod.name}</h3>
           <span className="pill small active">{pod.type}</span>
         </div>
         <p className="muted" style={{ margin: "0.25rem 0 1.5rem" }}>{pod.skillDomain}</p>
         
         <div style={{ marginBottom: "1.5rem" }}>
            <h4 style={{ margin: "0 0 0.5rem 0", color: "#e2e8f0", fontSize: "0.95rem" }}>Pod Admin</h4>
            <div className="request-row" style={{ background: "rgba(99, 102, 241, 0.15)", border: "1px solid rgba(99, 102, 241, 0.3)" }}>
              <span style={{ fontWeight: 600 }}>{pod.admin?.name || "Unknown"}</span>
              <span className="muted" style={{ fontSize: "0.75rem", marginLeft: "auto" }}>Admin</span>
            </div>
         </div>

         <div style={{ marginBottom: "1.5rem" }}>
            <h4 style={{ margin: "0 0 0.5rem 0", color: "#e2e8f0", fontSize: "0.95rem" }}>Contributors ({pod.contributors.length})</h4>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
              {pod.contributors.length === 0 && <span className="muted">None currently</span>}
              {pod.contributors.map(c => (
                <div key={c._id} className="request-row">
                  <span>{c.name}</span>
                </div>
              ))}
            </div>
         </div>

         {currentUser?.id === pod.admin._id && pod.pendingContributorRequests && pod.pendingContributorRequests.length > 0 && (
           <div style={{ marginBottom: "1.5rem" }}>
              <h4 style={{ margin: "0 0 0.5rem 0", color: "#e2e8f0", fontSize: "0.95rem" }}>Join Requests ({pod.pendingContributorRequests.length})</h4>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
                {pod.pendingContributorRequests.map(r => (
                  <div key={r._id} className="request-row" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span>{r.name || "Unknown User"}</span>
                    <div style={{ display: "flex", gap: "0.25rem" }}>
                      <button className="primary-btn" style={{ padding: "0.2rem 0.6rem", fontSize: "0.7rem", margin: 0 }} onClick={() => handleApprove(r._id)}>Accept</button>
                      <button className="secondary-btn" style={{ padding: "0.2rem 0.6rem", fontSize: "0.7rem", margin: 0 }} onClick={() => handleDecline(r._id)}>Deny</button>
                    </div>
                  </div>
                ))}
              </div>
           </div>
         )}

         <div>
            <h4 style={{ margin: "0 0 0.5rem 0", color: "#e2e8f0", fontSize: "0.95rem" }}>Seeker Members ({pod.seekerMembers.length})</h4>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
              {pod.seekerMembers.length === 0 && <span className="muted">None currently</span>}
              {pod.seekerMembers.map(s => (
                <div key={s._id} className="request-row">
                  <span>{s.name}</span>
                </div>
              ))}
            </div>
         </div>
      </div>
      
      {/* Right Column (Chat) */}
      <div style={{ flex: "2 1 500px", display: "flex", flexDirection: "column", height: "100%" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
          <h3 style={{ margin: 0 }}>Real-time Chat</h3>
          {pod.type === "PRO" && (
            <button className="primary-btn" style={{ padding: "0.45rem 1rem", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "0.5rem" }} onClick={() => navigate(`/pod/${pod._id}/sessions`)}>
              <span style={{ fontSize: "1.1rem" }}>▶</span> Live Sessions
            </button>
          )}
        </div>

        <div style={{ flex: 1, minHeight: "450px", maxHeight: "60vh", overflowY: "auto", border: "1px solid var(--glass-border)", borderRadius: "1rem", padding: "1rem", background: "rgba(15,23,42,0.6)", display: "flex", flexDirection: "column", marginBottom: "1rem" }}>
          {messages.length === 0 && <div className="muted" style={{ margin: "auto" }}>No messages yet. Start the conversation!</div>}
          {messages.map((msg) => {
            const isMe = currentUser?.id === msg.user;
            return (
              <div key={msg._id} style={{ 
                marginBottom: "0.85rem", 
                padding: "0.5rem 0.8rem", 
                borderRadius: "0.75rem", 
                background: isMe ? "rgba(99, 102, 241, 0.25)" : "rgba(255,255,255,0.04)",
                alignSelf: isMe ? "flex-end" : "flex-start",
                maxWidth: "75%",
                borderBottomRightRadius: isMe ? "0" : "0.75rem",
                borderBottomLeftRadius: isMe ? "0.75rem" : "0"
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", alignItems: "baseline", flexFlow: isMe ? "row-reverse" : "row" }}>
                  <strong style={{ fontSize: "0.85rem", color: msg.role === "CONTRIBUTOR" ? "#22d3ee" : "#e5e7eb" }}>
                    {isMe ? "You" : msg.userName} {msg.role === "CONTRIBUTOR" && !isMe && <span style={{fontSize:"0.7rem", opacity:0.6}}>[Pro]</span>}
                  </strong>
                  <span className="muted" style={{ fontSize: "0.7rem" }}>{new Date(msg.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                </div>
                <div style={{ marginTop: "0.35rem", wordBreak: "break-word", lineHeight: 1.4, textAlign: isMe ? "right" : "left" }}>
                  {msg.type === "text" && <span>{msg.content}</span>}
                  {msg.type === "image" && <img src={msg.content} alt={msg.fileName || "image"} style={{ maxWidth: "100%", maxHeight: "200px", borderRadius: "0.5rem", marginTop: "0.3rem" }} />}
                  {msg.type === "audio" && <audio controls src={msg.content} style={{ width: "100%", marginTop: "0.3rem" }} />}
                  {msg.type === "file" && (
                    <a href={msg.content} download={msg.fileName || "attachment"} style={{ color: "#38bdf8", textDecoration: "none", marginTop: "0.3rem", display: "inline-block" }}>
                      📎 Download {msg.fileName || "file"}
                    </a>
                  )}
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        <div style={{ position: "relative" }}>
          {showEmojiPicker && (
            <div style={{ position: "absolute", bottom: "115%", left: "0", zIndex: 50 }}>
              <EmojiPicker onEmojiClick={onEmojiClick} theme={"dark" as any} />
            </div>
          )}
          <div style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}>
            <button className="secondary-btn" style={{ padding: "0.6rem 0.8rem" }} onClick={() => setShowEmojiPicker(!showEmojiPicker)}>
              😀
            </button>
            <label className="secondary-btn" style={{ cursor: "pointer", padding: "0.6rem 0.8rem", margin: 0 }}>
              📎
              <input type="file" onChange={handleFileChange} style={{ display: "none" }} />
            </label>
            <input
              style={{ flex: 1 }}
              type="text"
              value={text}
              placeholder="Type your message..."
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendTextMessage()}
            />
            <button className="primary-btn" style={{ margin: 0 }} onClick={sendTextMessage} disabled={sending || !text.trim()}>
              Send
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
