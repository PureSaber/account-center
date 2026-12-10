import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { authConfig } from "../config";

export async function supabaseServer() {
  const jar = await cookies();
  const { url, key } = authConfig();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(values) {
        try {
          for (const { name, value, options } of values)
            jar.set(name, value, options);
        } catch {
          /* Server Components read cookies; proxy.ts refreshes them. */
        }
      },
    },
  });
}
export async function authProviders(): Promise<string[]> {
  const { url, key } = authConfig();
  const response = await fetch(`${url}/auth/v1/settings`, {
    headers: { apikey: key },
    next: { revalidate: 60 },
  });
  if (!response.ok) throw new Error("暂时无法读取登录方式，请稍后刷新。");
  const settings = (await response.json()) as {
    external: Record<string, boolean>;
  };
  return ["google", "github"].filter((provider) => settings.external[provider]);
}
