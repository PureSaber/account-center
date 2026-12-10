export function authConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key)
    throw new Error("请在.env.local配置Supabase地址和Publishable Key。");
  return { url: new URL(url).origin, key };
}
export function siteUrl() {
  const value = process.env.NEXT_PUBLIC_SITE_URL;
  if (!value) throw new Error("请配置账号中心的NEXT_PUBLIC_SITE_URL。");
  const url = new URL(value);
  if (
    url.protocol !== "https:" &&
    !["127.0.0.1", "localhost"].includes(url.hostname)
  )
    throw new Error("账号中心需要HTTPS地址。");
  return url.origin;
}
