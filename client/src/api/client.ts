const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:4000/api";

export interface ApiError {
  error: { code: string; message: string; details?: unknown };
}

function getAuthHeader() {
  const token = localStorage.getItem("sparkbridge_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeader()
    }
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as ApiError;
    throw new Error(body.error?.message || "Request failed");
  }
  return (await res.json()) as T;
}

export async function apiPost<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeader()
    },
    body: body ? JSON.stringify(body) : undefined
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as ApiError;
    throw new Error(data.error?.message || "Request failed");
  }
  return (await res.json()) as T;
}

export async function apiPut<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeader()
    },
    body: body ? JSON.stringify(body) : undefined
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as ApiError;
    throw new Error(data.error?.message || "Request failed");
  }
  return (await res.json()) as T;
}

export async function apiDelete<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeader()
    }
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as ApiError;
    throw new Error(data.error?.message || "Request failed");
  }
  return (await res.json()) as T;
}

export async function joinSkillPodAPI(podId: string): Promise<void> {
  await apiPost<void>(`/skillpods/${podId}/join`);
}

export async function leaveSkillPodAPI(podId: string): Promise<void> {
  await apiPost<void>(`/skillpods/${podId}/leave`);
}

export async function removePodMember(podId: string, memberId: string): Promise<void> {
  await apiDelete<void>(`/skillpods/${podId}/members/${memberId}`);
}

export interface ChatMessage {
  _id: string;
  pod: string;
  user: string;
  userName: string;
  role: "CONTRIBUTOR" | "SEEKER";
  type: "text" | "image" | "file" | "audio";
  content: string;
  fileName?: string;
  createdAt: string;
}

export async function getChatMessages(podId: string): Promise<ChatMessage[]> {
  return apiGet<ChatMessage[]>(`/skillpods/${podId}/chat/messages`);
}

export async function sendChatMessage(podId: string, body: { type: "text" | "image" | "file" | "audio"; content: string; fileName?: string; }): Promise<ChatMessage> {
  return apiPost<ChatMessage>(`/skillpods/${podId}/chat/messages`, body);
}

export async function createSession(podId: string, data: { title: string; description?: string; scheduledAt: string; durationMinutes: number; meetingLink: string }) {
  return apiPost<any>(`/skillpods/${podId}/sessions`, data);
}

export async function getPodSessions(podId: string) {
  return apiGet<any[]>(`/skillpods/${podId}/sessions`);
}

export async function completeSession(sessionId: string) {
  return apiPost<any>(`/sessions/${sessionId}/complete`);
}

export async function joinSession(sessionId: string) {
  return apiPost<any>(`/sessions/${sessionId}/join`);
}


