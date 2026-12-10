import { NextResponse } from "next/server";
import { dashboard } from "@/lib/data";
export async function GET(
  _: Request,
  context: { params: Promise<{ app: string }> },
) {
  const { app: id } = await context.params;
  const { data } = await dashboard();
  const app = data.apps.find(
    (item) => item.id === id && item.active && item.access,
  );
  if (!app?.url || !app.oauth_client_id)
    return new NextResponse("应用尚未完成接入，或当前账号没有访问权限。", {
      status: 403,
    });
  const target = new URL(app.url);
  target.searchParams.set("sso", "1");
  return NextResponse.redirect(target);
}
