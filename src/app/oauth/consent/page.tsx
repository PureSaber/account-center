import { Brand } from "@/components/brand";
import { ArrowUpRight, Check, UserRound } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/lib/data";
import { authorizedCallback } from "@/lib/oauth";
import type { Dashboard } from "@/lib/types";
import { ConsentForm } from "./consent-form";
import { signoutAction } from "@/app/actions";

const scopeLabels = new Map([
  ["openid", "用唯一账号标识确认你的身份"],
  ["email", "读取邮箱地址和验证状态"],
  ["profile", "读取昵称、头像等个人资料"],
  ["phone", "读取手机号码和验证状态"],
]);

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
  const next = `/oauth/consent?authorization_id=${encodeURIComponent(id)}`;
  const { supabase, user } = await viewer(next);
  const switchAccount = (
    <form action={signoutAction}>
      <input type="hidden" name="next" value={next} />
      <button className="text-button">换个账号登录</button>
    </form>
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
        {switchAccount}
      </main>
    );
  const details = await supabase.auth.oauth.getAuthorizationDetails(id);
  if (details.error || !details.data)
    return (
      <main className="standalone">
        <h1>登录请求未能读取</h1>
        <p>请返回应用，重新发起登录。</p>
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
          {switchAccount}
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
        {switchAccount}
        <Link className="button secondary" href="/">
          返回我的应用
        </Link>
      </main>
    );
  const scopes = [...new Set(authorization.scope.split(/\s+/).filter(Boolean))];
  return (
    <main className="standalone consent">
      <div className="consent-banner">
        <Brand />
      </div>
      <div className="consent-body">
        <h1>进入{app.name}</h1>
        <p className="consent-host">
          <ArrowUpRight size={16} aria-hidden="true" />
          {new URL(authorization.redirect_uri).host}
        </p>
        <div className="consent-account">
          <UserRound size={18} aria-hidden="true" />
          <strong>{user.email || center.member.display_name}</strong>
          {switchAccount}
        </div>
        {scopes.length > 0 && (
          <section>
            <h2>此应用请求以下权限</h2>
            <ul>
              {scopes.map((scope) => (
                <li key={scope}>
                  <Check size={17} aria-hidden="true" />
                  {scopeLabels.get(scope) ?? scope}
                </li>
              ))}
            </ul>
          </section>
        )}
        <ConsentForm id={id} />
      </div>
    </main>
  );
}
