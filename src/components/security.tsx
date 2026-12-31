import Link from "next/link";
import { useActionState, useState } from "react";
import { Blocks, KeyRound, Mail, Monitor, Smartphone } from "lucide-react";
import { otherSessionsAction } from "@/app/actions";
import { changeEmailAction, disconnectAction } from "@/app/security-actions";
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
  pendingEmail?: string;
  emailIssue?: boolean;
  providers: LoginProvider[] | null;
  feedback: { error?: string; linked?: string };
};

type Confirmation =
  | { operation: "unlink"; account: LinkedAccount; title: string }
  | { operation: "revoke"; grant: AppGrant };

function ChangeEmail({
  accountId,
  email,
  pendingEmail,
  close,
}: {
  accountId: string;
  email: string;
  pendingEmail?: string;
  close: (message?: string) => void;
}) {
  const [address, setAddress] = useState(pendingEmail ?? "");
  const [state, action, pending] = useActionState(
    async (_: { attempted: string; error?: string }, form: FormData) => {
      const result = await changeEmailAction(form);
      if (result.success) close(result.success);
      return { attempted: String(form.get("email")), error: result.error };
    },
    { attempted: "", error: undefined },
  );
  return (
    <Modal
      title="更换主邮箱"
      subtitle="请在当前浏览器中分别打开新旧邮箱收到的确认链接。更换后，账号和应用权限保持不变。"
      busy={pending}
      onClose={() => close()}
    >
      <form action={action} className="stack">
        <input type="hidden" name="account" value={accountId} />
        <input type="hidden" name="current" value={email} />
        <div>
          <strong>当前主邮箱</strong>
          <p>{email}</p>
        </div>
        <label>
          新主邮箱
          <input
            type="email"
            name="email"
            autoComplete="off"
            autoFocus
            required
            maxLength={254}
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            disabled={pending}
            placeholder="you@example.com"
          />
        </label>
        {state.error && state.attempted === address && (
          <p role="alert" className="notice error">
            {state.error}
          </p>
        )}
        <button className="button primary" type="submit" disabled={pending}>
          {pending
            ? "正在发送…"
            : pendingEmail && address === pendingEmail
              ? "重新发送确认邮件"
              : "发送确认邮件"}
        </button>
      </form>
    </Modal>
  );
}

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
  pendingEmail,
  emailIssue,
  feedback,
}: SignInDetails & {
  accountId: string;
  email: string;
  sessions: DeviceSession[];
}) {
  const [editingEmail, setEditingEmail] = useState(false);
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
              <strong>主邮箱 · {verified ? "已验证" : "未验证"}</strong>
              <p>{email}</p>
              <p>用于接收登录验证码和重置密码邮件。</p>
              <div className="email-actions">
                <button
                  type="button"
                  className="text-button"
                  onClick={() => setEditingEmail(true)}
                >
                  {pendingEmail ? "修改或重发" : "更换主邮箱"}
                </button>
                <Link className="text-button" href="/password">
                  修改密码
                </Link>
              </div>
            </div>
          </div>
          {emailIssue && !message && (
            <p role="alert" className="notice error">
              请核对当前主邮箱。如果仍待确认，请重新发送确认邮件。
            </p>
          )}
          {pendingEmail && (
            <div className="email-progress" role="status">
              <strong>待确认 · {pendingEmail}</strong>
              <p>
                请在发起更换的浏览器中打开新旧邮箱的确认链接。确认完成前，请继续用原主邮箱登录。
              </p>
              <a className="text-button" href="/?view=security">
                刷新状态
              </a>
            </div>
          )}
          {editingEmail && (
            <ChangeEmail
              accountId={accountId}
              email={email}
              pendingEmail={pendingEmail}
              close={(success) => {
                if (success) setMessage(success);
                setEditingEmail(false);
              }}
            />
          )}
          <h3>第三方账号</h3>
          <p className="muted">绑定后，可在登录页选择对应平台进入同一账号。</p>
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
