// Optional tutor log: the static app POSTs events here; the tutor reads them with
// `wrangler d1 execute satori-logs --remote --command "select ..."`. No read endpoint (student privacy).
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === "/api/log" && req.method === "POST") {
      try {
        const body = await req.json();
        const evs = (Array.isArray(body) ? body : [body]).slice(0, 50);
        const stmt = env.DB.prepare("INSERT INTO events (ts, student_id, student, kind, session, data) VALUES (?,?,?,?,?,?)");
        await env.DB.batch(evs.map((e) => stmt.bind(Date.now(), String(e.sid || "").slice(0, 40), String(e.name || "").slice(0, 60),
          String(e.kind || "?").slice(0, 30), String(e.session || "").slice(0, 60), JSON.stringify(e.data ?? null).slice(0, 20000))));
        return new Response("ok");
      } catch (err) { return new Response("bad", { status: 400 }); }
    }
    return env.ASSETS.fetch(req);
  },
};
