import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/config";
import { localPath } from "@/lib/validation";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (!code)
    return NextResponse.redirect(
      new URL("/login?error=missing_code", siteUrl()),
    );
  const client = await supabaseServer();
  const { error } = await client.auth.exchangeCodeForSession(code);
  if (error)
    return NextResponse.redirect(new URL("/login?error=callback", siteUrl()));
  return NextResponse.redirect(
    new URL(localPath(request.nextUrl.searchParams.get("next")), siteUrl()),
  );
}
