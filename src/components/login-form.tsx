"use client";
import { useState } from "react";
import { ArrowLeft, Eye, EyeOff, Mail } from "lucide-react";
import { Brand } from "./brand";
import { ProviderOptions } from "./provider-options";
import type { LoginProvider } from "@/lib/providers";
import {
  emailLinkAction,
  loginAction,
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
  providers: LoginProvider[] | null;
  invited: boolean;
  callbackError?: string;
}) {
  const [mode, setMode] = useState<
    "password" | "email" | "verify" | "reset" | "signup"
  >("password");
  const [email, setEmail] = useState("");
  const [reveal, setReveal] = useState(false);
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
        <Brand />
        <h1>
          一个账号，
          <br />
          连接你的应用。
        </h1>
        <p>仅对空间所有者和受邀成员开放</p>
      </section>
      <section className="login-panel">
        <div className="login-panel-inner">
          {mode !== "password" && (
            <button
              className="text-button"
              onClick={() => {
                setReveal(false);
                setMode("password");
              }}
            >
              <ArrowLeft size={15} />
              返回登录
            </button>
          )}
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
                  : mode === "email"
                    ? "我们会向你的邮箱发送一次性验证码。"
                    : invited
                      ? "请使用收到邀请的邮箱登录。"
                      : "登录海月通行证，进入个人空间。"}
          </p>
          {callbackError && mode === "password" && (
            <p className="notice error" role="alert">
              {callbackError === "cancelled"
                ? "已取消授权，可选择其他登录方式。"
                : "登录未完成，请重试或使用邮箱验证码。"}
            </p>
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
              <div className="password-field">
                <label htmlFor="password">密码</label>
                <input
                  id="password"
                  type={reveal ? "text" : "password"}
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
                <button
                  className="icon-button reveal"
                  type="button"
                  aria-label={reveal ? "隐藏密码" : "显示密码"}
                  onClick={() => setReveal(!reveal)}
                >
                  {reveal ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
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
            </button>
          )}
          {invited && mode !== "signup" && (
            <p className="login-invite">
              第一次来？
              <button
                className="text-button"
                onClick={() => {
                  setReveal(false);
                  setMode("signup");
                }}
              >
                使用邀请创建账号
              </button>
            </p>
          )}
          {mode === "password" && (
            <ProviderOptions enabled={providers} next={next} />
          )}
        </div>
      </section>
    </main>
  );
}
