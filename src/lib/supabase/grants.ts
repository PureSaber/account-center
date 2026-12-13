import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AppGrant } from "../oauth";
import type { CenterApp } from "../types";

export async function appGrants(
  client: SupabaseClient,
  apps: CenterApp[],
): Promise<AppGrant[] | null> {
  try {
    const { data, error } = await client.auth.oauth.listGrants();
    if (error || !Array.isArray(data)) return null;
    return data.map(({ client, scopes, granted_at }) => {
      const app = apps.find((app) => app.oauth_client_id === client.id);
      const url = app?.oauth_redirect_uri || client.uri;
      return {
        clientId: client.id,
        name: app?.name || client.name || client.id,
        host: url && URL.canParse(url) ? new URL(url).host : "",
        scopes: [...new Set(scopes)],
        grantedAt: granted_at,
      };
    });
  } catch {
    return null;
  }
}
