// Local protocol fixture. No production credentials or production users are used.
import { createServer } from "node:http";
import { createHash, randomUUID } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

const db = new PGlite();
await db.exec(`create role anon; create role authenticated; create schema auth; grant usage on schema auth to anon,authenticated;
create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,raw_user_meta_data jsonb default '{}');
create table auth.sessions(id uuid primary key,user_id uuid,oauth_client_id text,created_at timestamptz default now(),refreshed_at timestamptz,user_agent text);
create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),'')::jsonb,'{}'::jsonb)$$;
create function auth.uid() returns uuid language sql stable as $$select (auth.jwt()->>'sub')::uuid$$;`);
const migrations = new URL("../../supabase/migrations/", import.meta.url);
for (const file of (await readdir(migrations))
  .filter((file) => file.endsWith(".sql"))
  .sort())
  await db.exec(await readFile(new URL(file, migrations), "utf8"));
const changeId = "10000000-0000-4000-8000-000000000004";
const ids: Record<string, string> = {
  "owner@example.test": "10000000-0000-4000-8000-000000000001",
  "member@example.test": "10000000-0000-4000-8000-000000000002",
  "before@example.test": changeId,
  "outside@example.test": "10000000-0000-4000-8000-000000000003",
};
for (const [email, id] of Object.entries(ids))
  await db.query(
    "insert into auth.users(id,email,email_confirmed_at) values($1,$2,now())",
    [id, email],
  );
await db.query(
  "insert into public.ac_members(user_id,display_name,role) values($1,'海月','owner')",
  [ids["owner@example.test"]],
);
await db.exec(
  "update public.ac_applications set url='http://127.0.0.1:5173',oauth_client_id='learn-client',oauth_redirect_uri='http://127.0.0.1:5173/auth/callback' where id='learnpath'; update public.ac_applications set url='http://127.0.0.1:3000',oauth_client_id='blog-client',oauth_redirect_uri='http://127.0.0.1:3000/auth/sso/callback' where id='blog'",
);
await db.query(
  "insert into public.ac_members(user_id,display_name,role) values($1,'换邮箱测试','member')",
  [changeId],
);
let change:
  | {
      email: string;
      challenge: string;
      redirect: string;
      confirmed: Set<string>;
    }
  | undefined;
type Token = { id: string; email: string; session: string };
const tokens = new Map<string, Token>();
const grants = new Map<
  string,
  { email: string; provider: string; challenge: string }
