"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="standalone">
      <span className="eyebrow">KURAGE ID</span>
      <h1>暂时无法加载账号空间</h1>
      <p>连接未完成，请重试；服务端保留具体错误供部署时检查。</p>
      <button className="button primary" onClick={reset}>
        重新加载
      </button>
    </main>
  );
}
