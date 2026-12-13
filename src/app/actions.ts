"use server";

import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { authProviders, supabaseServer } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/config";
import {
  applicationUrl,
  emailAddress,
  localPath,
  textField,
} from "@/lib/validation";
import type { ActionState } from "@/lib/types";

function message(error: unknown) {
  return error instanceof Error ? error.message : "操作未完成，请重试。";
}
async function rpc(name: string, parameters: Record<string, unknown> = {}) {
  const client = await supabaseServer();
  const { data, error } = await client.rpc(name, parameters);
  if (error) throw new Error(error.message);
  return data;
}
export async function loginAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const next = localPath(form.get("next"));
  try {
    const client = await supabaseServer();
    const email = emailAddress(textField(form, "email", 254));
    const password = String(form.get("password") ?? "");
    const { error } = await client.auth.signInWithPassword({ email, password });
    if (error)
      return {
        error:
          error.code === "invalid_credentials"
            ? "邮箱或密码不正确。"
            : error.message,
      };
  } catch (error) {
    return { error: message(error) };
  }
  redirect(next);
}
export async function emailLinkAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  try {
    const client = await supabaseServer();
    const next = localPath(form.get("next"));
    const { error } = await client.auth.signInWithOtp({
      email: emailAddress(textField(form, "email", 254)),
      options: {
        shouldCreateUser: false,
        emailRedirectTo: `${siteUrl()}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
    if (error) throw new Error(error.message);
    return { success: "验证码已发送，请查收邮件。" };
  } catch (error) {
    return { error: message(error) };
  }
}
export async function verifyEmailAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const next = localPath(form.get("next"));
  try {
    const email = emailAddress(textField(form, "email", 254));
    const token = textField(form, "token", 16).replace(/\s/g, "");
    if (!/^\d{6,8}$/.test(token)) return { error: "请输入邮件中的验证码。" };
    const client = await supabaseServer();
    const { error } = await client.auth.verifyOtp({
      email,
      token,
      type: "email",
    });
    if (error) return { error: "验证码不正确或已过期，请重新获取。" };
  } catch (error) {
    return { error: message(error) };
  }
  redirect(next);
}
export async function resetAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  try {
    const client = await supabaseServer();
    const { error } = await client.auth.resetPasswordForEmail(
      emailAddress(textField(form, "email", 254)),
      { redirectTo: `${siteUrl()}/auth/callback?next=/password` },
    );
    if (error) throw new Error(error.message);
    return { success: "找回密码邮件已发送，请查收。" };
  } catch (error) {
    return { error: message(error) };
  }
}
export async function signupAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  try {
    const jar = await cookies();
    if (!jar.get("ac_invitation")) throw new Error("请从邀请链接创建账号。");
    const password = String(form.get("password") ?? "");
    if (password.length < 12) throw new Error("密码至少需要12个字符。");
    const client = await supabaseServer();
    const email = emailAddress(textField(form, "email", 254));
    const { data: matches, error: inviteError } = await client.rpc(
      "ac_invite_matches",
      {
        p_token_hash: createHash("sha256")
          .update(jar.get("ac_invitation")!.value)
          .digest("hex"),
        p_email: email,
      },
    );
    if (inviteError) throw new Error(inviteError.message);
    if (!matches) throw new Error("邀请已失效，或邮箱与受邀邮箱不一致。");
    const { error } = await client.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${siteUrl()}/auth/callback?next=/join` },
    });
    if (error) throw new Error(error.message);
    return { success: "请打开确认邮件，完成验证后接受邀请。" };
  } catch (error) {
    return { error: message(error) };
  }
}
export async function passwordAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  try {
    const password = String(form.get("password") ?? "");
    if (password.length < 12) throw new Error("密码至少需要12个字符。");
    if (password !== form.get("confirmation"))
      throw new Error("两次输入的密码不一致。");
    const client = await supabaseServer();
    const { error } = await client.auth.updateUser({ password });
    if (error) throw new Error(error.message);
    return { success: "密码已更新。" };
  } catch (error) {
    return { error: message(error) };
  }
}
export async function providerAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const provider = (await authProviders())?.find(
    (item) => item === form.get("provider"),
  );
  if (!provider) return { error: "此登录方式暂不可用，请刷新后重试。" };
  const linking = form.get("link") === "true";
  const callback = new URL("/auth/callback", siteUrl());
  callback.searchParams.set(
    "next",
    linking ? "/?view=security" : localPath(form.get("next")),
  );
  if (linking) callback.searchParams.set("link", provider);
  const client = await supabaseServer();
  const credentials = { provider, options: { redirectTo: callback.href } };
  let destination: string;
  try {
    if (linking) {
      const {
        data: { user },
      } = await client.auth.getUser();
      if (!user) return { error: "登录已过期，请重新登录后再绑定。" };
      if (user.identities?.some((identity) => identity.provider === provider))
        return { error: "该方式已绑定，请刷新页面。" };
    }
    const { data, error } = linking
      ? await client.auth.linkIdentity(credentials)
      : await client.auth.signInWithOAuth(credentials);
    if (error?.code === "manual_linking_disabled")
      return { error: "尚未开放手动绑定，请联系空间所有者。" };
    if (error || !data.url) return { error: "无法发起授权，请稍后重试。" };
    destination = data.url;
  } catch {
    return { error: "无法连接授权服务，请稍后重试。" };
  }
  redirect(destination);
}
export async function signoutAction(form: FormData) {
  const client = await supabaseServer();
  const scope = form.get("scope") === "global" ? "global" : "local";
  const { error } = await client.auth.signOut({ scope });
  if (error) throw new Error(error.message);
  redirect(`/login?next=${encodeURIComponent(localPath(form.get("next")))}`);
}
export async function otherSessionsAction(
  _: ActionState,
): Promise<ActionState> {
  try {
    const client = await supabaseServer();
    const { error } = await client.auth.signOut({ scope: "others" });
    if (error) throw new Error(error.message);
    revalidatePath("/");
    return { success: "其他设备的登录会话已退出。" };
  } catch (error) {
    return { error: message(error) };
  }
}
export async function profileAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  try {
    const displayName = textField(form, "display_name", 60);
    if (!displayName) throw new Error("请填写显示名称。");
    await rpc("ac_update_profile", { p_display_name: displayName });
    revalidatePath("/");
    return { success: "个人资料已保存。" };
  } catch (error) {
    return { error: message(error) };
  }
}
export async function invitationAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  try {
    const token = randomBytes(32).toString("base64url");
    const apps = form.getAll("apps").map(String);
    const grants = apps.map((app_id) => ({
      app_id,
      role: form.get(`role_${app_id}`) === "admin" ? "admin" : "member",
    }));
    if (!grants.length) throw new Error("请至少选择一个应用。");
    await rpc("ac_create_invitation", {
      p_email: emailAddress(textField(form, "email", 254)),
      p_token_hash: createHash("sha256").update(token).digest("hex"),
      p_grants: grants,
    });
    revalidatePath("/");
    return {
      success: "邀请已创建，复制链接分享给受邀者。",
      invitationUrl: `${siteUrl()}/invite/${token}`,
    };
  } catch (error) {
    return { error: message(error) };
  }
}
export async function acceptAction(_: ActionState): Promise<ActionState> {
  try {
    const jar = await cookies();
    const token = jar.get("ac_invitation")?.value;
    if (!token) throw new Error("请重新打开邀请链接。");
    await rpc("ac_accept_invitation", {
      p_token_hash: createHash("sha256").update(token).digest("hex"),
    });
    jar.delete("ac_invitation");
    revalidatePath("/");
  } catch (error) {
    return { error: message(error) };
  }
  redirect("/");
}
export async function adminAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  try {
    const operation = textField(form, "operation");
    if (operation === "revoke-invitation")
      await rpc("ac_revoke_invitation", { p_id: textField(form, "id") });
    else if (operation === "member-status")
      await rpc("ac_member_status", {
        p_user_id: textField(form, "user_id"),
        p_status: textField(form, "status"),
      });
    else if (operation === "revoke-sessions")
      await rpc("ac_revoke_member_sessions", {
        p_user_id: textField(form, "user_id"),
      });
    else if (operation === "grant")
      await rpc("ac_set_grant", {
        p_user_id: textField(form, "user_id"),
        p_app_id: textField(form, "app_id"),
        p_role: textField(form, "role") || null,
      });
    else throw new Error("不支持的操作。");
    revalidatePath("/");
    return { success: "更改已保存。" };
  } catch (error) {
    return { error: message(error) };
  }
}
export async function applicationAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  try {
    const id = textField(form, "id", 40);
    if (!/^[a-z][a-z0-9-]{1,39}$/.test(id))
      throw new Error("应用标识需使用小写字母、数字和短横线。");
    const name = textField(form, "name", 60);
    if (!name) throw new Error("请填写应用名称。");
    await rpc("ac_save_application", {
      p_id: id,
      p_name: name,
      p_description: textField(form, "description", 200),
      p_url: applicationUrl(textField(form, "url", 2048)),
      p_client_id: textField(form, "oauth_client_id", 160) || null,
      p_redirect_uri: applicationUrl(
        textField(form, "oauth_redirect_uri", 2048),
      ),
      p_active: form.get("active") === "on",
    });
    revalidatePath("/");
    return { success: "应用配置已保存。" };
  } catch (error) {
    return { error: message(error) };
  }
}
