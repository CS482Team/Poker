"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/app/supabaseClient";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [error, setError] = useState("");

  useEffect(() => {
    const finish = async () => {
      const params = new URLSearchParams(location.search);
      const hashParams = new URLSearchParams(location.hash.startsWith("#") ? location.hash.slice(1) : location.hash);
      const code = params.get("code");
      const tokenHash = params.get("token_hash");
      const type = params.get("type") ?? hashParams.get("type");
      const next = params.get("next");
      const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : null;
      const errorDescription = params.get("error_description") ?? hashParams.get("error_description");

      if (errorDescription) {
        setError(errorDescription);
        return;
      }

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          setError(error.message);
          return;
        }
      } else if (tokenHash && type) {
        const { error } = await supabase.auth.verifyOtp({
          type: type as "signup" | "email" | "recovery" | "invite" | "magiclink" | "email_change",
          token_hash: tokenHash,
        });
        if (error) {
          setError(error.message);
          return;
        }
      }

      const { data } = await supabase.auth.getSession();
      if (data.session) router.replace(safeNext ?? (type === "recovery" ? "/auth/reset-password" : "/"));
      else setError("We couldn't confirm your account. Try signing in again.");
    };
    finish();
  }, [router]);

  return (
    <main className="auth-page">
      <title>Confirming your account</title>
      <div className="auth-panel">
        <div className="auth-card">
          <h2 className="font-display text-3xl">{error ? "Confirmation failed" : "Confirming your account"}</h2>
          <p className="mt-3 text-[15px] text-[#b5a9a9]">{error || "One moment…"}</p>
          {error && (
            <button type="button" onClick={() => router.replace("/login")} className="primary-action mt-6 w-full">
              Back to sign in
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
