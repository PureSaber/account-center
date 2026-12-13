import Link from "next/link";
import { useActionState, useState } from "react";
import { Blocks, KeyRound, Mail, Monitor, Smartphone } from "lucide-react";
import { otherSessionsAction } from "@/app/actions";
import { disconnectAction } from "@/app/security-actions";
import type { LinkedAccount, LoginProvider } from "@/lib/providers";
import { scopeDescription, type AppGrant } from "@/lib/oauth";
import type { ActionState, DeviceSession } from "@/lib/types";
import { ActionForm } from "./forms";
import { Modal } from "./modal";
import { ProviderOptions } from "./provider-options";

export type SignInDetails = {
  linked: LinkedAccount[];
  grants: AppGrant[] | null;
  verified: boolean;
  providers: LoginProvider[] | null;
  feedback: { error?: string; linked?: string };
};

type Confirmation =
  | { operation: "unlink"; account: LinkedAccount; title: string }
  | { operation: "revoke"; grant: AppGrant };

function ConfirmDisconnect({
  accountId,
  choice,
  close,
}: {
  accountId: string;
  choice: Confirmation;
  close: (message?: string) => void;
}) {
  const [state, action, pending] = useActionState(
    async (_: ActionState, form: FormData) => {
      const result = await disconnectAction(form);
      if (result.success) close(result.success);
      return result;
    },
    {},
  );
  const unlink = choice.operation === "unlink";
  return (
    <Modal
      title={
        unlink
          ? `解绑 ${choice.title} 账号？`
          : `撤销「${choice.grant.name}」的授权？`
      }
      subtitle={
        unlink
          ? `解绑 ${choice.account.label} 后，请使用其他方式登录海月通行证。`
          : "此应用的登录会话将失效，下次登录时需要重新授权。"
      }
      busy={pending}
      onClose={() => close()}
    >
      <form action={action} className="stack">
        <input type="hidden" name="account" value={accountId} />
        <input type="hidden" name="operation" value={choice.operation} />
        <input
          type="hidden"
          name="id"
          value={unlink ? choice.account.id : choice.grant.clientId}
        />
        {!unlink && (
          <input
            type="hidden"
            name="grantedAt"
            value={choice.grant.grantedAt}
          />
        )}
        {state.error && (
          <p role="alert" className="notice error">
            {state.error}
          </p>
        )}
        <div className="confirm-buttons">
          <button
            className="button secondary"
            type="button"
            disabled={pending}
            onClick={() => close()}
          >
            取消
          </button>
          <button className="button danger" type="submit" disabled={pending}>
            {pending ? "正在处理…" : unlink ? "确认解绑" : "确认撤销"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function AuthorizedApps({
  grants,
  onRevoke,
}: {
  grants: AppGrant[] | null;
  onRevoke: (grant: AppGrant) => void;
}) {
  return (
    <section className="panel grants-panel" aria-labelledby="grants-title">
      <h2 id="grants-title">
        <Blocks size={20} />
        已授权应用
      </h2>
      {!grants ? (
        <p className="notice error" role="alert">
          暂时无法读取授权记录，请刷新重试。
        </p>
      ) : !grants.length ? (
        <p className="muted">暂无已授权应用。</p>
      ) : (
        grants.map((grant) => (
          <div className="grant-row" key={grant.clientId}>
            <div className="grant-heading">
              <div>
                <strong>{grant.name}</strong>
                <p className="muted">{grant.host || grant.clientId}</p>
              </div>
              <button
                className="text-button destructive"
                aria-label={`撤销授权 ${grant.name}`}
                onClick={() => onRevoke(grant)}
              >
                撤销授权
              </button>
            </div>
            <ul>
              {grant.scopes.map((scope) => (
                <li key={scope}>{scopeDescription(scope)}</li>
              ))}
            </ul>
            <small>
              授权于{" "}
              <time dateTime={grant.grantedAt}>
                {new Date(grant.grantedAt).toLocaleDateString("zh-CN", {
                  timeZone: "Asia/Shanghai",
                })}
              </time>
            </small>
          </div>
        ))
      )}
    </section>
  );
}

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
  accountId,
  email,
  sessions,
  linked,
  grants,
  providers,
  verified,
  feedback,
}: SignInDetails & {
  accountId: string;
  email: string;
  sessions: DeviceSession[];
}) {
  const [choice, setChoice] = useState<Confirmation | null>(null);
  const [message, setMessage] = useState("");
  const devices = sessions.toSorted(
    (first, second) => Number(second.current) - Number(first.current),
  );
  return (
    <div className="settings-grid security-grid">
      <div className="stack">
        {message && (
          <p className="notice success" role="status">
            {message}
          </p>
        )}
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
            feedback={message ? undefined : feedback}
            onUnlink={(account, title) =>
              setChoice({ operation: "unlink", account, title })
            }
          />
        </section>
        <AuthorizedApps
          grants={grants}
          onRevoke={(grant) => setChoice({ operation: "revoke", grant })}
        />
      </div>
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
      {choice && (
        <ConfirmDisconnect
          accountId={accountId}
          choice={choice}
          close={(success) => {
            if (success) setMessage(success);
            setChoice(null);
          }}
        />
      )}
    </div>
  );
}
