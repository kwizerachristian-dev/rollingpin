import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AuthSocialButtons } from "@/components/site/AuthSocialButtons";
import { PageHero } from "@/components/site/PageHero";
import { Button } from "@/components/ui/button";
import { useAuthUser } from "@/hooks/use-auth-user";
import { useSignOut } from "@/hooks/use-sign-out";
import { supabase } from "@/integrations/supabase/client";
import { verifyAdminRole } from "@/lib/account.functions";
import { useI18n } from "@/lib/i18n";
import { safeAuthDestination } from "@/lib/auth";

type AuthSearch = { redirect?: string | undefined };
type Mode = "login" | "register" | "forgot";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): AuthSearch => ({ redirect: typeof search["redirect"] === "string" ? search["redirect"] : undefined }),
  head: () => ({
    meta: [
      { title: "Login or Register — The Rolling Pin Bakery" },
      { name: "description", content: "Sign in or create a customer account to order from The Rolling Pin Bakery and view your order history." },
      { property: "og:title", content: "Customer Login — The Rolling Pin Bakery" },
      { property: "og:description", content: "Access your bakery customer account and orders." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const search = Route.useSearch();
  const redirectPath = safeAuthDestination(search.redirect);
  const [mode, setMode] = useState<Mode>("login");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const { user, isLoading } = useAuthUser();
  const adminCheck = useQuery({
    queryKey: ["auth-admin-check", user?.id ?? "anon"],
    queryFn: () => verifyAdminRole(),
    enabled: Boolean(user),
    retry: false,
  });
  const navigate = useNavigate();
  const signOut = useSignOut();
  const { t } = useI18n();

  async function resolveSignedInTarget(): Promise<typeof redirectPath> {
    if (search.redirect && search.redirect !== "/account") return redirectPath;
    try {
      const check = await verifyAdminRole();
      if (check.isAdmin) return "/admin";
    } catch {
      // Fall back to standard destination
    }
    return redirectPath;
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    setPending(true);
    try {
      if (mode === "forgot") {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
        if (resetError) throw resetError;
        setMessage("Check your email for a secure password-reset link.");
        return;
      }
      if (mode === "register") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin, data: { display_name: displayName.trim() } },
        });
        if (signUpError) throw signUpError;
        if (!data.session) {
          setMessage("Your account is created. Check your email to confirm it before signing in.");
          return;
        }
        toast.success("Your customer account is ready.");
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        if (signInError) throw signInError;
        toast.success("Welcome back.");
      }
      const target = await resolveSignedInTarget();
      await navigate({ to: target });
    } catch {
      setError(mode === "register" ? "Registration could not be completed. Check your details and try again." : mode === "forgot" ? "A reset email could not be sent. Check the address and try again." : "The email or password was not accepted. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <PageHero eyebrow="Customer account" title={<>Welcome to <em className="text-brass">The Rolling Pin.</em></>}>
        Sign in to place bakery orders and keep your order history in one place.
      </PageHero>
      <section className="mx-auto max-w-xl px-5 pb-28">
        {!isLoading && user ? (
          <div className="border hairline bg-card p-8 text-center">
            <p className="eyebrow text-brass">{adminCheck.data?.isAdmin ? "Administrator signed in" : "Signed in"}</p>
            <h2 className="mt-4 text-4xl">{user.email}</h2>
            <p className="mt-4 text-muted-foreground">
              {adminCheck.data?.isAdmin ? "Your administrator and customer account are active." : "Your customer account is active."}
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              {adminCheck.data?.isAdmin && (
                <Link to="/admin" className="eyebrow bg-primary px-6 py-3 text-primary-foreground">
                  Open Admin Dashboard
                </Link>
              )}
              <Link to="/account" className="eyebrow border border-foreground/30 px-6 py-3">
                Open my account
              </Link>
              <button onClick={() => void signOut()} className="eyebrow border border-foreground/30 px-6 py-3">
                Sign out
              </button>
            </div>
          </div>
        ) : (
          <div className="border hairline bg-card p-6 md:p-8">
            <div className="grid grid-cols-2 border hairline">
              <button onClick={() => { setMode("login"); setError(""); setMessage(""); }} className={`eyebrow py-3 ${mode === "login" ? "bg-primary text-primary-foreground" : ""}`}>{t("auth.login")}</button>
              <button onClick={() => { setMode("register"); setError(""); setMessage(""); }} className={`eyebrow py-3 ${mode === "register" ? "bg-primary text-primary-foreground" : ""}`}>{t("auth.register")}</button>
            </div>
            {mode !== "forgot" && <div className="mt-8"><AuthSocialButtons redirectPath={redirectPath} onError={setError} /><div className="my-7 flex items-center gap-4"><span className="h-px flex-1 bg-border" /><span className="eyebrow text-muted-foreground">Or email</span><span className="h-px flex-1 bg-border" /></div></div>}
            <form onSubmit={(event) => void submit(event)} className="space-y-5">
              {mode === "register" && <Field label="Display name" value={displayName} onChange={setDisplayName} autoComplete="name" required />}
              <Field label="Email address" type="email" value={email} onChange={setEmail} autoComplete="email" required />
              {mode !== "forgot" && <Field label="Password" type="password" value={password} onChange={setPassword} autoComplete={mode === "register" ? "new-password" : "current-password"} minLength={8} required />}
              {error && <p role="alert" className="border border-destructive/40 p-3 text-sm text-destructive">{error}</p>}
              {message && <p role="status" className="border border-brass p-3 text-sm text-muted-foreground">{message}</p>}
              <Button disabled={pending} className="eyebrow h-auto w-full bg-primary py-4 text-white transition hover:bg-brand">{pending ? "Please wait…" : mode === "login" ? t("auth.login") : mode === "register" ? t("auth.register") : "Send reset link"}</Button>
            </form>
            <button onClick={() => { setMode(mode === "forgot" ? "login" : "forgot"); setError(""); setMessage(""); }} className="eyebrow mt-6 text-muted-foreground underline decoration-brass underline-offset-4">{mode === "forgot" ? "Back to login" : t("auth.forgot")}</button>
            <p className="mt-8 text-center text-xs text-muted-foreground">Bakery team member? <Link to="/admin/login" className="underline decoration-brass underline-offset-4">Administrator login</Link></p>
          </div>
        )}
      </section>
    </>
  );
}

function Field({ label, value, onChange, type = "text", ...props }: { label: string; value: string; onChange: (value: string) => void; type?: string; autoComplete?: string; required?: boolean; minLength?: number }) {
  return <label className="block"><span className="eyebrow text-muted-foreground">{label}</span><input type={type} value={value} onChange={(event) => onChange(event.target.value)} className="mt-2 w-full border-b border-foreground/30 bg-transparent py-3 outline-none focus:border-brass" {...props} /></label>;
}
