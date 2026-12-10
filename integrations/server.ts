import * as oidc from "openid-client";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

export type OidcConfig = {
  supabaseUrl: string;
  publishableKey: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  appId: string;
};
function expiresAt(seconds: number | undefined) {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0)
    throw new Error("身份服务未提供有效的令牌有效期。");
  return Date.now() + seconds * 1000;
}
export async function configuration(config: OidcConfig) {
  return oidc.discovery(
    new URL(`${new URL(config.supabaseUrl).origin}/auth/v1`),
    config.clientId,
    config.clientSecret,
  );
}
export async function startLogin(config: OidcConfig) {
  const client = await configuration(config);
  const verifier = oidc.randomPKCECodeVerifier();
  const state = oidc.randomState();
  const nonce = oidc.randomNonce();
  const url = oidc.buildAuthorizationUrl(client, {
    redirect_uri: config.redirectUri,
    scope: "openid email profile",
    response_type: "code",
    state,
    nonce,
    code_challenge: await oidc.calculatePKCECodeChallenge(verifier),
    code_challenge_method: "S256",
  });
  return {
    url: url.href,
    transaction: { verifier, state, nonce, createdAt: Date.now() },
  };
}
export async function finishLogin(
  config: OidcConfig,
  callback: string,
  transaction: {
    verifier: string;
    state: string;
    nonce: string;
    createdAt: number;
  },
) {
  if (
    Date.now() - transaction.createdAt > 10 * 60 * 1000 ||
    transaction.createdAt > Date.now()
  )
    throw new Error("登录请求已过期。");
  const client = await configuration(config);
  const tokens = await oidc.authorizationCodeGrant(client, new URL(callback), {
    pkceCodeVerifier: transaction.verifier,
    expectedState: transaction.state,
    expectedNonce: transaction.nonce,
    idTokenExpected: true,
  });
  const role = await applicationRole(config, tokens.access_token);
  if (!role) throw new Error("当前账号没有这个应用的访问权限。");
  return {
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
    expiresAt: expiresAt(tokens.expires_in),
    subject: tokens.claims()!.sub,
    role,
  };
}
export async function refreshLogin(config: OidcConfig, refreshToken: string) {
  const tokens = await oidc.refreshTokenGrant(
    await configuration(config),
    refreshToken,
  );
  const role = await applicationRole(config, tokens.access_token);
  if (!role) throw new Error("应用访问权限已撤销。");
  return {
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token ?? refreshToken,
    expiresAt: expiresAt(tokens.expires_in),
    role,
  };
}
export async function applicationRole(
  config: Pick<OidcConfig, "supabaseUrl" | "publishableKey" | "appId">,
  token: string,
): Promise<"member" | "admin" | null> {
  const response = await fetch(
    `${new URL(config.supabaseUrl).origin}/rest/v1/rpc/ac_app_role`,
    {
      method: "POST",
      cache: "no-store",
      headers: {
        apikey: config.publishableKey,
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ p_app_id: config.appId }),
    },
  );
  if (!response.ok) throw new Error("无法核验应用访问权限。");
  return response.json();
}
/** Store these values in HttpOnly, SameSite=Lax cookies; use a separate random 32-byte key per application. */
export function seal(value: unknown, key: string) {
  const bytes = Buffer.from(key, "base64");
  if (bytes.length !== 32) throw new Error("会话密钥需要32字节的Base64值。");
  const iv = randomBytes(12),
    cipher = createCipheriv("aes-256-gcm", bytes, iv);
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(value)),
    cipher.final(),
  ]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString(
    "base64url",
  );
}
export function unseal<T>(value: string, key: string): T {
  const bytes = Buffer.from(key, "base64");
  if (bytes.length !== 32) throw new Error("会话密钥需要32字节的Base64值。");
  const data = Buffer.from(value, "base64url");
  const decipher = createDecipheriv("aes-256-gcm", bytes, data.subarray(0, 12));
  decipher.setAuthTag(data.subarray(12, 28));
  return JSON.parse(
    Buffer.concat([
      decipher.update(data.subarray(28)),
      decipher.final(),
    ]).toString(),
  );
}
