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

## 开启第三方登录

1. 分别按 Supabase 的 [Google](https://supabase.com/docs/guides/auth/social-login/auth-google)、[GitHub](https://supabase.com/docs/guides/auth/social-login/auth-github)、[Discord](https://supabase.com/docs/guides/auth/social-login/auth-discord)、[GitLab](https://supabase.com/docs/guides/auth/social-login/auth-gitlab) 指南创建 OAuth 应用。**第三方控制台**的回调填写 Supabase 面板提供的地址，通常为 `https://<project-ref>.supabase.co/auth/v1/callback`。
2. 在 Supabase Auth 的 Sign In / Providers 中填入对应 Client ID 和 Secret，启用需要的认证源。密钥只保存在 Supabase。账号中心读取 `/auth/v1/settings` 的 `external`，缓存 60 秒。
3. **Supabase URL Configuration** 中登记账号中心的 `<NEXT_PUBLIC_SITE_URL>/auth/callback`，确保带 `next` 和 `link` 参数的回跳也能匹配。测试和生产分别登记，限制到实际使用的源与路径。这里不是业务应用的 OIDC 回调。
4. 如需在登录后主动绑定其他身份，开启 [Manual Linking](https://supabase.com/docs/guides/auth/auth-identity-linking)。先用原账号登录，在“登录与安全”绑定，重新登录后核对个人资料中的用户 ID 和应用权限。

## 验收

`npm run test:e2e` 启动本地模拟服务，验证授权码及 PKCE、登录返回目标、绑定、取消、邀请码、成员权限与手机布局。真实环境还需逐个验证授权同意页、拒绝授权、提供方邮箱状态和回调白名单。
