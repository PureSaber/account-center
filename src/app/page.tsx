import Link from "next/link";
import { AccountShell } from "@/components/account-shell";
import { dashboard } from "@/lib/data";
import { authProviders } from "@/lib/supabase/server";
import { signoutAction } from "./actions";

export const dynamic = "force-dynamic";
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const { user, data } = await dashboard();
  if (!data.member)
    return (
      <main className="standalone">
        <span className="brand-mark">k·</span>
        <span className="eyebrow">A PRIVATE SPACE</span>
        <h1>你的身份已验证。</h1>
        <p>当前账号还没有应用空间的访问权限，或原有会话的访问已被撤销。</p>
        <p className="muted">
          请打开所有者分享的邀请链接；会话访问被撤销时，重新登录。
        </p>
        <form action={signoutAction}>
          <button className="button primary">退出并重新登录</button>
        </form>
        <Link className="text-button" href="/join">
          接受已有邀请
        </Link>
      </main>
    );
  return (
    <AccountShell
      user={user}
      data={data}
      providers={await authProviders()}
      initialView={(await searchParams).view || "apps"}
    />
  );
}
