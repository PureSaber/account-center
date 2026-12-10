# 验证记录

验证日期：2026-12-10。

## 已通过

- TypeScript类型检查与Next.js生产构建。
- 16项单元及真实Postgres SQL测试：邀请邮箱、一次性接受、过期与撤回、角色隔离、成员停用、会话撤销、OAuth客户端范围、回调校验及会话加密。
- 4项Microsoft Edge浏览器流程：所有者邀请→成员登录接受→资料修改→所有者停用；错误密码后重新登录及393px手机布局；未受邀用户访问；授权页批准并通过code/state返回应用。
- 开发者的Supabase环境已完成两份迁移验证，核验了所有者角色、应用条目，以及公开schema中没有账号中心的SECURITY DEFINER实现。
- Supabase安全检查完成，新增账号中心对象无检查发现；这不等同于对整个Supabase项目的安全认证。

## 证据边界

浏览器流程使用本地协议测试服务与实际SQL权限模型，不代表已验证生产邮件或真实Google/GitHub登录。正式OAuth Server与两个业务应用的端到端登录尚未上线验收。

测试截图位于`test-results/account-center-desktop.png`与`test-results/account-center-mobile.png`，内容为测试账号及测试应用连接配置，不是生产用户数据。