>();
const identities = new Map<string, Set<string>>();
const authorizedApps = new Map<string, Map<string, string>>();
let queue: Promise<unknown> = Promise.resolve();
function user(info: Token) {
  return {
    id: info.id,
    email: info.email,
    new_email: info.id === changeId ? change?.email : undefined,
    aud: "authenticated",
    role: "authenticated",
    email_confirmed_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
    app_metadata: { provider: "email", providers: ["email"] },
    user_metadata: { name: info.email.split("@")[0] },
    identities: [
      ...Array.from(identities.get(info.email) ?? [], (provider) => ({
        id: info.id,
        identity_id: info.id + "-" + provider,
        identity_data: { email: provider + "@example.test" },
        provider,
        user_id: info.id,
      })),
      {
        id: info.id,
        identity_id: info.id + "-email",
        user_id: info.id,
        provider: "email",
        identity_data: { email: info.email },
      },
    ],
  };
}
const server = createServer(async (request, response) => {
  const url = new URL(request.url!, "http://127.0.0.1:55432");
  const send = (value: unknown, status = 200) => {
    response.writeHead(status, {
      "Content-Type": "application/json",
      "X-Supabase-Api-Version": "2024-01-01",
    });
    response.end(JSON.stringify(value));
  };
  const bearer = request.headers.authorization?.replace(/^Bearer /, "") || "";
  const info = tokens.get(bearer);
  let raw = "";
  for await (const chunk of request) raw += chunk.toString();
  let body: Record<string, unknown> = {};
  try {
    body = raw ? JSON.parse(raw) : {};
  } catch {
    send({ message: "Invalid JSON" }, 400);
    return;
  }
  if (url.pathname === "/health") {
    send({ ok: true });
    return;
  }
  if (url.pathname === "/auth/v1/settings") {
    send({
      external: {
        email: true,
        google: true,
        github: true,
        discord: true,
        gitlab: true,
      },
    });
    return;
  }
  if (
    url.pathname === "/auth/v1/authorize" ||
    url.pathname === "/auth/v1/user/identities/authorize"
  ) {
    const linking = url.pathname.includes("/identities/");
    const provider = url.searchParams.get("provider");
    const target = new URL(url.searchParams.get("redirect_to") || "/", url);
    const challenge = url.searchParams.get("code_challenge");
    if (
      target.origin !== "http://127.0.0.1:3101" ||
      target.pathname !== "/auth/callback" ||
      !provider ||
      !challenge ||
      (linking && !info)
    ) {
      send({ message: "Invalid authorization" }, 400);
      return;
    }
    const code = randomUUID();
    grants.set(code, {
      email: info?.email ?? "owner@example.test",
      provider,
      challenge,
    });
    target.searchParams.set("code", code);
    if (linking) send({ url: target.href });
    else {
      response.writeHead(302, { Location: target.href });
      response.end();
    }
    return;
  }
  if (url.pathname === "/auth/v1/otp") {
    send({});
    return;
  }
  if (url.pathname === "/auth/v1/token" || url.pathname === "/auth/v1/verify") {
    if (url.searchParams.get("grant_type") === "pkce") {
      const code = String(body.auth_code);
      const grant = grants.get(code);
      grants.delete(code);
      if (
        !grant ||
        createHash("sha256")
          .update(String(body.code_verifier))
          .digest("base64url") !== grant.challenge
      ) {
        send({ message: "Invalid PKCE flow" }, 400);
        return;
      }
      if (grant.provider) {
        const linked = identities.get(grant.email) ?? new Set<string>();
        identities.set(grant.email, linked.add(grant.provider));
      }
      body.email = grant.email;
    }
    const email = String(body.email),
      id = ids[email];
    const valid =
      url.pathname === "/auth/v1/verify"
        ? body.token === "123456" && body.type === "email"
        : url.searchParams.get("grant_type") === "pkce" ||
          body.password === "test-password-123";
    if (!id || !valid) {
      send(
        {
          code: "invalid_credentials",
          error: "invalid_grant",
          error_description: "Invalid login credentials",
        },
        400,
      );
      return;
    }
    const session = randomUUID(),
      payload = {
        sub: id,
        aud: "authenticated",
        role: "authenticated",
        email,
        session_id: session,
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 3600,
      };
    const token =
      Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString(
        "base64url",
      ) +
      "." +
      Buffer.from(JSON.stringify(payload)).toString("base64url") +
      ".fixture-signature";
    const info = { id, email, session };
    tokens.set(token, info);
    await db.query(
      "insert into auth.sessions(id,user_id,user_agent) values($1,$2,'Chrome local test')",
      [session, id],
    );
    send({
      access_token: token,
      token_type: "bearer",
      refresh_token: "refresh-" + session,
      expires_in: 3600,
      expires_at: payload.exp,
      user: user(info),
    });
    return;
  }
  if (
    url.pathname.startsWith("/auth/v1/user/identities/") &&
    request.method === "DELETE"
  ) {
    const provider =
      info &&
      user(info).identities.find(
        (identity) => identity.identity_id === url.pathname.split("/").pop(),
      )?.provider;
    if (!info || !provider || !identities.get(info.email)?.delete(provider)) {
      send({ message: "Identity not found" }, 404);
      return;
    }
    send({});
    return;
  }
  if (url.pathname === "/auth/v1/user/oauth/grants") {
    if (!info) {
      send({ message: "Login required" }, 401);
      return;
    }
    const apps = authorizedApps.get(info.id) ?? new Map<string, string>();
    if (request.method === "DELETE") {
      if (!apps.delete(url.searchParams.get("client_id") ?? "")) {
        send({ message: "Grant not found" }, 404);
        return;
      }
      response.writeHead(204).end();
      return;
    }
    send(
      Array.from(apps, ([id, granted_at]) => ({
        client: { id, name: id, uri: "", logo_uri: "" },
        scopes: ["openid", "email", "profile"],
        granted_at,
      })),
    );
    return;
  }
  if (url.pathname === "/auth/v1/user") {
    if (!info) {
      send({ message: "Invalid JWT", code: "bad_jwt" }, 401);
      return;
    }
    if (request.method === "PUT") {
      const email = String(body.email);
      const redirect = url.searchParams.get("redirect_to");
      if (
        info.id !== changeId ||
        typeof body.code_challenge !== "string" ||
        redirect !== "http://127.0.0.1:3101/auth/callback?change=email"
      ) {
        send({ message: "Invalid change" }, 400);
        return;
      }
      if (ids[email]) {
        send({ code: "email_exists", message: "Unavailable address" }, 422);
        return;
      }
      change = {
        email,
        redirect,
        challenge: body.code_challenge,
        confirmed: new Set(),
      };
    }
    send(user(info));
    return;
  }
  // Simulate the two inboxes for the dedicated test account.
  if (url.pathname === "/confirm/current" || url.pathname === "/confirm/new") {
    if (!change) {
      send({ message: "No change pending" }, 400);
      return;
    }
    const target = new URL(change.redirect);
    change.confirmed.add(url.pathname);
    if (change.confirmed.size === 2) {
      const { email, challenge } = change;
      change = undefined;
      const old = Object.keys(ids).find((key) => ids[key] === changeId)!;
      await db.query("update auth.users set email=$1 where id=$2", [
        email,
        changeId,
      ]);
      ids[email] = changeId;
      delete ids[old];
      identities.set(email, identities.get(old) ?? new Set<string>());
      identities.delete(old);
      for (const token of tokens.values())
        if (token.id === changeId) token.email = email;
      const code = randomUUID();
      grants.set(code, { email, challenge, provider: "" });
      target.searchParams.set("code", code);
    } else target.searchParams.set("message", "Confirmation link accepted");
    response.writeHead(302, { Location: target.href }).end();
    return;
  }
  if (url.pathname === "/auth/v1/logout") {
    if (info && url.searchParams.get("scope") !== "others")
      tokens.delete(bearer);
    send({});
    return;
  }
  if (url.pathname.startsWith("/auth/v1/oauth/authorizations/")) {
    if (!info) {
      send({ message: "Login required" }, 401);
      return;
    }
    const id = url.pathname.split("/")[5];
    const blog = id === "blog";
    const callback = blog
      ? "http://127.0.0.1:3000/auth/sso/callback"
      : "http://127.0.0.1:5173/auth/callback";
    if (url.pathname.endsWith("/consent") || id === "already") {
      if (body.action === "approve") {
        const apps = authorizedApps.get(info.id) ?? new Map<string, string>();
        apps.set(
          blog ? "blog-client" : "learn-client",
          new Date().toISOString(),
        );
        authorizedApps.set(info.id, apps);
      }
      const outcome =
        body.action === "deny" ? "error=access_denied" : "code=fixture-code";
      send({
        redirect_url: `${callback}?${outcome}&state=fixture-state`,
      });
      return;
    }
    send({
      authorization_id: id,
      redirect_uri: callback,
      client: {
        id:
          id === "denied"
            ? "unknown-client"
            : blog
              ? "blog-client"
              : "learn-client",
        name: blog ? "海月的小汤屋" : "LearnPath",
        uri: new URL(callback).origin,
        logo_uri: "",
      },
      user: { id: info.id, email: info.email },
      scope: "openid email profile",
    });
    return;
  }
  if (url.pathname.startsWith("/rest/v1/rpc/")) {
    const name = url.pathname.split("/").pop()!;
    if (
      !/^ac_[a-z_]+$/.test(name) ||
      !Object.keys(body).every((key) => /^p_[a-z_]+$/.test(key))
    ) {
      send({ message: "Invalid RPC" }, 400);
      return;
    }
    const call = async () => {
      await db.exec("begin");
      try {
        await db.query("select set_config('request.jwt.claims',$1,true)", [
          JSON.stringify(
            info ? { sub: info.id, session_id: info.session } : {},
          ),
        ]);
        await db.exec(
          info ? "set local role authenticated" : "set local role anon",
        );
        const args = Object.keys(body)
          .map((key, i) => `${key} => $${i + 1}`)
          .join(",");
        const result = await db.query<{ data: unknown }>(
          `select public.${name}(${args}) as data`,
          Object.values(body).map((value) =>
            typeof value === "object" ? JSON.stringify(value) : value,
          ),
        );
        await db.exec("commit");
        send(result.rows[0]?.data);
      } catch (error) {
        await db.exec("rollback");
        send({ message: (error as Error).message }, 400);
      }
    };
    queue = queue.then(call, call);
    await queue;
    return;
  }
  send({ message: "Not found" }, 404);
});
server.listen(55432, "127.0.0.1");
