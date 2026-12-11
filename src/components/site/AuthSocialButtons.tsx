import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import type { AuthDestination } from "@/lib/auth";

export function AuthSocialButtons({
  redirectPath,
  onError,
}: {
  redirectPath: AuthDestination;
  onError: (message: string) => void;
}) {
  const [pending, setPending] = useState(false);
  const navigate = useNavigate();

  async function signInWithGoogle() {
    setPending(true);
    onError("");
    const redirectUri = `${window.location.origin}/auth/callback?redirect=${encodeURIComponent(redirectPath)}`;
    const supabaseUrl =
      (import.meta.env["VITE_SUPABASE_URL"] as string | undefined) ?? "";

    try {
      // On direct Supabase projects, use standard Supabase Google OAuth PKCE flow.
      if (!supabaseUrl || !supabaseUrl.includes(".lovable.cloud")) {
        const { data, error } = await supabase.auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo: redirectUri },
        });
        if (error) throw error;
        if (data?.url) return;
        await navigate({ to: redirectPath });
        return;
      }

      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: redirectUri,
      });
      if (result.error) {
        onError("Google sign-in could not be completed. Please try again or use email and password.");
        setPending(false);
        return;
      }
      if (result.redirected) return;
      await navigate({ to: redirectPath });
    } catch {
      onError("Google sign-in could not be completed. Please verify Google OAuth in Supabase or sign in with email.");
      setPending(false);
    }
  }

  return (
    <div className="grid gap-3">
      <Button
        type="button"
        variant="outline"
        className="h-12 w-full border font-sans text-sm font-medium"
        style={{ backgroundColor: "#FFFFFF", color: "#1F1F1F", borderColor: "#747775" }}
        disabled={pending}
        onClick={() => void signInWithGoogle()}
      >
        <svg aria-hidden="true" className="size-[18px]" viewBox="0 0 24 24">
          <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
          <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
          <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
          <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
        </svg>
        {pending ? "Connecting to Google…" : "Continue with Google"}
      </Button>
    </div>
  );
}
