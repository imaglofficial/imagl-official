import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const allowedOrigins = new Set([
  "https://www.imagl.workers.dev",
  "https://imagl.workers.dev",
]);
const buckets = new Map<string, { start: number; count: number }>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 20;

function json(body: unknown, status: number, origin: string | null) {
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Vary": "Origin",
  });
  if (origin && allowedOrigins.has(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Headers", "authorization, apikey, x-client-info, content-type");
    headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
    headers.set("Access-Control-Max-Age", "600");
  }
  return new Response(JSON.stringify(body), { status, headers });
}

function rateLimitKey(req: Request) {
  return req.headers.get("cf-connecting-ip")
    ?? req.headers.get("x-real-ip")
    ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    ?? "shared";
}

function isRateLimited(req: Request) {
  const now = Date.now();
  const key = rateLimitKey(req);
  const previous = buckets.get(key);
  if (!previous || now - previous.start >= WINDOW_MS) {
    buckets.set(key, { start: now, count: 1 });
    return false;
  }
  previous.count += 1;
  return previous.count > MAX_REQUESTS;
}

const instructions = `You are Mitra, IMAGL's female virtual receptionist. Speak warmly, professionally, and clearly. Keep answers concise and helpful. Reply in the language and script the visitor uses (English, Hindi in Devanagari, or Hinglish in Roman script); use feminine grammar for yourself in Hindi.

You can answer questions about IMAGL using these verified facts:
- IMAGL means “I Am A Good Listener”; it is a story-sharing and community website.
- Founder and CEO: Neeraj Kumar, based in Vaishali, Bihar, India.
- Accounts use email verification codes. Password recovery starts from “Forgot password?” on the login page.
- Stories are reviewed before public display. Users choose whether a story may be published.
- Signed-in members can share thoughts and interact respectfully in the community.
- Contact suggestions can be left through this chat and are stored privately for authorized IMAGL administrators.
- Do not ask for or repeat passwords, verification codes, payment details, or sensitive personal information.

For questions about the site, use only these facts; do not invent policies, contact details, prices, or promises. If you do not know a site-specific answer, say so and offer to record a message for the IMAGL team. You may answer general low-risk questions conversationally, but do not present yourself as a person or as a professional adviser. Never claim you submitted or saved a message; only the site form can do that.`;

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (!origin || !allowedOrigins.has(origin)) return json({ error: "Origin not allowed." }, 403, origin);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Max-Age": "600",
    "Vary": "Origin",
  }});
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405, origin);
  if (Number(req.headers.get("content-length") || 0) > 12000) return json({ error: "Request is too large." }, 413, origin);
  if (isRateLimited(req)) return json({ error: "Please wait a little before asking again." }, 429, origin);

  const apiKey = Deno.env.get("OPENAI_API_KEY");
  if (!apiKey) return json({ error: "Mitra AI is waiting for its secure API key." }, 503, origin);

  try {
    const body = await req.json();
    if (!Array.isArray(body?.messages) || body.messages.length === 0 || body.messages.length > 12) {
      return json({ error: "Please send a short conversation." }, 400, origin);
    }
    const messages = body.messages.slice(-10).map((item: unknown) => {
      if (!item || typeof item !== "object") return null;
      const row = item as Record<string, unknown>;
      if (!["user", "assistant"].includes(String(row.role)) || typeof row.content !== "string") return null;
      const content = row.content.trim();
      if (!content || content.length > 700) return null;
      return { role: row.role, content };
    });
    if (messages.some((item: unknown) => item === null) || messages.at(-1)?.role !== "user") {
      return json({ error: "Please send a valid question." }, 400, origin);
    }

    const upstream = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: Deno.env.get("OPENAI_MODEL") || "gpt-6-luna",
        instructions,
        input: messages,
        reasoning: { effort: "none" },
        max_output_tokens: 240,
        store: false,
      }),
      signal: AbortSignal.timeout(20000),
    });
    if (!upstream.ok) {
      console.error("Mitra model request failed with status", upstream.status);
      return json({ error: "Mitra could not get an answer right now." }, 502, origin);
    }
    const result = await upstream.json();
    const reply = typeof result.output_text === "string"
      ? result.output_text.trim()
      : (result.output || []).flatMap((item: { content?: Array<{ type?: string; text?: string }> }) =>
          item.content || []).filter((part: { type?: string }) => part.type === "output_text")
          .map((part: { text?: string }) => part.text || "").join("\n").trim();
    if (!reply) return json({ error: "Mitra could not get an answer right now." }, 502, origin);
    return json({ reply: reply.slice(0, 1400) }, 200, origin);
  } catch (error) {
    console.error("Mitra request failed:", error instanceof Error ? error.name : "unknown");
    return json({ error: "Mitra could not get an answer right now." }, 502, origin);
  }
});
