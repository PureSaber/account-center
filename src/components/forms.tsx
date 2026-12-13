"use client";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { Check, Copy, LoaderCircle } from "lucide-react";
import type { ActionState } from "@/lib/types";

export function Submit({
  children = "保存",
  className = "button primary",
  disabled = false,
}: {
  children?: React.ReactNode;
  className?: string;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button className={className} disabled={pending || disabled} type="submit">
      {pending ? <LoaderCircle size={16} className="spin" /> : null}
      {pending ? "正在处理…" : children}
    </button>
  );
}
export function CopyButton({
  value,
  label = "复制链接",
}: {
  value: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  return (
    <>
      <button
        className="button secondary"
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setCopied(true);
            setError("");
          } catch {
            setError("请选中上方内容手动复制。");
          }
        }}
      >
        {copied ? <Check size={15} /> : <Copy size={15} />}
        {copied ? "已复制" : label}
      </button>
      {error && <small>{error}</small>}
    </>
  );
}
export function ActionForm({
  action,
  children,
  submit = "保存",
  className = "",
  buttonClass,
}: {
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
  children?: React.ReactNode;
  submit?: string;
  className?: string;
  buttonClass?: string;
}) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form action={formAction} className={className}>
      {children}
      <Submit className={buttonClass}>{submit}</Submit>
      {state.error && (
        <p className="notice error" role="alert">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="notice success" role="status">
          {state.success}
        </p>
      )}
      {state.invitationUrl && (
        <div className="invite-result">
          <input
            aria-label="邀请链接"
            readOnly
            value={state.invitationUrl}
            onFocus={(event) => event.target.select()}
          />
          <CopyButton value={state.invitationUrl} />
        </div>
      )}
    </form>
  );
}
