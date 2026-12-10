import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { authProviders, supabaseServer } from "@/lib/supabase/server";
import { localPath } from "@/lib/validation";

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const next = localPath(params.next);
  const client = await supabaseServer();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (user) redirect(next);
  const jar = await cookies();
  return (
    <LoginForm
      next={next}
      providers={await authProviders()}
      invited={!!jar.get("ac_invitation")}
      callbackError={params.error}
    />
  );
}
