import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { authConfig } from "../config";
import { enabledProviders } from "../providers";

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
export async function authProviders() {
  const { url, key } = authConfig();
  try {
    const response = await fetch(`${url}/auth/v1/settings`, {
      headers: { apikey: key },
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(4000),
    });
    return response.ok ? enabledProviders(await response.json()) : null;
  } catch {
    return null;
  }
}
