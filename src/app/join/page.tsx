import Link from "next/link";
import { cookies } from "next/headers";
import { viewer } from "@/lib/data";
import { ActionForm } from "@/components/forms";
import { acceptAction, signoutAction } from "../actions";

export default async function Join() {
  const jar = await cookies();
  if (!jar.get("ac_invitation"))
    return (
      <main className="standalone">
        <h1>从邀请开始</h1>
        <p>请打开所有者分享给你的邀请链接。</p>
        <Link className="button secondary" href="/">
          返回个人空间
        </Link>
      </main>
    );
  const { user } = await viewer("/join");
  return (
    <main className="standalone">
      <span className="brand-mark">k·</span>
      <span className="eyebrow">YOU ARE INVITED</span>
      <h1>新的空间，等你加入。</h1>
      <p>
        当前登录：<strong>{user.email}</strong>
      </p>
      <p className="muted">接受邀请后，获准使用的应用会出现在你的个人空间。</p>
      <ActionForm action={acceptAction} submit="接受邀请，进入空间" />
      <form action={signoutAction}>
        <input type="hidden" name="next" value="/join" />
        <button className="text-button">换一个账号登录</button>
      </form>
    </main>
  );
}
