interface Env {
  ASSETS: Fetcher;
  EMAIL: SendEmail;
  CONTACT_LIMITER: RateLimit;
  CONTACT_TO: string;
  CONTACT_FROM: string;
}

const MAX = { name: 200, email: 320, message: 10_000 };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Other sites allowed to post here cross-origin. Today: the current Pages site on main, until the relaunch moves to this Worker.
const CORS_ORIGINS = new Set([
  "https://timneubauer.dev",
  "https://www.timneubauer.dev",
]);

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/api/contact") return handleContact(request, env);
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;

async function handleContact(request: Request, env: Env): Promise<Response> {
  const origin = request.headers.get("origin");
  const cors: Record<string, string> =
    origin && CORS_ORIGINS.has(origin)
      ? { "Access-Control-Allow-Origin": origin, Vary: "Origin" }
      : {};

  if (request.method === "OPTIONS" && cors["Access-Control-Allow-Origin"])
    return new Response(null, {
      status: 204,
      headers: {
        ...cors,
        "Access-Control-Allow-Methods": "POST",
        "Access-Control-Allow-Headers": "Accept, Content-Type",
        "Access-Control-Max-Age": "86400",
      },
    });
  if (request.method !== "POST")
    return new Response("Method not allowed", {
      status: 405,
      headers: { Allow: "POST" },
    });

  // Plain form posts (no JavaScript) get a redirect back to the form; fetch() calls and cross-origin posts get JSON.
  const wantsJson =
    (request.headers.get("accept")?.includes("application/json") ?? false) ||
    "Access-Control-Allow-Origin" in cors;
  const reply = (ok: boolean, status: number, error?: string) =>
    wantsJson
      ? Response.json(ok ? { ok } : { ok, error }, { status, headers: cors })
      : Response.redirect(
          new URL(
            `/?contact=${ok ? "sent" : "error"}#contact`,
            request.url,
          ).toString(),
          303,
        );

  const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
  const { success } = await env.CONTACT_LIMITER.limit({ key: ip });
  if (!success)
    return reply(
      false,
      429,
      "Too many messages, please try again in a minute.",
    );

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return reply(false, 400, "Invalid form data.");
  }

  // Honeypot: real people never see or fill this field. Pretend it worked.
  if (String(form.get("website") ?? "").trim()) return reply(true, 200);

  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  const message = String(form.get("message") ?? "").trim();

  if (!name || !email || !message)
    return reply(false, 400, "Please fill in all fields.");
  if (
    name.length > MAX.name ||
    email.length > MAX.email ||
    message.length > MAX.message ||
    !EMAIL_RE.test(email)
  )
    return reply(false, 400, "Please check your input.");

  try {
    await env.EMAIL.send({
      from: {
        email: env.CONTACT_FROM,
        name: `${name.replace(/[\r\n"<>]/g, "")} via timneubauer.dev`,
      },
      to: env.CONTACT_TO,
      replyTo: { email, name: name.replace(/[\r\n"<>]/g, "") },
      subject: `New message from ${name.replace(/[\r\n]/g, " ")}`,
      text: `Name: ${name}\nEmail: ${email}\n\n${message}\n`,
    });
  } catch (err) {
    console.error("contact: send failed", {
      code: (err as { code?: string }).code,
      message: (err as Error).message,
    });
    return reply(false, 502, "Sending failed.");
  }

  return reply(true, 200);
}
