# 海月通行证 · Kurage ID

面向所有者与受邀用户的私人应用账号中心。Supabase提供身份认证，账号中心管理应用、邀请和访问权限，业务数据继续保存在各应用。

**海月通行证已上线，博客和 [LearnPath](https://learn.kurage.space/) 已接入。** 已在[海月通行证](https://id.kurage.space)验证邮箱验证码登录、GitHub 和 Google 绑定。从博客分别使用 GitHub 和 Google 重新登录后，均可正常访问[博客管理面板](https://kurage.space/admin)。详见[验收记录](docs/verification.md)。

## 当前实现

- 使用主邮箱和密码或邮箱验证码登录，可找回密码，也可在“登录与安全”更换主邮箱。按 Supabase 设置展示 Google、GitHub、Discord、GitLab，支持绑定和解绑。详见[认证功能拆解与配置](docs/auth-ui.md)。
- 在“登录与安全”查看已授权应用、授权日期与共享资料，按应用撤销授权。
- 我的应用、个人资料、登录设备、账号切换。
- 按邮箱发放邀请链接，支持7天有效期、撤回、一次性接受、按应用指定成员或管理员。
- 所有者管理应用、成员状态、应用角色，以及现有会话的应用访问。
- Supabase OAuth Server登录与授权页面，检查客户端、应用权限和登记的回调地址。
- 为SPA和服务端应用提供基于成熟OIDC库的接入模块，分别使用OAuth令牌刷新流程。

## 本机运行

需要Node.js 22以上。

```powershell
npm ci
Copy-Item .env.example .env.local
# 在.env.local填写Supabase URL、Publishable Key和账号中心网址
npm run dev
```

访问`http://127.0.0.1:3100`。请配置自己的Supabase项目；`.env.local`不会提交到Git，账号中心运行时不需要service_role密钥。

## Supabase部署

迁移位于`supabase/migrations/`，部署时按文件名顺序应用所有迁移。账号中心使用独立的`ac_*`表，特权实现位于`ac_private`，公开RPC只保留调用入口。

先在Supabase准备并验证自己的账号，再由项目管理者显式初始化所有者：

```sql
insert into public.ac_members(user_id,display_name,role)
values ('已有Supabase用户的UUID','显示名称','owner');
```

后续成员通过邀请加入。所有者身份来自数据库，用户可编辑的metadata不参与权限判断。

## 第三方登录（可选）

保留邮箱登录，按需在 Supabase Auth 的 **Sign In / Providers** 启用 GitHub 或 Google。已有成员先用原账号进入“登录与安全”绑定。登录页会根据配置显示按钮，设置缓存 60 秒，无需修改前端或重新部署。

按[第三方登录配置与验收](docs/auth-ui.md#开启第三方登录)登记回调地址并开启手动绑定。第三方登录的 Client Secret 只填入 Supabase 对应提供方的配置，仓库和前端环境变量均无需保存。

## 完成跨应用登录

1. 给账号中心部署HTTPS地址，设置`NEXT_PUBLIC_SITE_URL`。
2. Supabase Auth的Site URL指向账号中心，并登记`/auth/callback`。需要邮件登录时配置自定义SMTP；Magic link or OTP邮件模板使用`supabase/templates/magic-code.html`，主题为“海月通行证登录验证码”。用户在登录页输入邮件中的验证码，避免邮件链接预览及浏览器切换影响登录。
3. 在Supabase启用OAuth Server，Authorization Path设为`/oauth/consent`，关闭动态客户端注册；使用非对称JWT签名密钥以支持OIDC。
4. 分别登记LearnPath的public客户端和博客的confidential客户端，填写精确回调地址。客户端secret只保存在博客服务端。
5. 在账号中心“应用管理”关联Client ID、访问地址和OAuth回调地址。
6. 按[应用接入说明](docs/integrations.md)接入业务应用，验证用户ID、令牌刷新和应用权限。

跨应用登录使用OIDC授权码与PKCE流程，各应用维护自己的会话。

## 权限约定

平台所有者与应用管理员是不同角色。所有者在账号中心原生会话中管理平台；带`client_id`的应用令牌只能查询对应应用权限，不能管理平台。撤销会话后，即使原刷新令牌仍产生新的访问令牌，该会话也不能恢复账号中心及已接入应用的访问；重新登录产生新的会话。

应用后端及数据库通过`ac_has_app`或`ac_app_role`执行访问控制。博客已按中心角色核验个人数据和管理员请求。LearnPath 将应用准入检查与原路线所有权同时用于数据库策略，访客仍可在本机使用。

## 验证

```powershell
npm run typecheck
npm test
npm run build
npm run test:e2e
```

单元与数据库测试使用PGlite执行实际迁移、RLS和权限函数。浏览器测试在本机测试服务中模拟Supabase Auth协议，并连接同一SQL模型，不访问生产账号或发送邮件。Windows浏览器测试使用已安装的Microsoft Edge。

## 待完成

- [x] 账号中心线上部署与邮箱验证码登录验收。
- [x] 生产环境OAuth Server配置与博客客户端注册。
- [x] 博客接入、真实授权回跳与管理员身份验收。
- [x] LearnPath 接入通行证，保留访客模式和公开分享。
- [x] GitHub 真实登录、已有账号绑定和博客回跳验收。
- [x] Google 真实登录、已有账号绑定和博客回跳验收。
- [ ] Discord、GitLab 按需启用后分别验证登录和绑定。
- [ ] 头像设置。
- [x] 自定义域名 `id.kurage.space`。旧入口通过 HTTP 307 跳转，保留路径和查询参数。

架构与边界见[架构说明](docs/architecture.md)。
