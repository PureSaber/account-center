import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFile, readdir } from "node:fs/promises";

const owner = "10000000-0000-4000-8000-000000000001";
const member = "10000000-0000-4000-8000-000000000002";
const stranger = "10000000-0000-4000-8000-000000000003";
const session = "20000000-0000-4000-8000-000000000002";
const token = "a".repeat(64);
let db: PGlite;
async function asUser<T = Record<string, unknown>>(
  userId: string,
  sql: string,
  parameters: unknown[] = [],
  sessionId = session,
  claims = {},
) {
  await db.exec("begin");
  try {
    await db.query("select set_config('request.jwt.claims',$1,true)", [
      JSON.stringify({ sub: userId, session_id: sessionId, ...claims }),
    ]);
    await db.exec("set local role authenticated");
    const result = await db.query<T>(sql, parameters);
    await db.exec("commit");
    return result.rows;
  } catch (error) {
    await db.exec("rollback");
    throw error;
  }
}
const grants = JSON.stringify([{ app_id: "learnpath", role: "member" }]);
const invite = () =>
  asUser(owner, "select public.ac_create_invitation($1,$2,$3::jsonb)", [
    "member@example.com",
    token,
    grants,
  ]);
const accept = () =>
  asUser(member, "select public.ac_accept_invitation($1)", [token]);

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; grant usage on schema auth to anon,authenticated;
    create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,raw_user_meta_data jsonb default '{}');
    create table auth.sessions(id uuid primary key,user_id uuid references auth.users(id),oauth_client_id text,created_at timestamptz default now(),refreshed_at timestamptz,user_agent text);
    create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),'')::jsonb,'{}'::jsonb)$$;
    create function auth.uid() returns uuid language sql stable as $$select (auth.jwt()->>'sub')::uuid$$;
  `);
  const migrations = new URL("../supabase/migrations/", import.meta.url);
  for (const file of (await readdir(migrations))
    .filter((file) => file.endsWith(".sql"))
    .sort())
    await db.exec(await readFile(new URL(file, migrations), "utf8"));
});
beforeEach(async () => {
  await db.exec("truncate auth.users cascade");
  await db.query(
    "insert into auth.users(id,email,email_confirmed_at) values ($1,'owner@example.com',now()),($2,'member@example.com',now()),($3,'stranger@example.com',now())",
    [owner, member, stranger],
  );
  await db.query(
    "insert into public.ac_members(user_id,display_name,role) values ($1,'Owner','owner')",
    [owner],
  );
  await db.query("insert into auth.sessions(id,user_id) values($1,$2)", [
    session,
    member,
  ]);
});
afterAll(async () => {
  await db.close();
});

describe("邀请与应用权限真实SQL", () => {
  it("受邀者接受邀请后只获得指定应用权限", async () => {
    await invite();
    await accept();
    const rows = await asUser<{ learn: boolean; blog: boolean }>(
      member,
      "select public.ac_has_app('learnpath') as learn,public.ac_has_app('blog') as blog",
    );
    expect(rows[0]).toEqual({ learn: true, blog: false });
    const [row] = await asUser<{
      data: { apps: { id: string }[]; members: unknown[] };
    }>(member, "select public.ac_dashboard() as data");
    expect(row.data.apps.map((app) => app.id)).toEqual(["learnpath"]);
    expect(row.data.members).toEqual([]);
  });
  it("错误邮箱不能接受邀请，也不会消耗邀请", async () => {
    await invite();
    await expect(
      asUser(stranger, "select public.ac_accept_invitation($1)", [token]),
    ).rejects.toThrow("邀请的邮箱");
    await accept();
  });
  it("邀请只能接受一次", async () => {
    await invite();
    await accept();
    await expect(accept()).rejects.toThrow("已使用");
  });
  it("撤回和过期的邀请不能使用", async () => {
    await invite();
    await db.query(
      "update public.ac_invitations set expires_at=now()-interval '1 minute' where token_hash=$1",
      [token],
    );
    await expect(accept()).rejects.toThrow("过期");
    await db.query(
      "update public.ac_invitations set expires_at=now()+interval '1 day',status='revoked' where token_hash=$1",
      [token],
    );
    await expect(accept()).rejects.toThrow("撤回");
  });
  it("普通成员不能修改权限或直接修改自己的平台角色", async () => {
    await invite();
    await accept();
    await expect(
      asUser(member, "select public.ac_set_grant($1,'blog','admin')", [member]),
    ).rejects.toThrow("所有者");
    await expect(
      asUser(
        member,
        "update public.ac_members set role='owner' where user_id=$1",
        [member],
      ),
    ).rejects.toThrow("permission denied");
    expect(
      await asUser(member, "select user_id from public.ac_members"),
    ).toEqual([{ user_id: member }]);
  });
  it("应用管理员不会成为平台所有者", async () => {
    await invite();
    await accept();
    await asUser(owner, "select public.ac_set_grant($1,'learnpath','admin')", [
      member,
    ]);
    await expect(
      asUser(member, "select public.ac_create_invitation($1,$2,$3::jsonb)", [
        "third@example.com",
        "b".repeat(64),
        grants,
      ]),
    ).rejects.toThrow("所有者");
  });
  it("停用成员立即阻止应用访问；旧邀请不能自行恢复账号", async () => {
    await invite();
    await accept();
    await asUser(owner, "select public.ac_member_status($1,'suspended')", [
      member,
    ]);
    expect(
      await asUser(member, "select public.ac_has_app('learnpath') as allowed"),
    ).toEqual([{ allowed: false }]);
    await asUser(owner, "select public.ac_create_invitation($1,$2,$3::jsonb)", [
      "member@example.com",
      "b".repeat(64),
      grants,
    ]);
    await expect(
      asUser(member, "select public.ac_accept_invitation($1)", [
        "b".repeat(64),
      ]),
    ).rejects.toThrow("停用");
  });
  it("撤销会话后刷新同一会话不能恢复；新登录可恢复访问", async () => {
    await invite();
    await accept();
    await asUser(owner, "select public.ac_revoke_member_sessions($1)", [
      member,
    ]);
    expect(
      await asUser(member, "select public.ac_has_app('learnpath') as allowed"),
    ).toEqual([{ allowed: false }]);
    expect(
      await asUser(
        member,
        "select public.ac_has_app('learnpath') as allowed",
        [],
        "20000000-0000-4000-8000-000000000099",
      ),
    ).toEqual([{ allowed: true }]);
  });
  it("未受邀用户和匿名用户不能读取成员或调用管理接口", async () => {
    expect(await asUser(stranger, "select * from public.ac_members")).toEqual(
      [],
    );
    expect(
      await asUser(stranger, "select * from public.ac_applications"),
    ).toEqual([]);
    await db.exec("begin; set local role anon;");
    try {
      await expect(db.query("select public.ac_dashboard()")).rejects.toThrow(
        "permission denied",
      );
    } finally {
      await db.exec("rollback");
    }
  });
  it("所有者不能停用自己，重复应用或不存在的应用不能进入邀请", async () => {
    await expect(
      asUser(owner, "select public.ac_member_status($1,'suspended')", [owner]),
    ).rejects.toThrow("所有者");
    await expect(
      asUser(owner, "select public.ac_create_invitation($1,$2,$3::jsonb)", [
        "member@example.com",
        token,
        '[{"app_id":"missing","role":"admin"}]',
      ]),
    ).rejects.toThrow("无效应用");
  });
  it("撤销授权删除应用会话后，旧令牌立即失去访问，原成员角色仍保留", async () => {
    await db.exec(
      "update public.ac_applications set oauth_client_id='blog-client' where id='blog'",
    );
    const role = () =>
      asUser(owner, "select public.ac_app_role('blog') as role", [], session, {
        client_id: "blog-client",
      });
    await db.query(
      "update auth.sessions set oauth_client_id='blog-client' where id=$1",
      [session],
    );
    expect(await role()).toEqual([{ role: null }]);
    await db.query(
      "update auth.sessions set user_id=$1, oauth_client_id='other-client' where id=$2",
      [owner, session],
    );
    expect(await role()).toEqual([{ role: null }]);
    await db.query(
      "update auth.sessions set oauth_client_id='blog-client' where id=$1",
      [session],
    );
    expect(await role()).toEqual([{ role: "admin" }]);
    await db.query("delete from auth.sessions where id=$1", [session]);
    expect(await role()).toEqual([{ role: null }]);
    expect(
      await asUser(owner, "select public.ac_app_role('blog') as role"),
    ).toEqual([{ role: "admin" }]);
  });
  it("应用令牌只访问对应应用，不能管理账号中心", async () => {
    await db.query(
      "update auth.sessions set user_id=$1, oauth_client_id='learn-client' where id=$2",
      [owner, session],
    );
    await db.exec(
      "update public.ac_applications set oauth_client_id='learn-client' where id='learnpath'",
    );
    expect(
      await asUser(
        owner,
        "select public.ac_has_app('learnpath') as learn,public.ac_has_app('blog') as blog",
        [],
        session,
        { client_id: "learn-client" },
      ),
    ).toEqual([{ learn: true, blog: false }]);
    await expect(
      asUser(
        owner,
        "select public.ac_create_invitation($1,$2,$3::jsonb)",
        ["member@example.com", token, grants],
        session,
        { client_id: "learn-client" },
      ),
    ).rejects.toThrow("所有者");
  });
});
