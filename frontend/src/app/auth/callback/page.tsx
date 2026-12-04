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
      const code = params.get("code");
      const tokenHash = params.get("token_hash");
      const type = params.get("type");

      if (params.get("error_description")) {
        setError(params.get("error_description") as string);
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
      if (data.session) router.replace("/");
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
