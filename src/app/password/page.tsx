import Link from "next/link";
import { viewer } from "@/lib/data";
import { passwordAction } from "../actions";
import { ActionForm } from "@/components/forms";
export default async function Password() {
  await viewer("/password");
  return (
    <main className="standalone">
      <span className="eyebrow">ACCOUNT RECOVERY</span>
      <h1>设置新密码</h1>
      <ActionForm action={passwordAction} className="stack" submit="保存新密码">
        <label>
          新密码
          <input
            type="password"
            name="password"
            minLength={12}
            autoComplete="new-password"
            required
          />
        </label>
        <label>
          确认新密码
          <input
            type="password"
            name="confirmation"
            minLength={12}
            autoComplete="new-password"
            required
          />
        </label>
      </ActionForm>
      <Link className="text-button" href="/">
        返回个人空间
      </Link>
    </main>
  );
}
