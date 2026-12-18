"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/app/supabaseClient";
import AuthBrand from "@/app/components/AuthBrand";
import ResetRequestModal from "@/component/auth/ResetRequestModal";

export default function HomePage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [guestName, setGuestName] = useState("Guest" + String(Math.floor(Math.random() * 10000)).padStart(4, "0"));
  const [showGuestForm, setShowGuestForm] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  const handleLogin = async () => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setError(error.message);
    else router.push("/");
  };

  const handlePlayAsGuest = async () => {
    const name = guestName.trim();
    if (name.length < 1 || name.length > 20) { setError("Pick a name between 1 and 20 characters"); return; }
    const { error } = await supabase.auth.signInAnonymously({ options: { data: { username: name } } });
    if (error) { setError(error.message); return; }
    router.push("/");
  };

  return (
    <main className="auth-page">
      <title>Log in</title>
      <AuthBrand />
      <div className="auth-panel">
        <div className="auth-card">
          <h2 className="font-display text-3xl">Log in</h2>
          {error && <p className="mt-1 text-sm text-[#9e9393]">{error}</p>}
          <form
            onSubmit={(e) => { e.preventDefault(); handleLogin(); }}
            className="mt-6 grid gap-4"
          >
            <label className="crud-field">
              <span>Email</span>
              <input type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <label className="crud-field">
              <span className="flex justify-between">Password <button type="button" onClick={(e) => { e.preventDefault(); setResetOpen(true); }} className="auth-link text-xs">Forgot password?</button></span>
              <input type="password" required autoComplete="current-password" minLength={6} placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </label>
            <button type="submit" className="primary-action auth-submit w-full">
              Log in
            </button>
          </form>

          <div className="mt-4 flex justify-between text-sm">
            <button type="button" onClick={() => router.push("/signup")} className="auth-link !text-white">Sign Up</button>
            <button type="button" onClick={() => setShowGuestForm(!showGuestForm)} className="auth-link !text-white">Play as Guest</button>
          </div>

          {showGuestForm && (
            <div className="mt-4 grid gap-3">
              <label className="crud-field">
                <span>Display Name</span>
                <input type="text" required maxLength={20} value={guestName} onChange={(e) => setGuestName(e.target.value)} autoFocus />
              </label>
              <button type="button" onClick={handlePlayAsGuest} className="primary-action auth-submit w-full">
                Join as {guestName.trim() || "Guest"}
              </button>
            </div>
          )}

          {resetOpen && <ResetRequestModal email={email} onClose={() => setResetOpen(false)} />}
        </div>
      </div>
    </main>
  );
}
