import { describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import { authorizedCallback } from "../src/lib/oauth";
import { seal, unseal } from "../integrations/server";
import type { CenterApp } from "../src/lib/types";
const app: CenterApp = {
  id: "learnpath",
  name: "LearnPath",
  description: "",
  url: "https://learn.example.com",
  oauth_client_id: "client",
  oauth_redirect_uri: "https://learn.example.com/auth/callback",
  active: true,
  app_role: "member",
  access: true,
  color: "teal",
  icon: "route",
};
describe("跨应用授权返回", () => {
  it("已同意过的授权也检查应用权限和准确回调路径", () => {
    expect(
      authorizedCallback(
        "https://learn.example.com/auth/callback?code=123&state=abc",
        [app],
      ),
    ).toEqual(app);
    for (const target of [
      "https://evil.test/auth/callback",
      "https://learn.example.com/other",
      "https://learn.example.com.evil.test/auth/callback",
    ])
      expect(authorizedCallback(target, [app])).toBeUndefined();
    expect(
      authorizedCallback("https://learn.example.com/auth/callback?code=123", [
        { ...app, access: false },
      ]),
    ).toBeUndefined();
  });
  it("应用会话加密后可恢复；被篡改或换密钥后不可读取", () => {
    const key = randomBytes(32).toString("base64");
    const session = { accessToken: "private-token", subject: "user" };
    const encrypted = seal(session, key);
    expect(encrypted).not.toContain("private-token");
    expect(unseal(encrypted, key)).toEqual(session);
    expect(() =>
      unseal(encrypted, randomBytes(32).toString("base64")),
    ).toThrow();
    const bytes = Buffer.from(encrypted, "base64url");
    bytes[30] ^= 1;
    expect(() => unseal(bytes.toString("base64url"), key)).toThrow();
  });
});
