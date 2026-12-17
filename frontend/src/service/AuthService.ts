import { supabase } from "@/app/supabaseClient";

let cachedToken: string | undefined;
let tokenKnown = false;
let subscribed = false;

function ensureSubscribed() {
  if (subscribed || typeof supabase.auth.onAuthStateChange !== "function") return;
  subscribed = true;
  supabase.auth.onAuthStateChange((_event, session) => {
    cachedToken = session?.access_token;
    tokenKnown = true;
  });
}

export async function accessToken(): Promise<string | undefined> {
  ensureSubscribed();
  if (tokenKnown) return cachedToken;
  const { data } = await supabase.auth.getSession();
  cachedToken = data.session?.access_token;
  tokenKnown = true;
  return cachedToken;
}

export function socketAuth(send: (data: { token?: string }) => void) {
  accessToken().then((token) => send({ token }));
}

export async function authHeaders() {
  return { "Content-Type": "application/json", Authorization: `Bearer ${await accessToken()}` };
}
