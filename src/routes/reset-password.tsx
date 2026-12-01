import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PageHero } from "@/components/site/PageHero";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [{ title: "Reset Password — The Rolling Pin Bakery" }, { name: "description", content: "Choose a new password for your Rolling Pin Bakery customer account." }, { name: "robots", content: "noindex,nofollow" }] }),
  component: ResetPassword,
});

function ResetPassword() {
  const [ready, setReady] = useState(false);
  const [valid, setValid] = useState(false);
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const recovery = new URLSearchParams(window.location.hash.replace(/^#/, "")).get("type") === "recovery";
    void supabase.auth.getSession().then(({ data }) => { setValid(recovery && Boolean(data.session)); setReady(true); });
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) setError("The password could not be updated. Use at least 8 characters and try again.");
    else {
      toast.success("Your password has been updated.");
      await navigate({ to: "/account", replace: true });
    }
    setPending(false);
  }

  return <><PageHero eyebrow="Account security" title={<>Choose a <em className="text-brass">new password.</em></>} /><section className="mx-auto max-w-xl px-5 pb-28">{!ready ? <p className="text-muted-foreground">Checking your reset link…</p> : valid ? <form onSubmit={(event) => void submit(event)} className="border hairline bg-card p-8"><label className="block"><span className="eyebrow text-muted-foreground">New password</span><input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-3 w-full border-b border-foreground/30 bg-transparent py-3 outline-none focus:border-brass" /></label>{error && <p role="alert" className="mt-5 text-sm text-destructive">{error}</p>}<Button disabled={pending} className="eyebrow mt-8 h-auto w-full bg-primary py-4 text-primary-foreground">{pending ? "Updating…" : "Update password"}</Button></form> : <div className="border hairline p-8 text-center"><p className="text-muted-foreground">This reset link is invalid, incomplete, or has expired.</p><Link to="/auth" className="eyebrow mt-6 inline-block border-b border-brass">Request another link</Link></div>}</section></>;
}
