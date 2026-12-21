const API_BASE = (import.meta.env.VITE_API_URL || "https://api.khushiseo.in").replace(/\/$/, "");

async function request(path, { token, ...options } = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || `Request failed (${response.status})`);
  return payload;
}

export const api = {
  login: (credentials) => request("/api/auth/login", { method:"POST", body:JSON.stringify(credentials) }),
  me: (token) => request("/api/auth/me", { token }),
  list: (resource, token) => request(`/api/${resource}`, { token }),
  create: (resource, data, token) => request(`/api/${resource}`, { method:"POST", token, body:JSON.stringify(data) }),
  update: (resource, id, data, token) => request(`/api/${resource}/${id}`, { method:"PATCH", token, body:JSON.stringify(data) })
};
