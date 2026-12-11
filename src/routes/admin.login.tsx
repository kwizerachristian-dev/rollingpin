import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { AuthSocialButtons } from "@/components/site/AuthSocialButtons";
import { PageHero } from "@/components/site/PageHero";
import { Button } from "@/components/ui/button";
import { useAuthUser } from "@/hooks/use-auth-user";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin/login")({
  head: () => ({
    meta: [
      { title: "Administrator Login — The Rolling Pin Bakery" },
      { name: "description", content: "Secure administrator access for The Rolling Pin Bakery." },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AdminLogin,
});

function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const { user } = useAuthUser();
  const navigate = useNavigate();

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    if (signInError) setError("The administrator email or password was not accepted.");
    else await navigate({ to: "/admin" });
    setPending(false);
  }

  return (
    <>
      <PageHero eyebrow="Restricted access" title={<>Administrator <em className="text-brass">login.</em></>}>
        Administrator permissions are verified on the server after signing in with email and password or Google.
      </PageHero>
      <section className="mx-auto max-w-xl px-5 pb-28">
        {user ? (
          <div className="border hairline bg-card p-8 text-center">
            <p className="text-muted-foreground">Signed in as {user.email}</p>
            <Link to="/admin" className="eyebrow mt-6 inline-block bg-primary px-6 py-3 text-primary-foreground">
              Continue to administration
            </Link>
          </div>
        ) : (
          <div className="border hairline bg-card p-8">
            <AuthSocialButtons redirectPath="/admin" onError={setError} />
            <div className="my-7 flex items-center gap-4">
              <span className="h-px flex-1 bg-border" />
              <span className="eyebrow text-muted-foreground">Or email &amp; password</span>
              <span className="h-px flex-1 bg-border" />
            </div>
            <form onSubmit={(event) => void submit(event)}>
              <div className="space-y-5">
                <label className="block">
                  <span className="eyebrow text-muted-foreground">Email</span>
                  <input
                    required
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="mt-2 w-full border-b border-foreground/30 bg-transparent py-3 outline-none focus:border-brass"
                  />
                </label>
                <label className="block">
                  <span className="eyebrow text-muted-foreground">Password</span>
                  <input
                    required
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="mt-2 w-full border-b border-foreground/30 bg-transparent py-3 outline-none focus:border-brass"
                  />
                </label>
              </div>
              {error && (
                <p role="alert" className="mt-5 text-sm text-destructive">
                  {error}
                </p>
              )}
              <Button disabled={pending} className="eyebrow mt-8 h-auto w-full bg-primary py-4 text-primary-foreground">
                {pending ? "Signing in…" : "Sign in securely"}
              </Button>
              <p className="mt-6 text-center text-xs text-muted-foreground">
                <Link to="/auth" className="underline decoration-brass underline-offset-4">
                  Customer login instead
                </Link>
              </p>
            </form>
          </div>
        )}
      </section>
    </>
  );
}
