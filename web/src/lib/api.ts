import type { AdminDoc, AdminStats, Candidate, Match, Message, Profile, User } from "./types";

async function request<T>(method: string, path: string, body?: unknown, isForm = false): Promise<T> {
  const opts: RequestInit = { method, headers: {}, credentials: "same-origin" };
  if (body && !isForm) {
    (opts.headers as Record<string, string>)["Content-Type"] = "application/json";
    opts.body = JSON.stringify(body);
  } else if (body) {
    opts.body = body as FormData;
  }
  const res = await fetch(path, opts);
  if (res.status === 204) return null as T;
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    /* non-JSON */
  }
  if (!res.ok) {
    const detail = (data as { detail?: unknown } | null)?.detail;
    const msg = Array.isArray(detail)
      ? detail
          .map((d: { loc?: string[]; msg: string }) => `${(d.loc || []).slice(1).join(".")}: ${d.msg}`.replace(/^: /, ""))
          .join(" · ")
      : (detail as string) || `Request failed (${res.status})`;
    const err = new Error(msg) as Error & { status: number };
    err.status = res.status;
    throw err;
  }
  return data as T;
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body),
  patch: <T>(path: string, body?: unknown) => request<T>("PATCH", path, body),
  del: <T>(path: string) => request<T>("DELETE", path),
  upload: <T>(path: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<T>("POST", path, form, true);
  },

  register: (email: string, password: string) => api.post<User>("/api/auth/register", { email, password }),
  login: (email: string, password: string) => api.post<User>("/api/auth/login", { email, password }),
  logout: () => api.post<null>("/api/auth/logout"),
  me: () => api.get<User>("/api/auth/me"),

  getProfile: () => api.get<Profile>("/api/profile"),
  createProfile: (data: Partial<Profile>) => api.post<Profile>("/api/profile", data),
  updateProfile: (data: Partial<Profile>) => api.patch<Profile>("/api/profile", data),
  addPhoto: (file: File) => api.upload<{ photo_urls: string[] }>("/api/profile/photo", file),
  removePhoto: (url: string) => api.del(`/api/profile/photo?url=${encodeURIComponent(url)}`),
  uploadDocument: (file: File) => api.upload("/api/profile/document", file),

  candidates: () => api.get<Candidate[]>("/api/swipe/candidates"),
  swipe: (toUserId: string, liked: boolean) =>
    api.post<{ matched: boolean; match_id?: string; matched_profile?: Profile }>("/api/swipe", {
      to_user_id: toUserId,
      liked,
    }),
  matches: () => api.get<Match[]>("/api/matches"),
  unmatch: (matchId: string) => api.del(`/api/matches/${matchId}`),
  messages: (matchId: string) => api.get<Message[]>(`/api/messages/${matchId}`),
  sendMessage: (matchId: string, content: string) =>
    api.post<Message>(`/api/messages/${matchId}`, { content }),

  adminStats: () => api.get<AdminStats>("/api/admin/stats"),
  adminDocuments: (status?: string) =>
    api.get<AdminDoc[]>(`/api/admin/documents${status ? `?status=${status}` : ""}`),
  adminVerify: (documentId: string, approve: boolean, note?: string | null) =>
    api.post("/api/admin/verify", { document_id: documentId, approve, note }),

  blockUser: (userId: string) => api.post(`/api/users/${userId}/block`),
  reportUser: (userId: string, reason: string, description?: string) =>
    api.post(`/api/users/${userId}/report`, { reason, description }),
};

type Handler = (payload: unknown) => void;

class SocketManager {
  ws: WebSocket | null = null;
  handlers: Record<string, Handler[]> = {};
  retry = 0;
  alive = false;

  on(type: string, fn: Handler) {
    (this.handlers[type] = this.handlers[type] || []).push(fn);
  }

  off(type: string, fn: Handler) {
    this.handlers[type] = (this.handlers[type] || []).filter((h) => h !== fn);
  }

  emitLocal(type: string, payload: unknown) {
    (this.handlers[type] || []).forEach((fn) => {
      try {
        fn(payload);
      } catch (e) {
        console.error(e);
      }
    });
  }

  send(obj: unknown) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(obj));
    }
  }

  connect() {
    if (this.ws) return;
    this.alive = true;
    const proto = location.protocol === "https:" ? "wss" : "ws";
    const ws = new WebSocket(`${proto}://${location.host}/ws`);
    this.ws = ws;
    ws.onopen = () => {
      this.retry = 0;
    };
    ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        if (msg?.type) this.emitLocal(msg.type, msg);
      } catch {
        /* ignore */
      }
    };
    ws.onclose = () => {
      this.ws = null;
      if (!this.alive) return;
      const delay = Math.min(1000 * 2 ** this.retry++, 15000);
      setTimeout(() => {
        if (this.alive && !this.ws) this.connect();
      }, delay);
    };
  }

  disconnect() {
    this.alive = false;
    if (this.ws) {
      const w = this.ws;
      this.ws = null;
      w.close();
    }
  }
}

export const Socket = new SocketManager();
