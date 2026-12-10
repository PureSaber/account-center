import { UserManager, WebStorageStateStore } from "oidc-client-ts";
import { createClient } from "@supabase/supabase-js";

/** Use this client for LearnPath. OAuth refreshes go to /oauth/token, not Supabase's native /token endpoint. */
export function createAccountClient(config: {
  supabaseUrl: string;
  publishableKey: string;
  clientId: string;
  redirectUri: string;
  appId: string;
}) {
  const issuer = `${new URL(config.supabaseUrl).origin}/auth/v1`;
  const manager = new UserManager({
    authority: issuer,
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: "code",
    scope: "openid email profile",
    automaticSilentRenew: true,
    monitorSession: false,
    userStore: new WebStorageStateStore({ store: window.sessionStorage }),
    stateStore: new WebStorageStateStore({ store: window.sessionStorage }),
  });
  const database = createClient(config.supabaseUrl, config.publishableKey, {
    accessToken: async () => (await manager.getUser())?.access_token || null,
  });
  return {
    manager,
    database,
    async signIn() {
      await manager.signinRedirect();
    },
    async finishSignIn() {
      const user = await manager.signinRedirectCallback();
      const { data: role, error } = await database.rpc("ac_app_role", {
        p_app_id: config.appId,
      });
      if (error || !role) {
        await manager.removeUser();
        throw new Error("当前账号没有这个应用的访问权限。");
      }
      return { user, role: role as "member" | "admin" };
    },
    async signOut() {
      await manager.removeUser();
    },
    async role() {
      const { data, error } = await database.rpc("ac_app_role", {
        p_app_id: config.appId,
      });
      if (error) throw error;
      return data as "member" | "admin" | null;
    },
  };
}
