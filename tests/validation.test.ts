import { describe, expect, it } from "vitest";
import { enabledProviders } from "../src/lib/providers";
import {
  applicationUrl,
  emailAddress,
  localPath,
  opaqueToken,
} from "../src/lib/validation";
describe("登录跳转和邀请输入", () => {
  it("只展示明确启用的受支持登录方式，区分未启用和配置不可用", () => {
    expect(
      enabledProviders({
        external: {
          github: true,
          google: false,
          discord: true,
          gitlab: "false",
          other: true,
        },
      }),
    ).toEqual(["github", "discord"]);
    expect(enabledProviders({ external: { email: true } })).toEqual([]);
    expect(enabledProviders({})).toBeNull();
  });
  it("只允许站内登录后跳转", () => {
    expect(localPath("/oauth/consent?authorization_id=123")).toBe(
      "/oauth/consent?authorization_id=123",
    );
    for (const path of [
      "https://evil.test",
      "//evil.test",
      "/redirect/..//evil.test",
      "/%2e%2e//evil.test",
      "/\\evil.test",
      "/\r\nLocation:evil",
    ])
      expect(localPath(path)).toBe("/");
  });
  it("应用使用HTTPS，允许本机开发地址", () => {
    expect(applicationUrl("https://learn.example.com")).toBe(
      "https://learn.example.com/",
    );
    expect(applicationUrl("http://127.0.0.1:5173")).toBe(
      "http://127.0.0.1:5173/",
    );
    for (const url of [
      "javascript:alert(1)",
      "http://example.com",
      "https://user:pass@example.com",
    ])
      expect(() => applicationUrl(url)).toThrow();
  });
  it("邀请绑定规范化邮箱及高熵令牌", () => {
    expect(emailAddress(" User@Example.com ")).toBe("user@example.com");
    expect(() => emailAddress("bad")).toThrow();
    expect(opaqueToken("a".repeat(43))).toBe(true);
    expect(opaqueToken("../bad")).toBe(false);
  });
});
