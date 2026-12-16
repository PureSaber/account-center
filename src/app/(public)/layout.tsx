import Link from "next/link";
import { Brand } from "@/components/brand";
import { PublicLinks } from "@/components/public-links";
import "./public.css";

export const metadata = { robots: { index: true, follow: true } };

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="public-site">
      <header>
        <Brand href="/about" />
        <Link className="button primary" href="/login">
          登录通行证
        </Link>
      </header>
      <main>{children}</main>
      <footer>
        <PublicLinks />
      </footer>
    </div>
  );
}
