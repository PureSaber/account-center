import type { CenterApp } from "./types";

const scopeLabels = new Map([
  ["openid", "用唯一账号标识确认你的身份"],
  ["email", "读取邮箱地址和验证状态"],
  ["profile", "读取昵称、头像等个人资料"],
  ["offline_access", "保持登录状态，自动续期"],
  ["phone", "读取手机号码和验证状态"],
]);

export function scopeDescription(scope: string) {
  return scopeLabels.get(scope) ?? scope;
}

export type AppGrant = {
  clientId: string;
  name: string;
  host: string;
  scopes: string[];
  grantedAt: string;
};

// Existing desktop builds still use the original LearnPath callback.
const learnPathCallbacks = new Set([
  "https://learn.kurage.space/auth/callback",
  "https://learnpath-mu.vercel.app/auth/callback",
]);

export function authorizedCallback(target: string, apps: CenterApp[]) {
  const url = new URL(target);
  return apps.find((app) => {
    if (
      !app.active ||
      !app.access ||
      !app.oauth_client_id ||
      !app.oauth_redirect_uri
    )
      return false;
    if (
      app.id === "learnpath" &&
      learnPathCallbacks.has(app.oauth_redirect_uri)
    ) {
      return (
        !url.username &&
        !url.password &&
        !url.hash &&
        learnPathCallbacks.has(url.origin + url.pathname)
      );
    }
    const registered = new URL(app.oauth_redirect_uri);
    if (
      url.origin !== registered.origin ||
      url.pathname !== registered.pathname
    )
      return false;
    return [...registered.searchParams].every(
      ([name, value]) => url.searchParams.get(name) === value,
    );
  });
}
