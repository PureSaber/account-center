export function localPath(value: unknown, fallback = "/") {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    /[\\\r\n]/.test(value)
  )
    return fallback;
  try {
    const url = new URL(value, "https://account.invalid");
    return url.origin === "https://account.invalid" &&
      !url.pathname.startsWith("//")
      ? url.pathname + url.search
      : fallback;
  } catch {
    return fallback;
  }
}
export function applicationUrl(value: string): string | null {
  if (!value.trim()) return null;
  const url = new URL(value);
  const local = ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
  if (
    (url.protocol !== "https:" && !(url.protocol === "http:" && local)) ||
    url.username ||
    url.password ||
    url.hash
  )
    throw new Error("应用地址需要HTTPS；本机开发可使用HTTP。");
  return url.href;
}
export function emailAddress(value: string) {
  const email = value.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254)
    throw new Error("请填写有效的邮箱地址。");
  return email;
}
export function textField(form: FormData, key: string, max = 160) {
  const value = String(form.get(key) ?? "").trim();
  if (value.length > max) throw new Error("填写的内容过长。");
  return value;
}
export function opaqueToken(value: string) {
  return /^[A-Za-z0-9_-]{43}$/.test(value);
}
