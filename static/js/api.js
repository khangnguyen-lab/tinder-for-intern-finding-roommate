/* InternRoomie — REST client + WebSocket manager. No dependencies. */
"use strict";

const api = {
  async request(method, path, body, isForm = false) {
    const opts = { method, headers: {}, credentials: "same-origin" };
    if (body && !isForm) {
      opts.headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(body);
    } else if (body) {
      opts.body = body; // FormData — browser sets the boundary header
    }
    const res = await fetch(path, opts);
    if (res.status === 204) return null;
    let data = null;
    try { data = await res.json(); } catch { /* non-JSON response */ }
    if (!res.ok) {
      const detail = data && data.detail;
      const msg = Array.isArray(detail)
        ? detail.map((d) => `${(d.loc || []).slice(1).join(".")}: ${d.msg}`.replace(/^: /, "")).join(" · ")
        : detail || `Request failed (${res.status})`;
      const err = new Error(msg);
      err.status = res.status;
      throw err;
    }
    return data;
  },

  get: (path) => api.request("GET", path),
  post: (path, body) => api.request("POST", path, body),
  patch: (path, body) => api.request("PATCH", path, body),
  del: (path) => api.request("DELETE", path),
  upload: (path, file) => {
    const form = new FormData();
    form.append("file", file);
    return api.request("POST", path, form, true);
  },

  // ── Auth ──
  register: (email, password) => api.post("/api/auth/register", { email, password }),
  login: (email, password) => api.post("/api/auth/login", { email, password }),
  logout: () => api.post("/api/auth/logout"),
  me: () => api.get("/api/auth/me"),

  // ── Profile ──
  getProfile: () => api.get("/api/profile"),
  createProfile: (data) => api.post("/api/profile", data),
  updateProfile: (data) => api.patch("/api/profile", data),
  addPhoto: (file) => api.upload("/api/profile/photo", file),
  removePhoto: (url) => api.del(`/api/profile/photo?url=${encodeURIComponent(url)}`),
  uploadDocument: (file) => api.upload("/api/profile/document", file),

  // ── Swipe / matches / messages ──
  candidates: () => api.get("/api/swipe/candidates"),
  swipe: (toUserId, liked) => api.post("/api/swipe", { to_user_id: toUserId, liked }),
  matches: () => api.get("/api/matches"),
  unmatch: (matchId) => api.del(`/api/matches/${matchId}`),
  messages: (matchId) => api.get(`/api/messages/${matchId}`),
  sendMessage: (matchId, content) => api.post(`/api/messages/${matchId}`, { content }),

  // ── Admin ──
  adminStats: () => api.get("/api/admin/stats"),
  adminDocuments: (status) =>
    api.get(`/api/admin/documents${status ? `?status=${status}` : ""}`),
  adminVerify: (documentId, approve, note) =>
    api.post("/api/admin/verify", { document_id: documentId, approve, note }),

  // ── Safety ──
  blockUser: (userId) => api.post(`/api/users/${userId}/block`),
  reportUser: (userId, reason, description) =>
    api.post(`/api/users/${userId}/report`, { reason, description }),
};

/* ── WebSocket with auto-reconnect ─────────────────────────────────────────── */

const Socket = {
  ws: null,
  handlers: {},
  retry: 0,
  alive: false,

  on(type, fn) {
    (this.handlers[type] = this.handlers[type] || []).push(fn);
  },

  off(type, fn) {
    this.handlers[type] = (this.handlers[type] || []).filter((f) => f !== fn);
  },

  emitLocal(type, payload) {
    (this.handlers[type] || []).forEach((fn) => { try { fn(payload); } catch (e) { console.error(e); } });
  },

  send(obj) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(obj));
    }
  },

  connect() {
    if (this.ws) return;
    this.alive = true;
    const proto = location.protocol === "https:" ? "wss" : "ws";
    const ws = new WebSocket(`${proto}://${location.host}/ws`);
    this.ws = ws;
    ws.onopen = () => { this.retry = 0; };
    ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        if (msg && msg.type) this.emitLocal(msg.type, msg);
      } catch { /* ignore malformed frames */ }
    };
    ws.onclose = () => {
      this.ws = null;
      if (!this.alive) return;
      const delay = Math.min(1000 * 2 ** this.retry++, 15000);
      setTimeout(() => { if (this.alive && !this.ws) this.connect(); }, delay);
    };
  },

  disconnect() {
    this.alive = false;
    if (this.ws) { const w = this.ws; this.ws = null; w.close(); }
  },
};
