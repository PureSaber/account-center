"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  Clock3,
  Fingerprint,
  GitBranch,
  Grid2X2,
  KeyRound,
  Link2,
  LogOut,
  Mail,
  Monitor,
  Plus,
  Route,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  UserRound,
  Users,
  X,
} from "lucide-react";
import type { User } from "@supabase/supabase-js";
import type { CenterApp, Dashboard, Member } from "@/lib/types";
import {
  adminAction,
  applicationAction,
  invitationAction,
  otherSessionsAction,
  profileAction,
  providerAction,
  signoutAction,
} from "@/app/actions";
import { ActionForm } from "./forms";

const views = ["apps", "profile", "security", "members", "settings"] as const;
type View = (typeof views)[number];
const headings: Record<View, [string, string]> = {
  apps: ["我的应用", "熟悉的应用，共同的起点。继续你正在做的事。"],
  profile: ["个人资料", "保持一致的身份，让每个应用都认识你。"],
  security: ["登录与安全", "管理登录方式，了解账号正在何处使用。"],
  members: ["成员与邀请", "把合适的应用，分享给合适的人。"],
  settings: ["应用管理", "连接你的产品，为它们设置共同的账号入口。"],
};
const date = (value: string) =>
  new Intl.DateTimeFormat("zh-CN", {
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
  user,
  providers,
  initialView,
}: {
  data: Dashboard;
  user: User;
  providers: string[];
  initialView: string;
}) {
  const router = useRouter();
  const member = data.member!;
  const owner = member.role === "owner";
  const [view, setView] = useState<View>(
    views.includes(initialView as View) &&
      (owner || !["members", "settings"].includes(initialView))
      ? (initialView as View)
      : "apps",
  );
  const [search, setSearch] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [appEditor, setAppEditor] = useState<CenterApp | "new" | null>(null);
  const [memberEditorId, setMemberEditorId] = useState<string | null>(null);
  const memberEditor =
    data.members.find((person) => person.user_id === memberEditorId) || null;
  const [menuOpen, setMenuOpen] = useState(false);
  const [title, description] = headings[view];
  const name = member.display_name || member.email.split("@")[0];
  const nav = (target: View) => {
    setView(target);
    setSearch("");
    router.replace(`/?view=${target}`, { scroll: false });
  };
  const apps = data.apps.filter((app) =>
    `${app.name} ${app.description}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  return (
    <div className="workspace">
      <aside className="sidebar">
        <Link className="brand" href="/">
          <span className="brand-mark">
            k<span>·</span>
          </span>
          <span>
            海月通行证<small>KURAGE ID</small>
          </span>
        </Link>
        <div className="workspace-picker">
          <span className="workspace-symbol">海</span>
          <span>
            海月的应用空间<small>PRIVATE WORKSPACE</small>
          </span>
          <ChevronDown size={15} />
        </div>
        <p className="nav-caption">个人空间</p>
        <nav aria-label="主导航">
          {(
            [
              ["apps", Grid2X2, "我的应用"],
              ["profile", UserRound, "个人资料"],
              ["security", ShieldCheck, "登录与安全"],
            ] as const
          ).map(([id, Icon, label]) => (
            <button
              key={id}
              onClick={() => nav(id)}
              className={view === id ? "selected" : ""}
            >
              <Icon size={18} />
              {label}
              {id === "apps" && <small>{data.apps.length}</small>}
            </button>
          ))}
          {owner && (
            <>
              <p className="nav-caption">空间管理</p>
              <button
                className={view === "members" ? "selected" : ""}
                onClick={() => nav("members")}
              >
                <Users size={18} />
                成员与邀请
              </button>
              <button
                className={view === "settings" ? "selected" : ""}
                onClick={() => nav("settings")}
              >
                <Settings2 size={18} />
                应用管理
              </button>
            </>
          )}
        </nav>
        <div className="sidebar-bottom">
          <div className="connected-note">
            <span className="status-dot" />
            <span>
              一个账号，自然相连<small>PRIVATE ACCOUNT CENTER</small>
            </span>
          </div>
          <div className="sidebar-user">
            <span className="avatar small">{name.slice(0, 1)}</span>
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
                <LogOut size={17} />
              </button>
            </form>
          </div>
        </div>
      </aside>
      <div className="workspace-main">
        <header className="topbar">
          <div className="breadcrumbs">
            个人空间<span>/</span>
            <strong>{title}</strong>
          </div>
          <div className="topbar-actions">
            <span className="private-label">
              <ShieldCheck size={14} />
              私人空间
            </span>
            <div className="account-menu">
              <button
                className="avatar small"
                aria-label="账号菜单"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen(!menuOpen)}
              >
                {name.slice(0, 1)}
              </button>
              {menuOpen && (
                <div className="dropdown">
                  <strong>{name}</strong>
                  <small>{member.email}</small>
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      nav("profile");
                    }}
                  >
                    个人资料
                  </button>
                  <form action={signoutAction}>
                    <button>切换账号</button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="main-content">
          <div className="page-heading">
            <div>
              <p className="eyebrow">
                {view === "apps"
                  ? "YOUR EVERYDAY, CONNECTED"
                  : "YOUR IDENTITY, YOUR CONTROL"}
              </p>
              <h1>
                {title}
                <span>。</span>
              </h1>
              <p className="muted">{description}</p>
            </div>
            {view === "apps" && owner && (
              <button
                className="button secondary"
                onClick={() => nav("settings")}
              >
                <Plus size={16} />
                管理应用
              </button>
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
              <section className="welcome-banner">
                <div className="welcome-copy">
                  <span className="pill light">
                    <Sparkles size={13} />
                    属于你的数字小天地
                  </span>
                  <h2>
                    你好，{name}。<br />
                    <span>从喜欢的事情开始。</span>
                  </h2>
                  <p>
                    每一个应用，都延续同一个你。
                    <br />
                    你的路线、记录与进度，在各自的空间好好保存。
                  </p>
                  <button
                    className="banner-link"
                    onClick={() => nav("profile")}
                  >
                    查看我的通行证
                    <ArrowUpRight size={16} />
                  </button>
                </div>
                <div className="banner-art" aria-hidden="true">
                  <div className="art-ring" />
                  <div className="art-ring second" />
                  <span className="floating-card card-book">
                    <BookOpen size={34} />
                    <i />
                    <i />
                  </span>
                  <span className="floating-card card-route">
                    <Route size={38} />
                    <small>KEEP EXPLORING</small>
                  </span>
                  <span className="art-spark">✦</span>
                  <span className="art-plus">＋</span>
                </div>
              </section>
              <div className="section-toolbar">
                <div>
                  <h2>
                    为你连接的应用{" "}
                    <span className="count-badge">{data.apps.length}</span>
                  </h2>
                  <p>只有获准使用的应用会出现在这里。</p>
                </div>
                <label className="search">
                  <Search size={16} />
                  <input
                    aria-label="搜索应用"
                    placeholder="搜索应用"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                  />
                </label>
              </div>
              <section className="app-grid" aria-label="应用列表">
                {apps.map((app) => (
                  <article className={`app-card ${app.color}`} key={app.id}>
                    <div className="app-card-top">
                      <AppIcon app={app} />
                      <span
                        className={`pill ${app.url && app.oauth_client_id && app.oauth_redirect_uri && app.active ? "green" : ""}`}
                      >
                        {!app.active
                          ? "已停用"
                          : app.url &&
                              app.oauth_client_id &&
                              app.oauth_redirect_uri
                            ? "已连接"
                            : "待完成接入"}
                      </span>
                    </div>
                    <div>
                      <span className="app-type">
                        {app.id === "learnpath"
                          ? "LEARNING & GROWTH"
                          : app.id === "blog"
                            ? "LIFE & STORIES"
                            : "YOUR APPLICATION"}
                      </span>
                      <h3>{app.name}</h3>
                      <p>{app.description}</p>
                    </div>
                    <div className="app-card-footer">
                      <span>
                        <Check size={13} />
                        {roleLabel(app.app_role)}
                      </span>
                      {app.url &&
                      app.oauth_client_id &&
                      app.oauth_redirect_uri &&
                      app.active ? (
                        <a href={`/launch/${app.id}`}>
                          进入应用
                          <ArrowUpRight size={17} />
                        </a>
                      ) : owner ? (
                        <button
                          onClick={() => {
                            nav("settings");
                            setAppEditor(app);
                          }}
                        >
                          完成接入
                          <ArrowUpRight size={17} />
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
                    <h3>
                      {search ? "没有找到这个应用" : "新的应用，即将相遇"}
                    </h3>
                    <p>
                      {search
                        ? "试试其他名称。"
                        : "所有者授予访问权限后，应用会显示在这里。"}
                    </p>
                  </div>
                )}
              </section>
              <section className="bottom-grid">
                <div className="panel identity-card">
                  <div className="panel-heading">
                    <Fingerprint size={20} />
                    <h3>你的数字通行证</h3>
                    <button
                      className="text-button"
                      onClick={() => nav("security")}
                    >
                      管理
                      <ArrowUpRight size={14} />
                    </button>
                  </div>
                  <p>让每个空间都认识你，保持一致的登录身份。</p>
                  <div className="identity-email">
                    <span className="mail-icon">
                      <Mail size={17} />
                    </span>
                    <span>
                      {member.email}
                      <small>邮箱身份已验证</small>
                    </span>
                    <ShieldCheck size={18} />
                  </div>
                </div>
                <div className="panel quick-card">
                  <span className="eyebrow">A LITTLE MORE CONNECTED</span>
                  <h3>
                    属于你的空间，
                    <br />
                    也可以邀请朋友同行。
                  </h3>
                  <p>
                    {owner
                      ? "选择应用，发送邀请。每个人保留自己的账号和数据。"
                      : "这里的访问权限由空间所有者管理。"}
                  </p>
                  {owner && (
                    <button
                      className="text-button"
                      onClick={() => {
                        nav("members");
                        setInviteOpen(true);
                      }}
                    >
                      邀请一位朋友
                      <ArrowUpRight size={15} />
                    </button>
                  )}
                </div>
              </section>
            </>
          )}
          {view === "profile" && (
            <div className="settings-grid">
              <section className="panel">
                <div className="profile-heading">
                  <span className="avatar large">{name.slice(0, 1)}</span>
                  <div>
                    <h2>{name}</h2>
                    <span className="pill green">{roleLabel(member.role)}</span>
                  </div>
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
                  <p className="field-help">
                    应用通过固定用户ID识别你，修改昵称不会改变数据归属。
                  </p>
                </ActionForm>
              </section>
              <section className="panel muted-panel">
                <span className="eyebrow">YOUR IDENTITY</span>
                <h3>同一个你，连接每个应用。</h3>
                <p>登录方式可以不同，账号身份保持一致。</p>
                <label>
                  用户ID<code className="user-id">{member.user_id}</code>
                </label>
                <p>加入空间：{date(member.created_at)}</p>
              </section>
            </div>
          )}
          {view === "security" && (
            <div className="stack section-stack">
              <section className="panel">
                <div className="panel-heading">
                  <KeyRound size={20} />
                  <h2>登录方式</h2>
                </div>
                <p className="muted">
                  把新的登录方式绑定到当前账号，继续使用原来的应用与数据。
                </p>
                <div className="provider-row">
                  <span className="provider-icon">
                    <Mail size={20} />
                  </span>
                  <div>
                    <strong>邮箱</strong>
                    <p>{member.email}</p>
                  </div>
                  <span className="pill green">已绑定</span>
                </div>
                {["google", "github"].map((provider) => {
                  const linked = user.identities?.some(
                    (identity) => identity.provider === provider,
                  );
                  return (
                    <div className="provider-row" key={provider}>
                      <span className="provider-icon">
                        {provider === "github" ? (
                          <GitBranch size={21} />
                        ) : (
                          <span className="google-mark">G</span>
                        )}
                      </span>
                      <div>
                        <strong>
                          {provider === "google" ? "Google" : "GitHub"}
                        </strong>
                        <p>
                          {linked
                            ? "已关联到当前账号"
                            : providers.includes(provider)
                              ? "绑定后可使用此方式登录"
                              : "尚未在Supabase启用"}
                        </p>
                      </div>
                      {linked ? (
                        <span className="pill green">已绑定</span>
                      ) : providers.includes(provider) ? (
                        <form action={providerAction}>
                          <input
                            type="hidden"
                            name="provider"
                            value={provider}
                          />
                          <input type="hidden" name="link" value="true" />
                          <input
                            type="hidden"
                            name="next"
                            value="/?view=security"
                          />
                          <button className="button secondary">
                            绑定账号
                            <Link2 size={14} />
                          </button>
                        </form>
                      ) : (
                        <span className="pill">未启用</span>
                      )}
                    </div>
                  );
                })}
                <Link className="text-button" href="/password">
                  修改密码
                  <ArrowUpRight size={15} />
                </Link>
              </section>
              <section className="panel">
                <div className="panel-heading">
                  <Monitor size={20} />
                  <h2>登录设备</h2>
                </div>
                <p className="muted">
                  这里只管理应用账号会话，不会退出你的Google或GitHub账号。
                </p>
                {data.sessions.map((session) => (
                  <div className="device-row" key={session.id}>
                    <Monitor size={21} />
                    <div>
                      <strong>
                        {session.user_agent?.includes("Edg")
                          ? "Microsoft Edge"
                          : session.user_agent?.includes("Chrome")
                            ? "Chrome"
                            : session.user_agent?.includes("Firefox")
                              ? "Firefox"
                              : "浏览器会话"}
                      </strong>
                      <p>
                        {date(session.created_at)}登录
                        {session.refreshed_at
                          ? ` · ${date(session.refreshed_at)}更新`
                          : ""}
                      </p>
                    </div>
                    <span className={`pill ${session.current ? "green" : ""}`}>
                      {session.revoked
                        ? "访问已撤销"
                        : session.current
                          ? "当前设备"
                          : "其他设备"}
                    </span>
                  </div>
                ))}
                <ActionForm
                  action={otherSessionsAction}
                  submit="退出其他设备"
                  buttonClass="button secondary"
                />
              </section>
            </div>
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
                  <span>权限按应用分配</span>
                  <strong className="summary-text">各自独立，各得其所</strong>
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
                                onClick={() =>
                                  setMemberEditorId(person.user_id)
                                }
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
                            : new Date(invite.expires_at).getTime() <=
                                Date.now()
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
                  <h2>连接应用，保留各自的数据。</h2>
                  <p>
                    每个应用登记自己的访问地址和OAuth Client
                    ID。登录共用身份，业务权限由应用继续校验。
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
                        : app.url &&
                            app.oauth_client_id &&
                            app.oauth_redirect_uri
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
          <footer className="page-footer">
            <span>
              KURAGE ID<span className="footer-dot">·</span>
              一个账号，属于你的空间
            </span>
            <span>
              <ShieldCheck size={13} />
              身份相连，数据各自保存
            </span>
          </footer>
        </main>
      </div>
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
                pattern="[a-z][a-z0-9-]{1,39}"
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
  return (
    <div
      className="modal-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onKeyDown={(event) => {
          if (event.key === "Escape") onClose();
        }}
      >
        <button
          className="modal-close icon-button"
          aria-label="关闭弹窗"
          onClick={onClose}
        >
          <X size={20} />
        </button>
        <span className="eyebrow">KURAGE WORKSPACE</span>
        <h2>{title}</h2>
        <p className="muted">{subtitle}</p>
        {children}
      </section>
    </div>
  );
}
