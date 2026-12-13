import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { authConfig } from "../config";
import { enabledProviders, type LoginSettings } from "../providers";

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
export async function loginSettings(
  fresh = false,
): Promise<LoginSettings | null> {
  const { url, key } = authConfig();
  try {
    const response = await fetch(`${url}/auth/v1/settings`, {
      headers: { apikey: key },
      next: { revalidate: fresh ? 0 : 60 },
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) return null;
    const settings = await response.json();
    const providers = enabledProviders(settings);
    return providers
      ? { providers, email: settings.external.email === true }
      : null;
  } catch {
    return null;
  }
}

export async function authProviders() {
  return (await loginSettings())?.providers ?? null;
}
