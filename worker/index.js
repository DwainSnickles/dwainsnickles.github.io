/* MaxBox rep comments.
 *
 * A small Cloudflare Worker that stores comments in a key-value store (KV).
 * The site is static, so this worker is the only server part.
 *
 *   GET  /comments  ->  { comments: [ { name, store, message, when }, ... ] }  newest first
 *   POST /comments  ->  { ok: true, comment: { ... } }
 *
 * Nothing personal is stored: no IP address, no cookie, no email.
 */

const MAX_NAME = 60;
const MAX_STORE = 60;
const MAX_MESSAGE = 1200;
const MIN_MESSAGE = 10;
const LIST_LIMIT = 200;   // keys to read from KV
const KEEP = 60;          // comments to send back

const ALLOWED_ORIGINS = [
  /^https:\/\/dwainsnickles\.github\.io$/,
  /^http:\/\/(localhost|127\.0\.0\.1|127\.0\.0\.1\.nip\.io)(:\d+)?$/
];

function corsHeaders(origin) {
  const headers = {
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
  if (origin && ALLOWED_ORIGINS.some((re) => re.test(origin))) {
    headers["Access-Control-Allow-Origin"] = origin;
  }
  return headers;
}

function json(body, status, origin) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: Object.assign(
      { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
      corsHeaders(origin)
    )
  });
}

function clean(value, max) {
  return String(value == null ? "" : value).replace(/\s+/g, " ").trim().slice(0, max);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (url.pathname !== "/comments") return json({ error: "not found" }, 404, origin);
    if (!env.REP_COMMENTS) return json({ error: "no store bound" }, 500, origin);

    if (request.method === "GET") {
      const list = await env.REP_COMMENTS.list({ prefix: "c:", limit: LIST_LIMIT });
      const keys = list.keys.map((k) => k.name).sort().slice(-KEEP);
      const values = await Promise.all(keys.map((k) => env.REP_COMMENTS.get(k, "json")));
      const comments = values
        .filter(Boolean)
        .sort((a, b) => String(b.when).localeCompare(String(a.when)))
        .map((c) => ({ name: c.name, store: c.store, message: c.message, when: c.when }));
      return json({ comments }, 200, origin);
    }

    if (request.method !== "POST") return json({ error: "method not allowed" }, 405, origin);

    let body;
    try {
      const text = await request.text();
      if (text.length > 8000) return json({ error: "too long" }, 413, origin);
      body = JSON.parse(text);
    } catch (e) {
      return json({ error: "bad json" }, 400, origin);
    }

    // A person never fills the hidden field.
    if (body && typeof body._honey === "string" && body._honey.trim()) {
      return json({ ok: true, comment: null }, 200, origin);
    }

    const name = clean(body.name, MAX_NAME);
    const store = clean(body.store, MAX_STORE);
    const message = clean(body.message, MAX_MESSAGE);

    if (!name) return json({ error: "name required" }, 400, origin);
    if (message.length < MIN_MESSAGE) return json({ error: "message too short" }, 400, origin);

    const when = new Date().toISOString();
    const id = "c:" + when + ":" + Math.random().toString(36).slice(2, 8);
    const comment = { name, store, message, when };

    await env.REP_COMMENTS.put(id, JSON.stringify(comment));

    return json({ ok: true, comment }, 200, origin);
  }
};
