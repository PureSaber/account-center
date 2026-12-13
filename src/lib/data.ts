import "server-only";
import { redirect } from "next/navigation";
import type { Dashboard } from "./types";
import { supabaseServer } from "./supabase/server";

export async function viewer(next = "/") {
  const supabase = await supabaseServer();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return { supabase, user };
}
export async function dashboard() {
  const { supabase, user } = await viewer();
  const { data, error } = await supabase.rpc("ac_dashboard");
  if (error) throw new Error(`读取账号中心失败：${error.message}`);
  return { user, supabase, data: data as Dashboard };
}
