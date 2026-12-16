import Link from "next/link";

export const metadata = {
  title: "隐私政策 · 海月通行证",
  description:
    "了解海月通行证如何处理 Google、GitHub 和邮箱登录资料，以及如何撤销授权和申请删除账号。",
};

export default function Privacy() {
  return (
    <article className="public-copy">
      <h1>隐私政策</h1>
      <p className="muted">海月通行证 · 2026 年 12 月 15 日生效</p>
      <p>
        海月（Kurage）运营海月通行证，为博客和接入的个人应用提供登录、身份验证和访问管理。
      </p>
      <h2>登录时会读取哪些信息？</h2>
      <p>
        使用 Google
        登录或绑定时，我们只请求基本身份、邮箱和个人资料权限。我们通过 Google
        账号标识识别账号，用邮箱及其验证状态核对身份与邀请，用姓名和头像展示个人资料。我们不请求读取
        Gmail、通讯录或云端硬盘。
      </p>
      <p>
        使用 GitHub
        时，我们会处理账号标识、用户名、头像和邮箱。使用邮箱时，认证服务会处理邮箱地址、密码或一次性验证码。通行证还会保存你设置的昵称、空间成员身份、应用角色和授权记录。
      </p>
      <h2>谁会接触这些资料？</h2>
      <p>
        Vercel 托管网站，Supabase 提供身份验证和数据存储，Resend
        负责投递登录与账号邮件。服务运行时可能记录 IP
        地址、浏览器信息和访问时间，用于识别异常登录和排查故障。必要的 Cookie
        用于维持会话、完成登录回跳和接受邀请。
      </p>
      <p>
        空间所有者可查看管理成员所需的账号资料和权限。你授权的应用可按授权范围获取账号标识、邮箱、个人资料及该应用的角色。应用内的评论、签到等业务数据由对应应用管理。
      </p>
      <p>
        我们不出售 Google 用户数据，也不将其用于广告。使用和转移从 Google API
        收到的信息遵循
        <a href="https://developers.google.com/terms/api-services-user-data-policy">
          《Google API 服务用户数据政策》
        </a>
        ，包括其中的有限使用要求。
      </p>
      <h2>如何保护和保留数据？</h2>
      <p>
        网站通过 HTTPS
        传输数据，按成员身份和应用权限限制访问。账号资料和绑定关系在提供账号服务期间保留。会话到期或撤销后失效。已失效的记录可能在服务日志或备份中保留至相应的清理周期结束。
      </p>
      <h2>如何撤销授权或删除资料？</h2>
      <p>
        你可以在<Link href="/?view=profile">个人资料</Link>修改昵称，在
        <Link href="/?view=security">登录与安全</Link>
        解绑第三方账号或撤销应用授权。也可以前往
        <a href="https://myaccount.google.com/connections">
          Google 账号连接管理
        </a>
        移除访问权限。解绑或撤销授权不会自动删除账号或已同步到应用的数据。
      </p>
      <p>
        如需查阅、更正、删除通行证账号或关联的 Google
        数据，请通过邀请你的渠道联系空间所有者，或使用 Google
        授权页列出的用户支持邮箱。核实身份后，我们会处理请求并告知结果。请勿发送密码、验证码或访问令牌。
      </p>
    </article>
  );
}
