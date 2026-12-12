# 账号中心架构

```mermaid
flowchart TD
    user[所有者与受邀用户] --> center[海月通行证 Next.js]
    center --> auth[现有learnpath Supabase Auth]
    center --> rpc[ac_*权限RPC与RLS]
    auth --> consent[账号中心 /oauth/consent]
    consent --> learn[LearnPath SPA公共OAuth客户端]
    consent --> blog[博客 服务端OAuth客户端]
    learn --> data[现有路线数据与业务权限]
    blog --> local[博客SQLite/Turso与业务权限]
```

## 身份与权限

稳定身份为Supabase用户UUID，沿用现有账号。平台成员与应用角色保存在`ac_members`及`ac_app_grants`；展示名称由成员自己修改。邀请按规范化邮箱绑定，只有已验证邮箱能接受。

邀请令牌由服务端生成，数据库只保存SHA-256哈希。链接进入账号中心后写入HttpOnly Cookie并跳转到无令牌的`/join`；接受操作在数据库事务中锁定邀请，确认有效期、邮箱、账号状态和应用状态后写入权限，再标记已接受。

所有写操作使用当前用户的Supabase会话调用权限RPC。账号中心不持有service_role密钥；管理RPC检查数据库中的平台所有者角色。内部权限函数在非公开API的`ac_private` schema中，并固定空search_path。

## 跨应用会话

账号中心使用原生Supabase Cookie会话。应用通过标准OIDC授权码与PKCE流程，令牌由Supabase签发。授权页面始终检查应用访问权，包括用户以前已经同意过的快速返回分支。

SPA由oidc-client-ts负责协议、state/nonce、刷新和会话事件；向Supabase数据API传递其access token。博客由openid-client负责协议校验，令牌使用应用独有的密钥加密后保存在数据库，HttpOnly Cookie保存随机会话标识。OAuth令牌通过OIDC库刷新。

## 撤销范围

成员停用立即使`ac_has_app`/`ac_app_role`拒绝访问。所有者撤销成员会话时记录现有session_id；同一会话刷新令牌不会绕开这一限制。该操作不直接修改Supabase托管的Auth表，也不退出用户上游Google/GitHub账号。

门户授权只覆盖接入并执行权限检查的应用；未改造的旧应用继续按原有规则运行。接入LearnPath时需在原有所有者RLS上增加应用准入检查，保留明确公开分享的读取规则。
