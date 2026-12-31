import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/config";
import { localPath } from "@/lib/validation";

import { providers } from "@/lib/providers";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  const link = providers.find((provider) => provider === params.get("link"));
  const next = localPath(params.get("next"));
  const origin = siteUrl();
  if (params.get("change") === "email") {
    const security = new URL("/?view=security", origin);
    // The first of the two confirmations can return without a session code.
    if (params.has("error")) security.searchParams.set("emailChange", "retry");
    else if (code) {
      const client = await supabaseServer();
      const { error } = await client.auth.exchangeCodeForSession(code);
      if (error) security.searchParams.set("emailChange", "retry");
    }
    return NextResponse.redirect(security);
  }
  const failure = new URL(link ? "/?view=security" : "/login", origin);
  if (!link) failure.searchParams.set("next", next);
  failure.searchParams.set(
    "error",
    params.get("error") === "access_denied" ? "cancelled" : "callback",
  );
  if (!code || params.has("error")) return NextResponse.redirect(failure);

  const client = await supabaseServer();
  const { data, error } = await client.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(failure);
  if (link) {
    if (!data.user?.identities?.some((identity) => identity.provider === link))
      return NextResponse.redirect(failure);
    return NextResponse.redirect(
      new URL(`/?view=security&linked=${link}`, origin),
    );
  }
  return NextResponse.redirect(new URL(next, origin));
}
