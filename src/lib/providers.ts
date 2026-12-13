import type { Provider, User } from "@supabase/supabase-js";

export const providers = [
  "google",
  "github",
  "discord",
  "gitlab",
] as const satisfies readonly Provider[];
export type LoginProvider = (typeof providers)[number];

export type LoginSettings = {
  providers: LoginProvider[];
  email: boolean;
};

export type LinkedAccount = {
  id: string;
  provider: LoginProvider;
  label: string;
  canUnlink: boolean;
};

export function linkedAccounts(
  user: Pick<User, "identities" | "email" | "email_confirmed_at">,
  settings: LoginSettings | null,
): LinkedAccount[] {
  const identities = user.identities ?? [];
  return identities.flatMap((identity) => {
    const provider = providers.find((value) => value === identity.provider);
    if (!provider) return [];
    const profile = identity.identity_data;
    const label = [
      profile?.email,
      profile?.preferred_username,
      profile?.user_name,
      profile?.name,
    ].find((value) => typeof value === "string" && value.trim());
    const canUnlink =
      !!identity.identity_id &&
      !!settings &&
      identities.some(
        (other) =>
          other.identity_id !== identity.identity_id &&
          (other.provider === "email"
            ? settings.email && !!user.email && !!user.email_confirmed_at
            : settings.providers.some((enabled) => enabled === other.provider)),
      );
    return [
      {
        id: identity.identity_id,
        provider,
        label: label || identity.id,
        canUnlink,
      },
    ];
  });
}

export function enabledProviders(settings: unknown) {
  if (!settings || typeof settings !== "object" || !("external" in settings))
    return null;
  const external = settings.external;
  if (!external || typeof external !== "object" || Array.isArray(external))
    return null;
  const flags = external as Record<string, unknown>;
  return providers.filter((provider) => flags[provider] === true);
}
