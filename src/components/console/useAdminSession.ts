import type { Session } from "@supabase/supabase-js";
import { useEffect, useState } from "react";

import { supabase } from "@/integrations/supabase/client";

export type AdminSession =
  | { status: "loading" }
  | { status: "signed-out" }
  | { status: "denied"; email: string }
  | { status: "admin"; email: string };

/** Who is signed in, and whether the database says they are the administrator. */
export function useAdminSession(): AdminSession {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [admin, setAdmin] = useState<boolean | undefined>(undefined);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    void supabase.auth.getSession().then(({ data: current }) => setSession(current.session));
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id;
  useEffect(() => {
    setAdmin(undefined);
    if (!userId) return;
    let live = true;
    void supabase.rpc("has_role", { _user_id: userId, _role: "admin" }).then(({ data, error }) => {
      if (live) setAdmin(!error && data === true);
    });
    return () => {
      live = false;
    };
  }, [userId]);

  if (session === undefined) return { status: "loading" };
  if (session === null) return { status: "signed-out" };
  if (admin === undefined) return { status: "loading" };
  const email = session.user.email ?? "";
  return admin ? { status: "admin", email } : { status: "denied", email };
}
