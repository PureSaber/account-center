"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronRight,
  Clock3,
  Grid2X2,
  Link2,
  LogOut,
  Mail,
  Monitor,
  Plus,
  Route,
  Search,
  Settings2,
  ShieldCheck,
  UserRound,
  Users,
  X,
} from "lucide-react";
import type { CenterApp, Dashboard } from "@/lib/types";
import {
  adminAction,
  applicationAction,
  invitationAction,
  profileAction,
  signoutAction,
} from "@/app/actions";
import { ActionForm, CopyButton } from "./forms";
import { Brand } from "./brand";
import { Security, type SignInDetails } from "./security";

const pages = [
  ["apps", Grid2X2, "我的应用"],
  ["profile", UserRound, "个人资料"],
  ["security", ShieldCheck, "登录与安全"],
  ["members", Users, "成员与邀请"],
  ["settings", Settings2, "应用管理"],
] as const;
type View = (typeof pages)[number][0];

function connected(app: CenterApp) {
  return !!(
    app.active &&
    app.url &&
    app.oauth_client_id &&
    app.oauth_redirect_uri
  );
}

const date = (value: string) =>
  new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "Asia/Shanghai",
  }).format(new Date(value));

function AppIcon({
  app,
  size = 25,
}: {
  app: Pick<CenterApp, "id" | "color">;
  size?: number;
}) {
  return (
    <span className={`app-icon ${app.color}`}>
      {app.id === "learnpath" ? (
        <Route size={size} />
      ) : app.id === "blog" ? (
        <BookOpen size={size} />
      ) : (
        <Grid2X2 size={size} />
      )}
    </span>
  );
}
function roleLabel(role: string) {
  return role === "owner" ? "所有者" : role === "admin" ? "应用管理员" : "成员";
}

