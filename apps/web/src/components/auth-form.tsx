import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@shadcn/ui/components/dialog";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { createAuthClient } from "better-auth/react";
import { Icon } from "@iconify/react";
import { Button } from "@shadcn/ui/components/button";
import { Input } from "@shadcn/ui/components/input";
import { m } from "@/paraglide/messages";
import { localizeHref } from "@/paraglide/runtime";
import { orpc } from "@/utils/orpc";

const authClient = createAuthClient();
type TurnstileApi = {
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
  reset: (id?: string) => void;
  remove: (id: string) => void;
};
declare global {
  // The external browser API augments the built-in Window declaration.
  // oxlint-disable-next-line typescript/consistent-type-definitions
  interface Window {
    turnstile?: TurnstileApi;
  }
}

function Turnstile({ siteKey, onToken }: { siteKey: string; onToken: (value: string) => void }) {
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let id: string | undefined;
    let cancelled = false;
    const render = () => {
      if (cancelled || !container.current || !window.turnstile || id !== undefined) return;
      id = window.turnstile.render(container.current, {
        sitekey: siteKey,
        action: "auth",
        callback: onToken,
        "expired-callback": () => onToken(""),
        "error-callback": () => onToken(""),
      });
    };
    let script = document.querySelector<HTMLScriptElement>(
      'script[src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"]',
    );
    if (window.turnstile) render();
    else {
      if (!script) {
        script = document.createElement("script");
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        document.head.appendChild(script);
      }
      script.addEventListener("load", render);
    }
    return () => {
      cancelled = true;
      script?.removeEventListener("load", render);
      if (id !== undefined) window.turnstile?.remove(id);
    };
  }, [siteKey, onToken]);
  return <div ref={container} />;
}

function AuthForm({ callbackURL }: { callbackURL: string }) {
  const features = useQuery(orpc.features.queryOptions());
  const [emailOpen, setEmailOpen] = useState(false);
  const [mode, setMode] = useState<"signin" | "signup" | "reset">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const siteKey = features.data?.turnstileSiteKey;
  const actionLabel =
    mode === "signup"
      ? m["auth.signup"]()
      : mode === "reset"
        ? m["auth.reset"]()
        : m["auth.signin"]();
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (pending || !features.data) return;
    setError("");
    setMessage("");
    if (siteKey && !token) {
      setError(m["auth.verificationRequired"]());
      return;
    }
    setPending(true);
    const headers = token ? { "x-captcha-response": token } : undefined;
    try {
      const result =
        mode === "signin"
          ? await authClient.signIn.email({ email, password }, { headers })
          : mode === "signup"
            ? await authClient.signUp.email({ email, password, name }, { headers })
            : await authClient.requestPasswordReset(
                {
                  email,
                  redirectTo: new URL(localizeHref("/reset-password"), location.origin).href,
                },
                { headers },
              );
      if (result.error) throw new Error(result.error.message);
      if (mode === "reset") setMessage(m["auth.checkEmail"]());
      else location.href = callbackURL;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setPending(false);
      setToken("");
      if (siteKey) window.turnstile?.reset();
    }
  }

  function changeMode(next: typeof mode) {
    setMode(next);
    setError("");
    setMessage("");
  }

  async function signInWithGoogle() {
    setPending(true);
    setError("");
    try {
      const result = await authClient.signIn.social({ provider: "google", callbackURL });
      if (result.error) setError(result.error.message ?? m["auth.failed"]());
    } catch {
      setError(m["auth.failed"]());
    } finally {
      setPending(false);
    }
  }

  const chooseMethod = features.data?.google && !emailOpen;
  return (
    <div className="grid min-w-0 gap-4">
      <DialogTitle className="pe-7 text-2xl font-semibold">{actionLabel}</DialogTitle>
      {features.isPending ? <span role="status">{m["auth.pending"]()}</span> : null}
      {chooseMethod ? (
        <>
          <Button
            size="lg"
            className="min-h-12 gap-2.5 font-semibold"
            disabled={pending}
            onClick={signInWithGoogle}
          >
            <span className="grid size-7 place-items-center rounded-full bg-background">
              <Icon icon="logos:google-icon" aria-hidden className="size-5" />
            </span>
            {pending ? m["auth.pending"]() : m["auth.google"]()}
          </Button>
          <div className="flex items-center gap-3 text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            {m["auth.or"]()}
            <span className="h-px flex-1 bg-border" />
          </div>
          <Button
            variant="outline"
            size="lg"
            className="min-h-12 gap-2.5"
            disabled={pending}
            onClick={() => {
              changeMode("signin");
              setEmailOpen(true);
            }}
          >
            <Icon icon="lucide:mail" aria-hidden className="size-5" />
            {m["auth.withEmail"]()}
          </Button>
        </>
      ) : features.data ? (
        <>
          <form className="grid gap-3" onSubmit={submit}>
            {mode === "signup" ? (
              <label className="field">
                {m["auth.name"]()}
                <Input
                  autoComplete="name"
                  required
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </label>
            ) : null}
            <label className="field">
              {m["auth.email"]()}
              <Input
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
            {mode !== "reset" ? (
              <label className="field">
                {m["auth.password"]()}
                <Input
                  type="password"
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  minLength={8}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </label>
            ) : null}
            {siteKey ? <Turnstile siteKey={siteKey} onToken={setToken} /> : null}
            <Button type="submit" disabled={pending || !features.data}>
              {pending ? m["auth.pending"]() : actionLabel}
            </Button>
          </form>
          {message ? <p role="status">{message}</p> : null}
          <div className="flex flex-wrap justify-between gap-2">
            {mode === "signin" ? (
              <>
                <Button variant="link" disabled={pending} onClick={() => changeMode("signup")}>
                  {m["auth.signup"]()}
                </Button>
                {features.data.email ? (
                  <Button variant="ghost" disabled={pending} onClick={() => changeMode("reset")}>
                    {m["auth.reset"]()}
                  </Button>
                ) : null}
              </>
            ) : (
              <Button variant="link" disabled={pending} onClick={() => changeMode("signin")}>
                {m["auth.backToSignIn"]()}
              </Button>
            )}
          </div>
          {features.data.google && mode === "signin" ? (
            <Button
              variant="ghost"
              disabled={pending}
              onClick={() => {
                changeMode("signin");
                setToken("");
                setEmailOpen(false);
              }}
            >
              <Icon icon="lucide:arrow-left" aria-hidden />
              {m["auth.methods"]()}
            </Button>
          ) : null}
        </>
      ) : null}
      {error || features.error ? (
        <p className="error" role="alert">
          {error || features.error?.message}
        </p>
      ) : null}
      {features.isError ? (
        <Button variant="outline" onClick={() => void features.refetch()}>
          {m["common.retry"]()}
        </Button>
      ) : null}
    </div>
  );
}

export function LoginContent() {
  return (
    <DialogContent closeLabel={m["app.close"]()} className="sm:max-w-sm">
      <AuthForm callbackURL={localizeHref("/app")} />
    </DialogContent>
  );
}

export function LoginButton({ navigation = false }: { navigation?: boolean }) {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant={navigation ? "ghost" : "default"} />}>
        {navigation ? m["nav.login"]() : m["auth.signin"]()}
      </DialogTrigger>
      <LoginContent />
    </Dialog>
  );
}
