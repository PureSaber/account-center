import Link from "next/link";

export function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link className="brand" href={href}>
      <svg
        width="40"
        height="40"
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
      >
        <rect width="40" height="40" rx="13" fill="#2754cc" />
        <path
          fill="white"
          d="M26 9a9.5 9.5 0 0 0 4 13c-6-2-9-2-14-1l-6 1A12 12 0 0 1 26 9Z"
        />
        <path
          d="M9 26q5 1 11-1t11 0M14 31q3 0 7-1.4t7-.6"
          stroke="white"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path d="m29 8 1.1 3 2.9 1-2.9 1-1.1 3-1-3-3-1 3-1Z" fill="#a8dcff" />
      </svg>
      <span>
        海月通行证<small>KURAGE ID</small>
      </span>
    </Link>
  );
}
