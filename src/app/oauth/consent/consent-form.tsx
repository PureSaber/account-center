"use client";

import { useActionState } from "react";
import { consentAction } from "./actions";

export function ConsentForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState(consentAction, {});
  return (
    <form action={action} aria-busy={pending}>
      <input type="hidden" name="authorization_id" value={id} />
      {state.error && (
        <p className="notice error" role="alert">
          {state.error}
        </p>
      )}
      <div className="consent-actions">
        <button
          name="decision"
          value="deny"
          className="button secondary"
          disabled={pending}
        >
          暂不授权
        </button>
        <button
          name="decision"
          value="approve"
          className="button primary"
          disabled={pending}
        >
          同意并继续
        </button>
      </div>
      {pending && (
        <span className="sr-only" role="status">
          正在处理授权选择
        </span>
      )}
    </form>
  );
}
