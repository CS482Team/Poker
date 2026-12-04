"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/app/supabaseClient";
import AuthBrand from "@/app/components/AuthBrand";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [hasSession, setHasSession] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setHasSession(Boolean(data.session));
      setReady(true);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") {
        setHasSession(Boolean(session));
        setReady(true);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("Passwords don't match.");
      return;
    }
    setSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setError(error.message);
        return;
      }
      setDone(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="auth-page">
      <title>Reset password</title>
      <AuthBrand />
      <div className="auth-panel">
        <div className="auth-card">
          <h2 className="font-display text-3xl">Reset password</h2>
          {!ready ? (
            <p className="mt-3 text-[15px] text-[#b5a9a9]">One moment…</p>
          ) : done ? (
            <div className="mt-6 grid gap-4">
              <p role="status" className="text-[15px] text-[#c9bcbc]">
                Your password has been updated.
              </p>
              <button type="button" onClick={() => router.replace("/")} className="primary-action w-full">
                Continue
              </button>
            </div>
          ) : !hasSession ? (
            <div className="mt-6 grid gap-4">
              <p role="alert" className="text-[15px] text-[#b5a9a9]">
                This password reset link is invalid or has expired. Request a new one from the sign-in page.
              </p>
              <button type="button" onClick={() => router.replace("/login")} className="primary-action w-full">
                Back to sign in
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 grid gap-4">
              {error && (
                <p role="alert" className="text-sm text-red-300">
                  {error}
                </p>
              )}
              <label className="crud-field">
                <span>New password</span>
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  placeholder="New password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
              <label className="crud-field">
                <span>Confirm password</span>
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  placeholder="Confirm password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </label>
              <button type="submit" disabled={saving} className="primary-action auth-submit w-full">
                {saving ? "Updating…" : "Update password"}
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
