import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/lib/data";
import { authorizedCallback } from "@/lib/oauth";
import type { Dashboard } from "@/lib/types";
import { ActionForm } from "@/components/forms";
import { consentAction } from "./actions";

export default async function Consent({
  searchParams,
}: {
  searchParams: Promise<{ authorization_id?: string }>;
}) {
  const id = (await searchParams).authorization_id;
  if (!id)
    return (
      <main className="standalone">
        <h1>请从应用发起登录</h1>
        <p>授权请求需要由已连接的应用创建。</p>
        <Link className="button secondary" href="/">
          返回我的应用
        </Link>
      </main>
    );
  const { supabase } = await viewer(
    `/oauth/consent?authorization_id=${encodeURIComponent(id)}`,
  );
  const { data, error } = await supabase.rpc("ac_dashboard");
  if (error) throw new Error(error.message);
  const center = data as Dashboard;
  if (!center.member)
    return (
      <main className="standalone">
        <h1>尚未获得应用访问权限</h1>
        <p>请先接受所有者的邀请。</p>
        <Link className="button primary" href="/join">
          接受邀请
        </Link>
      </main>
    );
  const details = await supabase.auth.oauth.getAuthorizationDetails(id);
  if (details.error || !details.data)
    return (
      <main className="standalone">
        <h1>登录请求未能读取</h1>
        <p>请从应用重新发起登录。部署时需要在Supabase启用OAuth Server。</p>
        <Link className="button secondary" href="/">
          返回我的应用
        </Link>
      </main>
    );
  if ("redirect_url" in details.data) {
    if (!authorizedCallback(details.data.redirect_url, center.apps))
      return (
        <main className="standalone">
          <h1>当前账号没有这个应用的访问权限</h1>
          <Link className="button secondary" href="/">
            返回我的应用
          </Link>
        </main>
      );
    redirect(details.data.redirect_url);
  }
  const authorization = details.data;
  const app = center.apps.find(
    (app) =>
      app.oauth_client_id === authorization.client.id &&
      app.active &&
      app.access,
  );
  if (!app || !authorizedCallback(authorization.redirect_uri, [app]))
    return (
      <main className="standalone">
        <h1>这个应用尚未向你开放</h1>
        <p>请联系所有者调整访问权限。</p>
        <Link className="button secondary" href="/">
          返回我的应用
        </Link>
      </main>
    );
  return (
    <main className="standalone">
      <span className="brand-mark">k·</span>
      <span className="eyebrow">CONTINUE WITH KURAGE ID</span>
      <h1>进入{app.name}</h1>
      <p>使用当前通行证登录。应用将获得你的用户标识及授权的基本资料。</p>
      <p className="muted">请求范围：{authorization.scope}</p>
      <ActionForm action={consentAction} submit="同意并继续">
        <input type="hidden" name="authorization_id" value={id} />
        <input type="hidden" name="decision" value="approve" />
      </ActionForm>
      <ActionForm
        action={consentAction}
        submit="暂不授权"
        buttonClass="text-button"
      >
        <input type="hidden" name="authorization_id" value={id} />
        <input type="hidden" name="decision" value="deny" />
      </ActionForm>
    </main>
  );
}
