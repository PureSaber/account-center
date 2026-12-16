import Link from "next/link";
import { KeyRound, ShieldCheck, LayoutGrid } from "lucide-react";

export const metadata = {
  title: "海月通行证 · Kurage ID",
  description:
    "使用邮箱、Google 或 GitHub 登录海月的博客和个人应用，管理登录方式、设备和应用授权。",
};

export default function About() {
  return (
    <>
      <div className="bay-intro">
        <h1>海月通行证</h1>
        <p>一个账号，连接博客与应用。</p>
      </div>
      <div className="public-copy">
        <h2>
          <KeyRound />
          选择登录方式
        </h2>
        <p>
          你可以用邮箱、Google 或 GitHub 登录。使用 Google
          时，我们会读取账号标识、邮箱及其验证状态、姓名和头像，用来识别你的账号、关联登录方式和展示个人资料。
        </p>
        <h2>
          <LayoutGrid />
          进入受邀的应用
        </h2>
        <p>
          你可以直接阅读<a href="https://kurage.space">海月的博客</a>
          。受邀成员登录后，还可以同步博客里的签到和任务进度。首次授权时，你可以查看应用请求的资料，决定是否继续。
        </p>
        <h2>
          <ShieldCheck />
          管理账号与授权
        </h2>
        <p>
          在<Link href="/?view=security">登录与安全</Link>
          里，你可以查看登录设备、退出其他设备、解绑第三方账号或撤销应用授权。
        </p>
      </div>
    </>
  );
}
