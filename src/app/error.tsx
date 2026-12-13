"use client";
import { Brand } from "@/components/brand";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="standalone">
      <Brand />
      <h1>暂时无法加载账号空间</h1>
      <button className="button primary" onClick={() => retry()}>
        重新加载
      </button>
    </main>
  );
}
