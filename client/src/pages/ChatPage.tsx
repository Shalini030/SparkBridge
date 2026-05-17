import { ChangeEvent, useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { apiGet, getChatMessages, sendChatMessage, ChatMessage as ChatMessageType } from "../api/client";

interface PodInfo {
  _id: string;
  name: string;
  skillDomain: string;
  type: "BASIC" | "PRO";
}

export function ChatPage() {
  const { podId } = useParams<{ podId: string }>();
  const navigate = useNavigate();
  const [pod, setPod] = useState<PodInfo | null>(null);
  const [messages, setMessages] = useState<ChatMessageType[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const loadMessages = async () => {
    if (!podId) return;
    try {
      const data = await getChatMessages(podId);
      setMessages(data);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const loadPod = async () => {
    if (!podId) return;
    try {
      const data = await apiGet<PodInfo>(`/skillpods/${podId}`);
      setPod(data);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  useEffect(() => {
    loadPod();
    loadMessages();
    const id = setInterval(loadMessages, 2000);
    return () => clearInterval(id);
  }, [podId]);

  const sendTextMessage = async () => {
    if (!text.trim() || !podId) return;
    setSending(true);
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

  return (
    <div className="card" style={{ width: "100%", maxWidth: "920px" }}>
      <button className="link-btn" onClick={() => navigate("/dashboard")}>← Back to dashboard</button>
      <h3>{pod ? `${pod.name} chat` : "Loading chat..."}</h3>
      <p className="muted">Share text, images, files, and audio in this SkillPod chat.</p>
      {error && <div className="error-banner" style={{ marginBottom: "0.6rem" }}>{error}</div>}
      <div style={{ display: "flex", gap: "1rem", marginTop: "0.8rem", marginBottom: "0.8rem" }}>
        <input
          style={{ flex: 1, borderRadius: "0.5rem", border: "1px solid #ccc", padding: "0.5rem" }}
          type="text"
          value={text}
          placeholder="Type your message..."
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && sendTextMessage()}
        />
        <button className="primary-btn" style={{ padding: "0.35rem 1rem" }} onClick={sendTextMessage} disabled={sending || !text.trim()}>
          {sending ? "Sending..." : "Send"}
        </button>
      </div>
      <div style={{ marginBottom: "0.8rem" }}>
        <label className="secondary-btn" style={{ cursor: "pointer", padding: "0.35rem 0.8rem", display: "inline-block" }}>
          Upload image/file/audio
          <input type="file" onChange={handleFileChange} style={{ display: "none" }} />
        </label>
      </div>
      <div style={{ maxHeight: "58vh", overflowY: "auto", border: "1px solid rgba(148,163,184,0.35)", borderRadius: "0.7rem", padding: "0.6rem", background: "rgba(15,23,42,0.8)" }}>
        {messages.length === 0 && <p className="muted">No messages yet. Start the conversation.</p>}
        {messages.map((msg) => (
          <div key={msg._id} style={{ marginBottom: "0.65rem", borderBottom: "1px dashed rgba(148,163,184,0.4)", paddingBottom: "0.35rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", alignItems: "baseline" }}>
              <strong style={{ fontSize: "0.9rem" }}>{msg.userName}</strong>
              <span className="muted" style={{ fontSize: "0.75rem" }}>{new Date(msg.createdAt).toLocaleTimeString()}</span>
            </div>
            <div style={{ marginTop: "0.2rem", wordBreak: "break-word" }}>
              {msg.type === "text" && <p style={{ margin: 0 }}>{msg.content}</p>}
              {msg.type === "image" && (
                <div style={{ marginTop: "0.25rem" }}>
                  <img src={msg.content} alt={msg.fileName || "image"} style={{ maxWidth: "100%", borderRadius: "0.35rem" }} />
                </div>
              )}
              {msg.type === "audio" && (
                <div style={{ marginTop: "0.25rem" }}>
                  <audio controls src={msg.content} style={{ width: "100%" }} />
                </div>
              )}
              {msg.type === "file" && (
                <div style={{ marginTop: "0.25rem" }}>
                  <a href={msg.content} download={msg.fileName || "attachment"} style={{ color: "#38bdf8" }}>
                    Download {msg.fileName || "file"}
                  </a>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
