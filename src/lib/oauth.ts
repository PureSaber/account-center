import type { CenterApp } from "./types";

export function authorizedCallback(target: string, apps: CenterApp[]) {
  const url = new URL(target);
  return apps.find((app) => {
    if (
      !app.active ||
      !app.access ||
      !app.oauth_client_id ||
      !app.oauth_redirect_uri
    )
      return false;
    const registered = new URL(app.oauth_redirect_uri);
    if (
      url.origin !== registered.origin ||
      url.pathname !== registered.pathname
    )
      return false;
    return [...registered.searchParams].every(
      ([name, value]) => url.searchParams.get(name) === value,
    );
  });
}
