import { Brand } from "@/components/brand";
import Link from "next/link";
import { AccountShell } from "@/components/account-shell";
import { dashboard } from "@/lib/data";
import { loginSettings } from "@/lib/supabase/server";
import { linkedAccounts } from "@/lib/providers";
import { appGrants } from "@/lib/supabase/grants";
import { signoutAction } from "./actions";

export const dynamic = "force-dynamic";
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{
    view?: string;
    error?: string;
    linked?: string;
    emailChange?: string;
  }>;
}) {
  const { user, supabase, data } = await dashboard();
  if (!data.member)
    return (
      <main className="standalone">
        <Brand />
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
  const params = await searchParams;
  const [settings, grants] =
    params.view === "security"
      ? await Promise.all([loginSettings(), appGrants(supabase, data.apps)])
      : [null, null];
  return (
    <AccountShell
      key={params.view || "apps"}
      linked={linkedAccounts(user, settings)}
      grants={grants}
      verified={!!user.email_confirmed_at}
      pendingEmail={user.new_email || undefined}
      emailIssue={params.emailChange === "retry"}
      feedback={{ error: params.error, linked: params.linked }}
      data={data}
      providers={settings?.providers ?? null}
      initialView={params.view || "apps"}
    />
  );
}
