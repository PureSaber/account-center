import { NextResponse } from "next/server";
import { siteUrl } from "@/lib/config";
import { opaqueToken } from "@/lib/validation";

export async function GET(
  _: Request,
  context: { params: Promise<{ token: string }> },
) {
  const { token } = await context.params;
  if (!opaqueToken(token))
    return new NextResponse("邀请链接无效。", { status: 400 });
  const response = NextResponse.redirect(new URL("/join", siteUrl()));
  response.cookies.set("ac_invitation", token, {
    httpOnly: true,
    secure: new URL(siteUrl()).protocol === "https:",
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 86400,
  });
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