export function AccountShell({
  data,
  initialView,
  ...auth
}: SignInDetails & { data: Dashboard; initialView: string }) {
  const router = useRouter();
  const member = data.member!;
  const owner = member.role === "owner";
  const navigation = owner ? pages : pages.slice(0, 3);
  const [view, , title] =
    navigation.find(([id]) => initialView === id) ?? pages[0];
  const [search, setSearch] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [appEditor, setAppEditor] = useState<CenterApp | "new" | null>(null);
  const [memberEditorId, setMemberEditorId] = useState<string | null>(null);
  const memberEditor = data.members.find(
    (person) => person.user_id === memberEditorId,
  );
  const name = member.display_name || member.email.split("@")[0];
  const nav = (target: View) => {
    setSearch("");
    router.push(`/?view=${target}`);
  };
  const apps = data.apps.filter((app) =>
    `${app.name} ${app.description}`
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  const bindings = auth.linked.filter(
    (provider) => provider !== "email" && provider !== "phone",
  ).length;
  return (
    <div className="workspace">
      <aside className="sidebar">
        <Brand />
        <nav aria-label="主导航">
          {navigation.map(([id, Icon, label]) => (
            <button
              key={id}
              onClick={() => nav(id)}
              aria-current={view === id ? "page" : undefined}
            >
              <Icon size={19} />
              {label}
            </button>
          ))}
        </nav>
        <div className="sidebar-user">
          <span className="avatar">{name.slice(0, 1)}</span>
          <span>
            {name}
            <small>{roleLabel(member.role)}</small>
          </span>
          <form action={signoutAction}>
            <button
              className="icon-button"
              title="退出登录"
              aria-label="退出登录"
            >
              <LogOut size={18} />
            </button>
          </form>
        </div>
      </aside>
      <main className="main-content">
        {view === "apps" && (
          <section className="passport">
            <div className="passport-state">
              <span className="status-dot" />
              已登录<span aria-hidden="true">/</span>
              {roleLabel(member.role)}
            </div>
            <h2>你好，{name}</h2>
            <p>{member.email}</p>
            <button onClick={() => nav("profile")}>
              查看个人资料
              <ChevronRight size={15} />
            </button>
          </section>
        )}
        <div className="page-heading">
          <h1>
            {title}
            {view === "apps" && <span>。</span>}
          </h1>
          {view === "apps" && (
            <>
              <label className="search">
                <Search size={17} />
                <input
                  type="search"
                  aria-label="搜索应用"
                  placeholder="搜索应用"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>
              {owner && (
                <button
                  className="button secondary"
                  onClick={() => nav("settings")}
                >
                  <Settings2 size={16} />
                  管理应用
                </button>
              )}
            </>
          )}
          {view === "members" && (
            <button
              className="button primary"
              onClick={() => setInviteOpen(true)}
            >
              <Plus size={16} />
              邀请新成员
            </button>
          )}
          {view === "settings" && (
            <button
              className="button primary"
              onClick={() => setAppEditor("new")}
            >
              <Plus size={16} />
              连接新应用
            </button>
          )}
        </div>
        {view === "apps" && (
          <>
            <section className="app-grid" aria-label="应用列表">
              {apps.map((app) => (
                <article className="app-card" key={app.id}>
                  <div className="app-card-top">
                    <AppIcon app={app} />
                    <h3>{app.name}</h3>
                    <span className={`pill ${connected(app) ? "green" : ""}`}>
                      {!app.active
                        ? "已停用"
                        : connected(app)
                          ? "已连接"
                          : "待接入"}
                    </span>
                  </div>
                  <p>{app.description}</p>
                  <div className="app-card-footer">
                    <span>
                      <UserRound size={15} />
                      {roleLabel(app.app_role)}
                    </span>
                    {connected(app) && app.access ? (
                      <a href={`/launch/${app.id}`}>
                        进入应用
                        <ArrowUpRight size={17} />
                      </a>
                    ) : owner ? (
                      <button onClick={() => setAppEditor(app)}>
                        配置应用
                        <Settings2 size={16} />
                      </button>
                    ) : (
                      <span>等待所有者连接</span>
                    )}
                  </div>
                </article>
              ))}
              {!apps.length && (
                <div className="empty-state">
                  <Grid2X2 size={30} />
                  <h3>{search ? "没有找到这个应用" : "暂无应用"}</h3>
                  {search ? (
                    <button
                      className="text-button"
                      onClick={() => setSearch("")}
                    >
                      清空搜索
                    </button>
                  ) : (
                    <p>
                      {owner
                        ? "前往应用管理连接第一个应用。"
                        : "所有者授权后，应用会显示在这里。"}
                    </p>
                  )}
                </div>
              )}
            </section>
            <div className="section-heading">
              <h2>账号安全</h2>
              <button className="text-button" onClick={() => nav("security")}>
                管理安全设置
                <ArrowRight size={16} />
              </button>
            </div>
            <section className="security-overview panel">
              <div>
                <Mail />
                <span>
                  账号邮箱<strong>{auth.verified ? "已验证" : "未验证"}</strong>
                </span>
              </div>
              <div>
                <Link2 />
                <span>
                  第三方账号
                  <strong>
                    {bindings ? `已绑定 ${bindings} 个` : "未绑定"}
                  </strong>
                </span>
              </div>
              <div>
                <Monitor />
                <span>
                  登录设备
                  <strong>
                    {data.sessions.filter((session) => !session.revoked).length}{" "}
                    个会话
                  </strong>
                </span>
              </div>
            </section>
          </>
        )}
        {view === "profile" && (
          <div className="settings-grid">
            <section className="panel">
              <div className="profile-heading">
                <span className="avatar">{name.slice(0, 1)}</span>
                <h2>{name}</h2>
                <span className="pill">{roleLabel(member.role)}</span>
              </div>
              <ActionForm
                action={profileAction}
                className="stack"
                submit="保存个人资料"
              >
                <label>
                  显示名称
                  <input
                    name="display_name"
                    defaultValue={member.display_name}
                    maxLength={60}
                    required
                  />
                </label>
                <label>
                  账号邮箱
                  <input readOnly value={member.email} />
                </label>
              </ActionForm>
            </section>
            <section className="panel stack">
              <h2>
                <UserRound size={20} />
                账号信息
              </h2>
              <p className="muted">加入时间：{date(member.created_at)}</p>
              <div>
                用户 ID<code className="user-id">{member.user_id}</code>
              </div>
              <CopyButton value={member.user_id} label="复制用户 ID" />
              <form action={signoutAction}>
                <button className="text-button">
                  <LogOut size={16} />
                  切换账号
                </button>
              </form>
            </section>
          </div>
        )}
        {view === "security" && (
          <Security email={member.email} sessions={data.sessions} {...auth} />
        )}
        {view === "members" && owner && (
          <>
            <div className="summary-grid">
              <div>
                <Users size={20} />
                <span>空间成员</span>
                <strong>
                  {data.members.length}
                  <small>人</small>
                </strong>
              </div>
              <div>
                <Mail size={20} />
                <span>有效邀请</span>
                <strong>
                  {
                    data.invitations.filter(
                      (invite) =>
                        invite.status === "pending" &&
                        new Date(invite.expires_at).getTime() > Date.now(),
                    ).length
                  }
                  <small>份</small>
                </strong>
              </div>
              <div>
                <ShieldCheck size={20} />
                <span>可用应用</span>
                <strong>
                  {data.apps.filter(connected).length}
                  <small>个</small>
                </strong>
              </div>
            </div>
            <section className="panel">
              <div className="panel-heading">
                <h2>成员</h2>
                <span className="count-badge">{data.members.length}</span>
              </div>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>成员</th>
                      <th>身份</th>
                      <th>应用访问</th>
                      <th>状态</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {data.members.map((person) => (
                      <tr key={person.user_id}>
                        <td>
                          <div className="person">
                            <span className="avatar small">
                              {(person.display_name || person.email).slice(
                                0,
                                1,
                              )}
                            </span>
                            <span>
                              <strong>
                                {person.display_name ||
                                  person.email.split("@")[0]}
                              </strong>
                              <small>{person.email}</small>
                            </span>
                          </div>
                        </td>
                        <td>{roleLabel(person.role)}</td>
                        <td>
                          {person.role === "owner"
                            ? "全部应用"
                            : person.grants
                                .map(
                                  (grant) =>
                                    data.apps.find(
                                      (app) => app.id === grant.app_id,
                                    )?.name || grant.app_id,
                                )
                                .join("、") || "尚未授权"}
                        </td>
                        <td>
                          <span
                            className={`pill ${person.status === "active" ? "green" : ""}`}
                          >
                            {person.status === "active" ? "正常" : "已停用"}
                          </span>
                        </td>
                        <td>
                          {person.role !== "owner" && (
                            <button
                              className="text-button"
                              onClick={() => setMemberEditorId(person.user_id)}
                            >
                              管理
                              <ArrowUpRight size={14} />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
            <section className="panel">
              <div className="panel-heading">
                <h2>邀请记录</h2>
                <span className="muted">邀请有效期7天</span>
              </div>
              {data.invitations.length ? (
                data.invitations.map((invite) => (
                  <div className="invite-row" key={invite.id}>
                    <Mail size={19} />
                    <div>
                      <strong>{invite.email}</strong>
                      <p>
                        {invite.grants
                          .map(
                            (grant) =>
                              data.apps.find((app) => app.id === grant.app_id)
                                ?.name || grant.app_id,
                          )
                          .join("、")}{" "}
                        · {date(invite.expires_at)}到期
                      </p>
                    </div>
                    <span className="pill">
                      {invite.status === "accepted"
                        ? "已接受"
                        : invite.status === "revoked"
                          ? "已撤回"
                          : new Date(invite.expires_at).getTime() <= Date.now()
                            ? "已过期"
                            : "等待接受"}
                    </span>
                    {invite.status === "pending" && (
                      <ActionForm
                        action={adminAction}
                        submit="撤回"
                        buttonClass="text-button"
                        className="inline-action"
                      >
                        <input
                          type="hidden"
                          name="operation"
                          value="revoke-invitation"
                        />
                        <input type="hidden" name="id" value={invite.id} />
                      </ActionForm>
                    )}
                  </div>
                ))
              ) : (
                <div className="empty-state compact">
                  <Mail size={25} />
                  <h3>从第一份邀请开始</h3>
                  <p>为朋友选择应用，创建专属邀请链接。</p>
                </div>
              )}
            </section>
            <section className="panel">
              <div className="panel-heading">
                <Clock3 size={19} />
                <h2>最近的管理操作</h2>
              </div>
              {data.audit.length ? (
                data.audit.map((entry) => (
                  <div className="audit-row" key={entry.id}>
                    <span>{entry.action}</span>
                    <code>{entry.target}</code>
                    <small>{date(entry.created_at)}</small>
                  </div>
                ))
              ) : (
                <p className="muted">邀请和权限变更将在这里留存记录。</p>
              )}
            </section>
          </>
        )}
        {view === "settings" && owner && (
          <>
            <section className="panel connection-intro">
              <div className="icon-tile">
                <Link2 size={24} />
              </div>
              <div>
                <h2>应用接入</h2>
                <p>
                  先在 Supabase 登记 OAuth 客户端，再填写访问地址、客户端 ID
                  和回调地址。
                </p>
              </div>
            </section>
            <div className="stack section-stack">
              {data.apps.map((app) => (
                <section className="panel application-row" key={app.id}>
                  <AppIcon app={app} />
                  <div>
                    <h2>{app.name}</h2>
                    <p>{app.url || "尚未配置应用访问地址"}</p>
                    <code>
                      {app.oauth_client_id
                        ? `OAuth · ${app.oauth_client_id}`
                        : "尚未登记OAuth客户端"}
                    </code>
                  </div>
                  <span
                    className={`pill ${app.url && app.oauth_client_id && app.oauth_redirect_uri && app.active ? "green" : ""}`}
                  >
                    {!app.active
                      ? "已停用"
                      : app.url && app.oauth_client_id && app.oauth_redirect_uri
                        ? "已连接"
                        : "待接入"}
                  </span>
                  <button
                    className="button secondary"
                    onClick={() => setAppEditor(app)}
                  >
                    配置应用
                    <Settings2 size={14} />
                  </button>
                </section>
              ))}
            </div>
          </>
        )}
      </main>
      {inviteOpen && (
        <Modal
          title="邀请一位朋友"
          subtitle="选择应用和角色，创建仅供受邀邮箱接受的链接。"
          onClose={() => setInviteOpen(false)}
        >
          <ActionForm
            action={invitationAction}
            className="stack"
            submit="创建邀请链接"
          >
            <label>
              受邀邮箱
              <input
                type="email"
                name="email"
                placeholder="friend@example.com"
                required
              />
            </label>
            <label>可访问的应用</label>
            {data.apps
              .filter((app) => app.active)
              .map((app) => (
                <div className="grant-option" key={app.id}>
                  <label>
                    <input type="checkbox" name="apps" value={app.id} />
                    {app.name}
                  </label>
                  <select
                    aria-label={`${app.name}邀请角色`}
                    name={`role_${app.id}`}
                    defaultValue="member"
                  >
                    <option value="member">普通成员</option>
                    <option value="admin">应用管理员</option>
                  </select>
                </div>
              ))}
            <p className="field-help">
              链接有效期7天。创建后由你复制分享，不会自动发送邮件。
            </p>
          </ActionForm>
        </Modal>
      )}
      {appEditor && (
        <Modal
          title={appEditor === "new" ? "连接新应用" : `配置${appEditor.name}`}
          subtitle="OAuth客户端在Supabase控制台登记，此处关联对应应用。"
          onClose={() => setAppEditor(null)}
        >
          <ActionForm
            key={appEditor === "new" ? "new" : appEditor.id}
            action={applicationAction}
            className="stack"
            submit="保存应用配置"
          >
            <label>
              应用标识
              <input
                name="id"
                required
                pattern="[a-z][a-z0-9\\-]{1,39}"
                readOnly={appEditor !== "new"}
                defaultValue={appEditor === "new" ? "" : appEditor.id}
                placeholder="my-app"
              />
            </label>
            <label>
              应用名称
              <input
                name="name"
                required
                maxLength={60}
                defaultValue={appEditor === "new" ? "" : appEditor.name}
              />
            </label>
            <label>
              应用简介
              <input
                name="description"
                maxLength={200}
                defaultValue={appEditor === "new" ? "" : appEditor.description}
              />
            </label>
            <label>
              应用访问地址
              <input
                name="url"
                type="url"
                placeholder="https://app.example.com"
                defaultValue={appEditor === "new" ? "" : appEditor.url || ""}
              />
            </label>
            <label>
              OAuth Client ID
              <input
                name="oauth_client_id"
                defaultValue={
                  appEditor === "new" ? "" : appEditor.oauth_client_id || ""
                }
              />
            </label>
            <label>
              OAuth回调地址
              <input
                name="oauth_redirect_uri"
                type="url"
                placeholder="https://app.example.com/auth/callback"
                defaultValue={
                  appEditor === "new" ? "" : appEditor.oauth_redirect_uri || ""
                }
              />
            </label>
            <label className="checkbox-label">
              <input
                type="checkbox"
                name="active"
                defaultChecked={appEditor === "new" || appEditor.active}
              />
              启用这个应用
            </label>
          </ActionForm>
        </Modal>
      )}
      {memberEditor && (
        <Modal
          title={`管理${memberEditor.display_name || memberEditor.email}`}
          subtitle="访问权限按应用设置，立即作用于接入账号中心的应用。"
          onClose={() => setMemberEditorId(null)}
        >
          <div className="stack">
            {data.apps.map((app) => (
              <ActionForm
                key={`${app.id}-${memberEditor.grants.find((grant) => grant.app_id === app.id)?.role}`}
                action={adminAction}
                className="grant-option"
                submit="保存"
                buttonClass="button secondary"
              >
                <input type="hidden" name="operation" value="grant" />
                <input
                  type="hidden"
                  name="user_id"
                  value={memberEditor.user_id}
                />
                <input type="hidden" name="app_id" value={app.id} />
                <label>
                  {app.name}
                  <select
                    name="role"
                    defaultValue={
                      memberEditor.grants.find(
                        (grant) => grant.app_id === app.id,
                      )?.role || ""
                    }
                  >
                    <option value="">无访问权限</option>
                    <option value="member">普通成员</option>
                    <option value="admin">应用管理员</option>
                  </select>
                </label>
              </ActionForm>
            ))}
            <hr />
            <ActionForm
              action={adminAction}
              submit={
                memberEditor.status === "active"
                  ? "停用账号访问"
                  : "重新启用账号"
              }
              buttonClass="button secondary"
            >
              <input type="hidden" name="operation" value="member-status" />
              <input
                type="hidden"
                name="user_id"
                value={memberEditor.user_id}
              />
              <input
                type="hidden"
                name="status"
                value={
                  memberEditor.status === "active" ? "suspended" : "active"
                }
              />
            </ActionForm>
            <ActionForm
              action={adminAction}
              submit="撤销此成员现有会话的应用访问"
              buttonClass="text-button"
            >
              <input type="hidden" name="operation" value="revoke-sessions" />
              <input
                type="hidden"
                name="user_id"
                value={memberEditor.user_id}
              />
            </ActionForm>
          </div>
        </Modal>
      )}
    </div>
  );
}
function Modal({
  title,
  subtitle,
  children,
  onClose,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const element = dialog.current!;
    const trigger = document.activeElement;
    element.showModal();
    return () => {
      element.close();
      if (trigger instanceof HTMLElement) trigger.focus();
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      className="modal"
      aria-label={title}
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div>
        <button
          className="modal-close icon-button"
          aria-label="关闭弹窗"
          onClick={onClose}
        >
          <X size={20} />
        </button>
        <h2>{title}</h2>
        <p className="muted">{subtitle}</p>
        {children}
      </div>
    </dialog>
  );
}
