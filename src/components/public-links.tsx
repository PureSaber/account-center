import Link from "next/link";

export function PublicLinks({ newTab = false }: { newTab?: boolean }) {
  return (
    <nav className="public-links" aria-label="关于与政策">
      {[
        ["/about", "关于通行证"],
        ["/privacy", "隐私政策"],
        ["/terms", "服务条款"],
      ].map(([href, label]) => (
        <Link
          key={href}
          href={href}
          target={newTab ? "_blank" : undefined}
          rel={newTab ? "noopener noreferrer" : undefined}
        >
          {label}
          {newTab && <span className="sr-only">（新窗口打开）</span>}
        </Link>
      ))}
    </nav>
  );
}
