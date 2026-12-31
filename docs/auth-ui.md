# 海月通行证：登录与账号管理

## 功能拆解

| 参考实现 | 交互与职责 | 本项目对应组件 |
| --- | --- | --- |
| [Auth.js 自定义登录页](https://authjs.dev/guides/pages/signin) | 根据启用的认证源生成按钮；保留登录前目标 | `enabledProviders`、`ProviderOptions`、`providerAction`、`/auth/callback` |
| [Supabase Auth UI](https://github.com/supabase/auth-ui) | 表单视图和认证调用分离，密码、验证码、找回密码按需展开 | `LoginForm`、`ActionForm`、`Submit`；沿用现有 SDK，不引入第二套认证框架 |
| [Better Auth 账号管理](https://www.better-auth.com/docs/concepts/users-accounts) | 维护个人资料与关联身份，区分首次登录和已登录绑定 | `AccountShell` 个人资料、`Security` 登录方式、`ProviderOptions` 绑定入口 |
| [Better Auth 会话管理](https://www.better-auth.com/docs/concepts/session-management) | 突出当前会话，提供退出其他设备的操作 | `Device`、`otherSessionsAction`；同一设备的多个会话分开显示 |

## 页面与状态

- 登录：密码、邮箱验证码、找回密码；从有效邀请入口进入时可创建账号。第三方配置读取失败时保留邮箱入口。
- 登录后：通行证显示身份、角色、邮箱；应用列表可搜索，按接入状态显示操作；安全摘要展示邮箱验证、绑定数和未撤销会话数。
- 登录与安全：以服务端获取的用户身份为准。绑定与登录共用入口列表，已绑定的身份即使停用也保留状态。取消授权后可重试。
- 只有所有者能管理邀请、成员和应用。未加入空间或会话已撤销的账号不会得到应用入口。第三方认证不授予成员资格。
- UI UX Pro Max：采用侧栏和操作工具栏，移动端切换为紧凑导航；表单保留密码管理器及粘贴支持，弹窗支持 Esc 关闭和焦点返回。

## 管理登录身份和应用授权

在“登录与安全”里管理主邮箱、第三方账号和应用授权。

- **主邮箱**用于密码登录、接收登录验证码和重置密码。选择“更换主邮箱”，在发起更换的浏览器中打开新旧邮箱的确认链接。两边都确认后，新地址生效。账号中心通过 [updateUser](https://supabase.com/docs/reference/javascript/auth-updateuser) 发起更换，读取当前用户的 `email` 和 `new_email` 显示进度。成员和应用角色继续使用原用户 ID。
- 在 Supabase 开启 **Secure email change**，更换邮箱的邮件模板使用 `{{ .ConfirmationURL }}`，回调地址为 `<NEXT_PUBLIC_SITE_URL>/auth/callback?change=email`。首次确认可能没有授权码，页面以刷新后的主邮箱为准。

- **第三方账号**显示已绑定的邮箱或用户名。选择解绑并确认后，服务端重新读取当前用户和认证配置，核对具体身份，确保还保留已启用的已验证邮箱或其他可用登录方式，再调用 [unlinkIdentity](https://supabase.com/docs/reference/javascript/auth-unlinkidentity)。
- **已授权应用**通过 [listGrants](https://supabase.com/docs/reference/javascript/oauth-server-listgrants) 展示个人授权记录，包括已从应用列表移除的客户端。确认撤销时核对账号、客户端和授权时间，再调用 [revokeGrant](https://supabase.com/docs/reference/javascript/oauth-server-revokegrant)。应用会话失效，成员角色保留，下次从应用登录时可重新授权。

跨站登录会保留原授权请求。授权页显示当前账号、目标应用、回调域名和中文权限说明。换号、同意和拒绝操作沿用原请求。已授权请求可能由 Supabase 直接回跳。

迁移 `require_active_oauth_session` 在校验应用令牌时核对 Supabase 会话、用户和客户端。博客在下一次向 `ac_app_role` 请求权限时即可识别已撤销的会话。部署前请确认 Supabase OAuth Server 已启用，且 `auth.sessions` 有 `oauth_client_id` 字段。

## 开启第三方登录

### 回调地址填在哪里

| 设置位置 | 填写内容 | 用途 |
| --- | --- | --- |
| GitHub 的 Redirect URI 或 Google 的 Authorized redirect URIs | 从 Supabase 对应提供方页面复制，通常为 `https://<project-ref>.supabase.co/auth/v1/callback` | 第三方将认证结果交给 Supabase |
| Supabase Auth → URL Configuration → Redirect URLs | `<NEXT_PUBLIC_SITE_URL>/auth/callback` | Supabase 将用户带回账号中心 |
| Supabase OAuth Server → 博客客户端 | `https://kurage.space/auth/sso/callback` | 账号中心授权后返回博客，详见[应用接入](integrations.md) |

Site URL 与账号中心部署地址保持一致。登录回跳携带 `next`，绑定时还会携带 `link`。按[回调白名单说明](https://supabase.com/docs/guides/auth/redirect-urls)核对完整流程，生产和本机分别登记，仅允许实际使用的域名与路径。

### 注册和启用

1. **GitHub** · 在 [OAuth Apps](https://github.com/settings/developers) 创建应用。主页填写账号中心网址，Redirect URI 填写表中第一行的地址，关闭通配符和设备授权。注册后生成 Client Secret。参见 [GitHub 配置指南](https://supabase.com/docs/guides/auth/social-sign-in/auth-github)。
2. **Google** · 在 [Google Auth Platform](https://console.cloud.google.com/auth/clients) 配置应用名称、支持邮箱和受众，创建 Web 应用客户端。JavaScript 来源填写账号中心的源地址，重定向 URI 填写表中第一行的地址。登录只需基本身份、邮箱和个人资料。参见 [Google 配置指南](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)。
3. **Supabase** · 在 Authentication → Sign In / Providers 分别填入提供方的 Client ID 和 Client Secret，启用并保存。密钥仅填入对应的提供方配置，不写入代码、文档、截图或 `NEXT_PUBLIC_*`。开启 [Manual Linking](https://supabase.com/docs/guides/auth/auth-identity-linking) 以支持已有成员主动绑定。
4. **页面更新** · 账号中心读取 `/auth/v1/settings` 的 `external`，缓存 60 秒。刷新登录页和“登录与安全”检查入口，无需重新部署。[Discord](https://supabase.com/docs/guides/auth/social-sign-in/auth-discord) 和 [GitLab](https://supabase.com/docs/guides/auth/social-sign-in/auth-gitlab) 可按需单独启用。

### Google 品牌资料

Google Auth Platform 的应用名称使用「海月通行证」，上传 [120 × 120 PNG](../public/kurage-id.png)。应用首页填写 [公开介绍](https://id.kurage.space/about)，并分别填写[隐私政策](https://id.kurage.space/privacy)和[服务条款](https://id.kurage.space/terms)。这三页无需登录。登录页在新窗口打开这些链接，保留当前的登录请求。

使用项目所有者或编辑者的 Google 账号在 Search Console 核验网站所有权，然后在 Google Auth Platform 检查品牌验证状态。品牌审核与 OAuth 回调分别配置。更新名称和徽标时，保留 Supabase 提供的回调地址和原有权限范围。审核完成后，从博客重新登录，分别检查选择账号页、授权页和博客回跳。

## 验收

`npm run test:e2e` 启动本地模拟服务，验证授权码及 PKCE、登录返回目标、绑定、取消、邀请码、成员权限与手机布局。每个提供方还需独立完成线上验收。

1. 用原有邮箱登录，在“个人资料”核对用户 ID 和当前应用权限，再到“登录与安全”选择绑定。检查授权页显示的应用和第三方账号，确认后应回到安全页并显示绑定身份。
2. 在独立浏览器会话中从博客发起登录，选择该提供方。确认能返回博客，且通行证用户 ID、成员角色和博客权限保持不变。
3. 验证取消授权后能返回并重试。解绑测试使用另有可用登录方式的测试账号，确认解绑后仍可用原邮箱登录。

若出现回调地址不匹配，先核对第一行的 Supabase 回调。若回到首页却丢失绑定或博客登录目标，检查第二行的白名单和 `NEXT_PUBLIC_SITE_URL`。若登录成功但没有应用入口，核对成员身份与应用授权。
