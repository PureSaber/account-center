"use server";
import { redirect } from "next/navigation";
import { dashboard } from "@/lib/data";
import { authorizedCallback } from "@/lib/oauth";
import { supabaseServer } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/types";

export async function consentAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const id = String(form.get("authorization_id") || "");
  const decision = form.get("decision");
  if (decision !== "approve" && decision !== "deny")
    return { error: "请选择是否授权。" };
  const { data: center } = await dashboard();
  if (!center.member)
    return { error: "当前账号没有访问权限，请接受邀请或重新登录。" };
  const client = await supabaseServer();
  const details = await client.auth.oauth.getAuthorizationDetails(id);
  if (details.error || !details.data)
    return { error: "授权请求已失效，请从应用重新登录。" };
  let target: string;
  if ("redirect_url" in details.data) {
    target = details.data.redirect_url;
  } else {
    const authorization = details.data;
    const app = center.apps.find(
      (app) =>
        app.oauth_client_id === authorization.client.id &&
        app.active &&
        app.access,
    );
    if (!app || !authorizedCallback(authorization.redirect_uri, [app]))
      return { error: "当前账号未获准使用这个应用。" };
    const result =
      decision === "deny"
        ? await client.auth.oauth.denyAuthorization(id, {
            skipBrowserRedirect: true,
          })
        : await client.auth.oauth.approveAuthorization(id, {
            skipBrowserRedirect: true,
          });
    if (result.error || !result.data)
      return { error: result.error?.message || "授权未完成。" };
    target = result.data.redirect_url;
  }
  if (!authorizedCallback(target, center.apps))
    return { error: "授权返回地址与应用登记信息不一致。" };
  redirect(target);
}
