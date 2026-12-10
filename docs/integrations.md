# LearnPath与博客接入

账号中心代码在当前仓库，两个业务仓库的改造尚未执行。下面是已提供适配模块的接入契约。

## LearnPath

- 在Supabase登记public OAuth客户端，不设置浏览器client secret；回调为站点的`/auth/callback`。
- 安装并固定`oidc-client-ts`和`@supabase/supabase-js`版本，将`integrations/browser.ts`放入应用的认证模块。
- 用`createAccountClient`创建OIDC管理器及数据客户端。AuthProvider订阅manager的userLoaded/userUnloaded事件；用户ID来自`user.profile.sub`。游客模式继续由本地数据模块处理。
- 回调页调用`finishSignIn()`，它验证授权结果并核对`ac_app_role('learnpath')`。应用入口收到`sso=1`时，在当前应用生成PKCE请求并调用`signIn()`。
- Supabase数据客户端通过`accessToken`回调读取OIDC访问令牌；不要再用supabase-js原生Auth接口刷新OAuth令牌。
- 将路线、节点、边和资源的私有所有者策略增加`public.ac_has_app('learnpath')`条件；明确公开分享的SELECT策略继续独立生效。
- 用户资料从账号中心成员表读取，业务数据owner_id保留原有UUID。

## 博客

- 登记confidential OAuth客户端，回调使用`/auth/sso/callback`，与原有Supabase邮件回调区分。
- 安装并固定`openid-client`版本，将`integrations/server.ts`放入服务端认证模块。
- 登录路由调用`startLogin()`，把返回的transaction通过`seal()`加密到HttpOnly、SameSite=Lax Cookie后跳转。事务Cookie有效期10分钟，回调成功或失败均清除。
- 回调调用`finishLogin()`，校验state、nonce、PKCE、签发方和用户身份。将其返回的会话加密保存为HttpOnly Cookie；secret与Cookie加密密钥只在服务端配置。
- Cookie中的OAuth会话临近过期时，用`refreshLogin()`调用正确的OAuth刷新端点并更新Cookie。处理刷新令牌轮换时，对同一旧会话的并发刷新做串行协调。
- 业务接口每次通过`applicationRole()`检查访问，管理员要求返回`admin`。原有游客qid到用户ID的进度合并继续沿用。
- 旧`profiles.role`需要一次性映射到账号中心的博客应用角色，再将管理员判断切换到中心；管理员密码入口在切换完成后关闭。

## 联调验收

1. 在中心登录，再分别进入两个应用，不重复输入密码或打开登录邮件。
2. 两个应用获得相同的Supabase用户UUID；已有路线和博客进度保持归属。
3. 只授予LearnPath的成员不能进入博客的受保护操作，也不能调用中心管理接口。
4. 停用、移除应用权限、撤销会话后，应用后端和数据库拒绝原会话；新登录仅在账号仍启用且权限仍存在时恢复。
5. OAuth请求被拒绝、state不匹配、回调重复使用及刷新过期时，显示明确的重新登录入口，不回退为已登录状态。
