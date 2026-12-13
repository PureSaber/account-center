import { useActionState } from "react";
import discord from "simple-icons/icons/discord.svg";
import github from "simple-icons/icons/github.svg";
import gitlab from "simple-icons/icons/gitlab.svg";
import google from "simple-icons/icons/google.svg";
import { Check } from "lucide-react";
import { providerAction } from "@/app/actions";
import { providers, type LoginProvider } from "@/lib/providers";
import { Submit } from "./forms";

const icons = {
  google: { title: "Google", image: google, color: "#387df0" },
  github: { title: "GitHub", image: github, color: "#181717" },
  discord: { title: "Discord", image: discord, color: "#5865f2" },
  gitlab: { title: "GitLab", image: gitlab, color: "#e65123" },
};

export function ProviderOptions({
  enabled,
  next,
  linked,
  feedback,
}: {
  enabled: LoginProvider[] | null;
  next?: string;
  linked?: string[];
  feedback?: { error?: string; linked?: string };
}) {
  const [state, action, pending] = useActionState(providerAction, {});
  const visible = providers.filter(
    (provider) => enabled?.includes(provider) || linked?.includes(provider),
  );
  const success = visible.find(
    (provider) => feedback?.linked === provider && linked?.includes(provider),
  );
  const error =
    state.error ||
    (feedback?.error === "cancelled"
      ? "已取消绑定。"
      : feedback?.error
        ? "绑定未完成，请重新授权。"
        : null);
  if (!enabled)
    return (
      <p className="notice error" role="alert">
        第三方登录方式暂时无法加载，请稍后刷新。
      </p>
    );
  if (!visible.length)
    return linked ? <p className="muted">暂未开放第三方登录。</p> : null;
  return (
    <>
      {error ? (
        <p role="alert" className="notice error">
          {error}
        </p>
      ) : (
        success && (
          <p role="status" className="notice success">
            已绑定 {icons[success].title}。
          </p>
        )
      )}
      {!linked && (
        <div className="divider">
          <span>其他登录方式</span>
        </div>
      )}
      <div
        className={linked ? "bindings" : "social-buttons"}
        aria-busy={pending}
      >
        {visible.map((provider) => {
          const icon = icons[provider];
          const mark = (
            <span
              aria-hidden="true"
              className="provider-logo"
              style={{
                maskImage: `url("${icon.image.src}")`,
                backgroundColor: icon.color,
              }}
            />
          );
          const bound = linked?.includes(provider);
          return (
            <form
              key={provider}
              action={action}
              className={linked ? "provider-row" : undefined}
            >
              <input type="hidden" name="provider" value={provider} />
              {linked ? (
                <>
                  <input type="hidden" name="link" value="true" />
                  <span className="provider-icon">{mark}</span>
                  <strong>{icon.title}</strong>
                  {bound ? (
                    <span className="pill green">
                      <Check size={14} />
                      已绑定{!enabled.includes(provider) && " · 登录已停用"}
                    </span>
                  ) : (
                    <Submit className="button secondary" disabled={pending}>
                      <span>
                        绑定<span className="sr-only"> {icon.title} </span>账号
                      </span>
                    </Submit>
                  )}
                </>
              ) : (
                <>
                  <input type="hidden" name="next" value={next} />
                  <Submit className="button secondary" disabled={pending}>
                    {mark}
                    {icon.title}
                  </Submit>
                </>
              )}
            </form>
          );
        })}
      </div>
    </>
  );
}
