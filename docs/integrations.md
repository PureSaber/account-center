# LearnPath与博客接入

[LearnPath](https://github.com/PureSaber/learnpath) 和[博客](https://github.com/PureSaber/blog-game-style) 共用账号中心，分别维护自己的会话和业务数据。

## LearnPath

- [LearnPath](https://learn.kurage.space/) 与[原入口](https://learnpath-mu.vercel.app/) 使用同一公共 OAuth 客户端。Supabase OAuth Apps 登记两个完整的 HTTPS 回调地址，路径均为 `/auth/callback`。通行证应用表登记新入口和新回调。网页在发起登录的域名完成授权，已安装的旧版桌面客户端继续使用原回调。打开通行证中的 LearnPath 会携带 `sso=1`，由 LearnPath 发起 PKCE 请求。
- [登录实现](https://github.com/PureSaber/learnpath/blob/main/src/features/auth/login.ts) 使用 `oidc-client-ts` 处理回跳与续期，按 `user.profile.sub` 沿用原用户 UUID。回调和恢复会话时核验 `ac_app_role('learnpath')`。Supabase 数据客户端通过 `accessToken` 取得应用令牌。
- 桌面版在系统浏览器授权，网页将桌面回调送到固定的本机端口。桌面端校验本次请求的 state 后使用本地 PKCE 验证值换取令牌。
- 路线、节点、连线、资源、计划和活动记录的私有策略要求 `ac_has_app('learnpath')` 和原所有权。公开分享读取独立保留。访客数据留在本机，上传路线需用户选择。

## 博客

- 登记confidential OAuth客户端，回调使用`/auth/sso/callback`，与原有Supabase邮件回调区分。
- 博客在`lib/kurage/`实现服务端认证，使用固定版本的`openid-client`。`integrations/server.ts`提供其他服务端应用的接入参考。
- 登录路由调用`startLogin()`，把返回的transaction通过`seal()`加密到HttpOnly、SameSite=Lax Cookie后跳转。事务Cookie有效期10分钟，回调成功或失败均清除。
- 回调调用`finishLogin()`，校验state、nonce、PKCE、签发方和用户身份。令牌加密保存在博客数据库的`auth_sessions`表，浏览器的HttpOnly Cookie保存随机会话标识；客户端secret与令牌加密密钥在服务端配置。
- OAuth令牌临近过期时，用`refreshLogin()`刷新并更新数据库记录，通过数据库租约协调同一会话的并发刷新。
- 业务接口每次通过`applicationRole()`检查访问，管理员要求返回`admin`。原有游客qid到用户ID的进度合并继续沿用。
- 管理员权限已切换到中心的`blog`应用角色，管理员密码入口已停用。`profiles`保留用户资料镜像。
- 博客按Supabase当前实现生成Basic认证头：直接对客户端ID与secret拼接后的凭据做Base64编码，已通过线上授权码换取令牌验证。

## 联调验收

1. 在中心登录，再分别进入两个应用，不重复输入密码或打开登录邮件。
2. 两个应用获得相同的Supabase用户UUID；已有路线和博客进度保持归属。
3. 只授予LearnPath的成员不能进入博客的受保护操作，也不能调用中心管理接口。
4. 停用、移除应用权限、撤销会话后，应用后端和数据库拒绝原会话；新登录仅在账号仍启用且权限仍存在时恢复。
5. OAuth请求被拒绝、state不匹配、回调重复使用及刷新过期时，显示明确的重新登录入口，不回退为已登录状态。
