import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { api, currentUser } from "../services/cloudApi";
const schema = z.object({
  category: z.enum(["bug", "suggestion", "other"]),
  message: z.string().trim().min(10, "Write at least 10 characters.").max(2000),
});
type Form = z.infer<typeof schema>;
type Turnstile = {
  render: (
    element: HTMLElement,
    options: {
      sitekey: string;
      action: string;
      callback: (token: string) => void;
      "expired-callback": () => void;
      "error-callback": () => void;
    },
  ) => string;
  remove: (id: string) => void;
  reset: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}
export function FeedbackPage() {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { category: "suggestion", message: "" },
  });
  const [signedIn, setSignedIn] = useState(false),
    [siteKey, setSiteKey] = useState(""),
    [token, setToken] = useState(""),
    [message, setMessage] = useState(""),
    [ready, setReady] = useState(false);
  const mount = useRef<HTMLDivElement>(null);
  const widgetRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    let active = true;
    void Promise.all([api("/config/public"), currentUser()])
      .then(([config, user]) => {
        if (!active) return;
        const parsed = z
          .object({ turnstileSiteKey: z.string().nullable() })
          .parse(config);
        setSiteKey(parsed.turnstileSiteKey || "");
        setSignedIn(!!user);
        setReady(true);
      })
      .catch(() => {
        if (active) {
          setReady(true);
          setMessage("Feedback service is unavailable.");
        }
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (!siteKey || signedIn) return;
    let widget: string | undefined,
      active = true;
    const render = () => {
      if (active && mount.current && window.turnstile && !widget)
        widget = widgetRef.current = window.turnstile.render(mount.current, {
          sitekey: siteKey,
          action: "feedback",
          callback: setToken,
          "expired-callback": () => setToken(""),
          "error-callback": () => setMessage("Verification could not load."),
        });
    };
    let script = document.querySelector<HTMLScriptElement>(
      "script[data-cvpilot-turnstile]",
    );
    if (!script) {
      script = document.createElement("script");
      script.dataset.cvpilotTurnstile = "true";
      script.src =
        "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      document.head.appendChild(script);
    }
    script.addEventListener("load", render);
    render();
    return () => {
      active = false;
      script?.removeEventListener("load", render);
      if (widget) window.turnstile?.remove(widget);
      widgetRef.current = undefined;
    };
  }, [siteKey, signedIn]);
  async function submit(data: Form) {
    setMessage("");
    try {
      await api(
        signedIn ? "/feedback" : "/feedback/public",
        "POST",
        signedIn ? data : { ...data, token },
      );
      reset();
      setMessage("Feedback received. Thank you.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not send feedback.");
    } finally {
      if (!signedIn) {
        setToken("");
        if (widgetRef.current) window.turnstile?.reset(widgetRef.current);
      }
    }
  }
  return (
    <div className="info-page">
      <div className="eyebrow">CVPILOT</div>
      <h1>Share feedback</h1>
      <p>
        Report a problem or suggest an improvement. Do not include resume
        content or other sensitive information.
      </p>
      <form className="panel form-stack" onSubmit={handleSubmit(submit)}>
        <label>
          Category
          <select {...register("category")}>
            <option value="suggestion">Suggestion</option>
            <option value="bug">Bug</option>
            <option value="other">Other</option>
          </select>
        </label>
        <label>
          Message
          <textarea rows={5} maxLength={2000} {...register("message")} />
        </label>
        {errors.message && <p role="alert">{errors.message.message}</p>}
        {!signedIn && siteKey && <div ref={mount} />}
        {ready && !signedIn && !siteKey && (
          <p>Public feedback is not configured on this server.</p>
        )}
        <button
          className="primary"
          disabled={!ready || isSubmitting || (!signedIn && !token)}
        >
          {isSubmitting ? "Sending…" : "Send feedback"}
        </button>
        <p role="status">{message}</p>
      </form>
    </div>
  );
}
