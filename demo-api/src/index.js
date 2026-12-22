// Stores the whole demo workspace as one JSON document in D1.
// Demo only: there is no login on these endpoints.
const MAX_BYTES = 2 * 1024 * 1024;
const ID = /^[a-z0-9-]{1,40}$/;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/api/state") return json({ error: "Not found" }, 404);
    const id = url.searchParams.get("id") || "default";
    if (!ID.test(id)) return json({ error: "Invalid id" }, 400);

    if (request.method === "GET") {
      const row = await env.DB.prepare("SELECT data, updated_at FROM demo_state WHERE id = ?").bind(id).first();
      if (!row) return json({ error: "No saved state" }, 404);
      return json({ state: JSON.parse(row.data), updatedAt: row.updated_at });
    }

    if (request.method === "PUT") {
      const text = await request.text();
      if (text.length > MAX_BYTES) return json({ error: "State too large" }, 413);
      let state;
      try { state = JSON.parse(text); } catch { return json({ error: "Invalid JSON" }, 400); }
      if (!state || typeof state !== "object" || !Array.isArray(state.reservations)) {
        return json({ error: "Not a demo workspace" }, 400);
      }
      await env.DB.prepare(
        "INSERT INTO demo_state (id, data, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP) " +
        "ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = CURRENT_TIMESTAMP"
      ).bind(id, text).run();
      return json({ ok: true });
    }

    return json({ error: "Method not allowed" }, 405);
  },
};
