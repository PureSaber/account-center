"use server";

import { revalidatePath } from "next/cache";
import { siteUrl } from "@/lib/config";
import { emailAddress, textField } from "@/lib/validation";
import { dashboard } from "@/lib/data";
import { linkedAccounts } from "@/lib/providers";
import { loginSettings } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/types";

export async function changeEmailAction(form: FormData): Promise<ActionState> {
  const { user, data, supabase } = await dashboard();
  if (
    data.member?.status !== "active" ||
    data.member.user_id !== user.id ||
    user.id !== form.get("account") ||
    !user.email ||
    user.email !== form.get("current")
  )
    return { error: "账号信息已变更，请刷新页面。" };
  let email: string;
  try {
    email = emailAddress(textField(form, "email", 254));
  } catch {
    return { error: "请填写有效的邮箱地址。" };
  }
  if (email === user.email.toLowerCase())
    return { error: "请填写与当前主邮箱不同的地址。" };
  try {
    const { error } = await supabase.auth.updateUser(
      { email },
      { emailRedirectTo: siteUrl() + "/auth/callback?change=email" },
    );
    if (error?.status === 429) return { error: "发送过于频繁，请稍后再试。" };
    if (
      error?.code === "email_exists" ||
      error?.code === "email_address_invalid"
    )
      return { error: "该邮箱不可用，请换一个地址。" };
    if (error) return { error: "确认邮件发送失败，请核对邮箱后重试。" };
  } catch {
    return { error: "无法连接认证服务，请稍后重试。" };
  }
  revalidatePath("/");
  return { success: "已发送确认邮件。" };
}

export async function disconnectAction(form: FormData): Promise<ActionState> {
  const { user, data, supabase } = await dashboard();
  if (!data.member || user.id !== form.get("account"))
    return { error: "当前账号已变更，请刷新页面。" };
  const id = form.get("id");
  const operation = form.get("operation");
  if (typeof id !== "string" || !id)
    return { error: "请选择要管理的账号或应用。" };

  try {
    if (operation === "unlink") {
      const settings = await loginSettings(true);
      if (!settings) return { error: "无法核对登录方式，请稍后重试。" };
      const linked = linkedAccounts(user, settings).find(
        (item) => item.id === id,
      );
      const identity = user.identities?.find(
        (item) => item.identity_id === id && item.user_id === user.id,
      );
      if (!linked || !identity)
        return { error: "绑定信息已变更，请刷新页面。" };
      if (!linked.canUnlink) return { error: "请先添加另一种可用的登录方式。" };
      const { error } = await supabase.auth.unlinkIdentity(identity);
      if (error?.code === "manual_linking_disabled")
        return { error: "尚未开放手动解绑，请联系空间所有者。" };
      if (error?.code === "single_identity_not_deletable")
        return { error: "请先添加另一种可用的登录方式。" };
      if (error?.code === "email_conflict_identity_not_deletable")
        return { error: "此账号关联了当前邮箱，请先核对其他登录方式。" };
      if (error) return { error: "解绑未完成，请刷新后重试。" };
    } else if (operation === "revoke") {
      const { data: grants, error } = await supabase.auth.oauth.listGrants();
      if (error || !Array.isArray(grants))
        return { error: "无法核对授权，请稍后重试。" };
      if (
        !grants.some(
          (grant) =>
            grant.client.id === id &&
            grant.granted_at === form.get("grantedAt"),
        )
      )
        return { error: "授权记录已变更，请刷新页面。" };
      const result = await supabase.auth.oauth.revokeGrant({ clientId: id });
      if (result.error) return { error: "撤销未完成，请稍后重试。" };
    } else {
      return { error: "请选择要执行的操作。" };
    }
  } catch {
    return { error: "无法连接认证服务，请稍后重试。" };
  }
  revalidatePath("/");
  return {
    success: operation === "unlink" ? "已解除绑定。" : "已撤销应用授权。",
  };
}
