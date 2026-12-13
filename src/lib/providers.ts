import type { Provider } from "@supabase/supabase-js";

export const providers = [
  "google",
  "github",
  "discord",
  "gitlab",
] as const satisfies readonly Provider[];
export type LoginProvider = (typeof providers)[number];

export function enabledProviders(settings: unknown) {
  if (!settings || typeof settings !== "object" || !("external" in settings))
    return null;
  const external = settings.external;
  if (!external || typeof external !== "object" || Array.isArray(external))
    return null;
  const flags = external as Record<string, unknown>;
  return providers.filter((provider) => flags[provider] === true);
}
