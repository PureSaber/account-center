import Link from "next/link";
import { KeyRound, Mail, Monitor, Smartphone } from "lucide-react";
import { otherSessionsAction } from "@/app/actions";
import type { LoginProvider } from "@/lib/providers";
import type { DeviceSession } from "@/lib/types";
import { ActionForm } from "./forms";
import { ProviderOptions } from "./provider-options";

export type SignInDetails = {
  linked: string[];
  verified: boolean;
  providers: LoginProvider[] | null;
  feedback: { error?: string; linked?: string };
};

function Device({ session }: { session: DeviceSession }) {
  const agent = session.user_agent ?? "";
  const Icon = /Android|iPhone|Mobile/.test(agent) ? Smartphone : Monitor;
  const browser = /Edg/.test(agent)
    ? "Microsoft Edge"
    : /Chrome|CriOS/.test(agent)
      ? "Chrome"
      : /Firefox|FxiOS/.test(agent)
        ? "Firefox"
        : /Safari/.test(agent)
          ? "Safari"
          : "浏览器会话";
  const time = new Intl.DateTimeFormat("zh-CN", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Shanghai",
  }).format(new Date(session.refreshed_at || session.created_at));
  return (
    <div className="device-row">
      <Icon size={20} />
      <div>
        <strong>{browser}</strong>
        <p>
          {time} {session.refreshed_at ? "更新" : "登录"}
        </p>
      </div>
      <span
        className={`pill ${session.current && !session.revoked ? "green" : ""}`}
      >
        {session.revoked
          ? "访问已撤销"
          : session.current
            ? "当前设备"
            : "其他设备"}
      </span>
    </div>
  );
}

export function Security({
  email,
  sessions,
  linked,
  providers,
  verified,
  feedback,
}: SignInDetails & {
  email: string;
  sessions: DeviceSession[];
}) {
  const devices = sessions.toSorted(
    (first, second) => Number(second.current) - Number(first.current),
  );
  return (
    <div className="settings-grid security-grid">
      <section className="panel">
        <h2>
          <KeyRound size={20} />
          登录方式
        </h2>
        <div className="provider-row">
          <span className="provider-icon">
            <Mail size={20} />
          </span>
          <div>
            <strong>邮箱 · {verified ? "已验证" : "未验证"}</strong>
            <p>{email}</p>
          </div>
          <Link className="text-button" href="/password">
            修改密码
          </Link>
        </div>
        <h3>第三方账号</h3>
        <ProviderOptions
          enabled={providers}
          linked={linked}
          feedback={feedback}
        />
      </section>
      <section className="panel">
        <h2>
          <Monitor size={20} />
          登录设备
        </h2>
        <p className="muted">按北京时间显示最近的会话。</p>
        {devices.map((session) => (
          <Device key={session.id} session={session} />
        ))}
        {!devices.length && <p className="muted">暂无设备记录。</p>}
        {devices.some((session) => !session.current && !session.revoked) && (
          <ActionForm
            action={otherSessionsAction}
            submit="退出其他设备"
            buttonClass="button secondary"
          />
        )}
      </section>
    </div>
  );
}
