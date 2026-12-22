// Demo workspace history in D1. Every save adds a new revision; nothing is overwritten.
// Demo only: there is no login on these endpoints.
const MAX_BYTES = 2 * 1024 * 1024;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, "0")).join("");
}

async function latestRev(env) {
  return env.DB.prepare("SELECT rev, sha256, saved_at FROM demo_state_revisions ORDER BY rev DESC LIMIT 1").first();
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/$/, "");
    const method = request.method;

    // Latest state
    if (path === "/api/state" && method === "GET") {
      const row = await env.DB.prepare("SELECT rev, data, saved_at FROM demo_state_revisions ORDER BY rev DESC LIMIT 1").first();
      if (!row) return json({ error: "No saved state" }, 404);
      return json({ rev: row.rev, savedAt: row.saved_at, state: JSON.parse(row.data) });
    }

    // Save a new revision. "base" is the revision the editor started from; if someone saved since, refuse.
    if (path === "/api/state" && method === "PUT") {
      const text = await request.text();
      if (text.length > MAX_BYTES) return json({ error: "State too large" }, 413);
      let body;
      try { body = JSON.parse(text); } catch { return json({ error: "Invalid JSON" }, 400); }
      const state = body && body.state;
      if (!state || typeof state !== "object" || !Array.isArray(state.reservations)) {
        return json({ error: "Not a demo workspace" }, 400);
      }
      const data = JSON.stringify(state);
      const hash = await sha256Hex(data);
      const latest = await latestRev(env);
      if (latest && body.base !== latest.rev) {
        return json({ error: "Newer revision exists", latestRev: latest.rev }, 409);
      }
      if (latest && latest.sha256 === hash) {
        return json({ rev: latest.rev, savedAt: latest.saved_at, unchanged: true });
      }
      const res = await env.DB.prepare(
        "INSERT INTO demo_state_revisions (data, sha256, bytes) VALUES (?, ?, ?)"
      ).bind(data, hash, data.length).run();
      const rev = res.meta.last_row_id;
      const row = await env.DB.prepare("SELECT saved_at FROM demo_state_revisions WHERE rev = ?").bind(rev).first();
      return json({ rev, savedAt: row.saved_at, unchanged: false });
    }

    // History list (newest first, no data)
    if (path === "/api/state/revisions" && method === "GET") {
      const rows = await env.DB.prepare(
        "SELECT rev, saved_at, bytes FROM demo_state_revisions ORDER BY rev DESC LIMIT 100"
      ).all();
      return json({ revisions: rows.results });
    }

    // One revision's full state
    const m = path.match(/^\/api\/state\/revisions\/(\d+)$/);
    if (m && method === "GET") {
      const row = await env.DB.prepare("SELECT rev, data, saved_at FROM demo_state_revisions WHERE rev = ?").bind(Number(m[1])).first();
      if (!row) return json({ error: "Not found" }, 404);
      return json({ rev: row.rev, savedAt: row.saved_at, state: JSON.parse(row.data) });
    }

    return json({ error: "Not found" }, 404);
  },
};
