"use client";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  GitBranch,
  Mail,
  ShieldCheck,
} from "lucide-react";
import {
  emailLinkAction,
  loginAction,
  providerAction,
  resetAction,
  signupAction,
  verifyEmailAction,
} from "@/app/actions";
import type { ActionState } from "@/lib/types";
import { ActionForm } from "./forms";

export function LoginForm({
  next,
  providers,
  invited,
  callbackError,
}: {
  next: string;
  providers: string[];
  invited: boolean;
  callbackError?: string;
}) {
  const [mode, setMode] = useState<
    "password" | "email" | "verify" | "reset" | "signup"
  >("password");
  const [email, setEmail] = useState("");
  async function sendCode(state: ActionState, form: FormData) {
    const result = await emailLinkAction(state, form);
    if (result.success) setMode("verify");
    return result;
  }
  const action =
    mode === "password"
      ? loginAction
      : mode === "email"
        ? sendCode
        : mode === "verify"
          ? verifyEmailAction
          : mode === "reset"
            ? resetAction
            : signupAction;
  const titles = {
    password: "欢迎回来",
    email: "用邮箱验证码登录",
    verify: "输入邮箱验证码",
    reset: "找回密码",
    signup: "创建你的账号",
  };
  return (
    <main className="login-page">
      <section className="login-story">
        <a className="brand" href="/">
          {" "}
          <span className="brand-mark">
            k<span>·</span>
          </span>
          <span>
            海月通行证<small>KURAGE ID</small>
          </span>
        </a>
        <div className="story-copy">
          <span className="eyebrow">ONE IDENTITY. YOUR OWN SPACE.</span>
          <h1>
            一个账号，
            <br />
            连接你的每一面。
          </h1>
          <p>
            学习的路线、生活的记录、正在进行的计划。
            <br />
            从这里出发，让它们自然相连。
          </p>
        </div>
        <div className="orbit-art" aria-hidden="true">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="orbit-center">
            k<span>·</span>
          </div>
          <span className="orbit-dot dot-one" />
          <span className="orbit-dot dot-two" />
          <div className="orbit-label label-one">↗ 持续探索</div>
          <div className="orbit-label label-two">✦ 保留每一步</div>
        </div>
        <div className="story-footer">
          <ShieldCheck size={15} />
          仅向你与受邀的朋友开放<span>EST. 2026</span>
        </div>
      </section>
      <section className="login-panel">
        <div className="login-panel-inner">
          {mode !== "password" && (
            <button className="text-button" onClick={() => setMode("password")}>
              <ArrowLeft size={15} />
              返回登录
            </button>
          )}
          <span className="eyebrow">YOUR PRIVATE APPLICATION SPACE</span>
          <h2>
            {titles[mode]}
            <span>。</span>
          </h2>
          <p className="muted">
            {mode === "signup"
              ? "使用收到邀请的邮箱，开始你的个人空间。"
              : mode === "reset"
                ? "我们会发送一封邮件，帮助你重新设置密码。"
                : mode === "verify"
                  ? `验证码已发送至 ${email}。`
                  : "登录海月通行证，继续你的应用与进度。"}
          </p>
          {callbackError && mode === "password" && (
            <p className="notice error" role="alert">
              登录链接已失效，请使用邮箱验证码重新登录。
            </p>
          )}
          {mode === "password" && providers.length > 0 && (
            <>
              <div className="social-buttons">
                {providers.map((provider) => (
                  <form key={provider} action={providerAction}>
                    <input type="hidden" name="provider" value={provider} />
                    <input type="hidden" name="next" value={next} />
                    <button className="button secondary" type="submit">
                      {provider === "github" ? (
                        <GitBranch size={18} />
                      ) : (
                        <span className="google-mark">G</span>
                      )}
                      {provider === "github" ? "GitHub" : "Google"}
                    </button>
                  </form>
                ))}
              </div>
              <div className="divider">
                <span>或使用邮箱</span>
              </div>
            </>
          )}
          <ActionForm
            key={mode}
            action={action}
            submit={
              mode === "password"
                ? "进入个人空间 →"
                : mode === "signup"
                  ? "创建账号"
                  : mode === "verify"
                    ? "验证并登录"
                    : mode === "email"
                      ? "发送验证码"
                      : "发送邮件"
            }
            className="stack login-fields"
          >
            <input type="hidden" name="next" value={next} />
            <label>
              邮箱地址
              <input
                type="email"
                name="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                readOnly={mode === "verify"}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </label>
            {mode === "verify" && (
              <label>
                邮箱验证码
                <input
                  name="token"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6,8}"
                  minLength={6}
                  maxLength={8}
                  placeholder="输入邮件中的验证码"
                  required
                />
              </label>
            )}
            {mode === "verify" && (
              <button
                className="text-button"
                type="button"
                onClick={() => setMode("email")}
              >
                重新获取验证码
              </button>
            )}
            {(mode === "password" || mode === "signup") && (
              <label>
                密码
                <input
                  type="password"
                  name="password"
                  autoComplete={
                    mode === "signup" ? "new-password" : "current-password"
                  }
                  minLength={mode === "signup" ? 12 : undefined}
                  placeholder={
                    mode === "signup" ? "至少12个字符" : "输入你的密码"
                  }
                  required
                />
              </label>
            )}
            {mode === "password" && (
              <button
                className="text-button forgot"
                type="button"
                onClick={() => setMode("reset")}
              >
                忘记密码？
              </button>
            )}
          </ActionForm>
          {mode === "password" && (
            <button className="email-switch" onClick={() => setMode("email")}>
              <Mail size={16} />
              使用邮箱验证码登录
              <ArrowUpRight size={15} />
            </button>
          )}
          {invited && mode !== "signup" && (
            <p className="login-invite">
              第一次来？
              <button className="text-button" onClick={() => setMode("signup")}>
                使用邀请创建账号
              </button>
            </p>
          )}
          <div className="login-note">
            <span className="status-dot" />
            一个账号，进入获准使用的应用与自己的数据。
          </div>
        </div>
        <small className="login-copyright">
          KURAGE ID / 一个账号，属于你的空间
        </small>
      </section>
    </main>
  );
}
