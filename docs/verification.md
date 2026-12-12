# 验证记录

验证日期：2026-12-11。

## 已通过

- TypeScript类型检查与Next.js生产构建。
- 16项单元及真实Postgres SQL测试：邀请邮箱、一次性接受、过期与撤回、角色隔离、成员停用、会话撤销、OAuth客户端范围、回调校验及会话加密。
- 5项Microsoft Edge浏览器流程：邮箱验证码登录与错误验证码重试；所有者邀请→成员登录接受→资料修改→所有者停用；错误密码后重新登录及393px手机布局；未受邀用户访问；授权页批准并通过code/state返回应用。
- 开发者的Supabase环境已完成两份迁移验证，核验了所有者角色、应用条目，以及公开schema中没有账号中心的SECURITY DEFINER实现。
- Supabase安全检查完成，新增账号中心对象无检查发现。

## 线上验收

- 账号中心已部署，生产环境OAuth Server与博客客户端已配置。
- 已实测邮箱验证码登录通行证、同意博客授权、回到博客、服务端识别`admin`角色，并打开管理面板。
- 博客79项单元测试与5项专用登录浏览器测试通过；覆盖游客身份切换、退出、权限撤销、拒绝授权和state不匹配。

## 待验收

LearnPath业务接入、Google/GitHub登录与账号绑定。

自动化浏览器流程使用本地协议测试服务与实际SQL权限模型。

测试截图位于`test-results/account-center-desktop.png`与`test-results/account-center-mobile.png`，内容为测试账号及测试应用连接配置，不是生产用户数据。
