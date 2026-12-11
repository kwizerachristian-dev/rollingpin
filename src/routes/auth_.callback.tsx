import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { safeAuthDestination } from "@/lib/auth";

export const Route = createFileRoute("/auth_/callback")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string | undefined; code?: string | undefined } => ({
    redirect: typeof search["redirect"] === "string" ? search["redirect"] : undefined,
    code: typeof search["code"] === "string" ? search["code"] : undefined,
  }),
  head: () => ({ meta: [{ title: "Finishing sign in — The Rolling Pin Bakery" }, { name: "robots", content: "noindex,nofollow" }] }),
  component: AuthCallback,
});

function AuthCallback() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    async function finishAuth() {
      try {
        if (search.code) {
          await supabase.auth.exchangeCodeForSession(search.code);
        }
        const { data } = await supabase.auth.getSession();
        if (!active) return;
        if (data.session) {
          await navigate({ to: safeAuthDestination(search.redirect), replace: true });
        } else {
          setFailed(true);
        }
      } catch {
        if (active) setFailed(true);
      }
    }
    void finishAuth();
    return () => {
      active = false;
    };
  }, [navigate, search.code, search.redirect]);

  return (
    <div className="mx-auto max-w-xl px-5 py-48 text-center">
      <p className="eyebrow text-brass">Customer account</p>
      <h1 className="mt-5 text-5xl">{failed ? "Sign in could not be completed." : "Finishing your sign in…"}</h1>
      {failed && (
        <Link to="/auth" className="eyebrow mt-8 inline-block border-b border-brass pb-1">
          Return to login
        </Link>
      )}
    </div>
  );
}
