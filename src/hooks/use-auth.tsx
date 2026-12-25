import type { User } from "@supabase/supabase-js";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { supabase } from "@/integrations/supabase/client";

export type Profile = { displayName: string; avatarPath: string };

type AuthState = {
  status: "loading" | "signed-out" | "signed-in";
  user: User | null;
  // undefined while the database has not answered yet.
  isAdmin: boolean | undefined;
  profile: Profile | undefined;
  avatarUrl: string | null;
  /** The name to show: the profile's, else the part of the email before @. */
  name: string;
  signOut: (to?: "/" | "/console") => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export const profileKey = (userId: string) => ["profile", userId] as const;

async function loadProfile(userId: string): Promise<Profile> {
  const { data, error } = await supabase.from("profiles").select("display_name, avatar_path").eq("id", userId).maybeSingle();
  if (error) throw error;
  if (data) return { displayName: data.display_name, avatarPath: data.avatar_path };
  // Accounts older than profiles get theirs on first visit.
  const created = await supabase.from("profiles").upsert({ id: userId });
  if (created.error) throw created.error;
  return { displayName: "", avatarPath: "" };
}

// The one place that listens to sign-in changes; everything else reads useAuth().
export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null | undefined>(undefined);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      void router.invalidate();
      if (event !== "SIGNED_OUT") void queryClient.invalidateQueries();
    });
    void supabase.auth.getSession().then(({ data: current }) => setUser(current.session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, [router, queryClient]);

  const userId = user?.id;
  const admin = useQuery({
    queryKey: ["role", "admin", userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("has_role", { _user_id: userId!, _role: "admin" });
      return !error && data === true;
    },
  });
  const profile = useQuery({
    queryKey: profileKey(userId ?? ""),
    enabled: Boolean(userId),
    queryFn: () => loadProfile(userId!),
  });
  const avatarPath = profile.data?.avatarPath ?? "";
  const avatar = useQuery({
    queryKey: ["avatar", avatarPath],
    enabled: avatarPath !== "",
    staleTime: 50 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("avatars").createSignedUrl(avatarPath, 3600);
      if (error) throw error;
      return data.signedUrl;
    },
  });

  const signOut = useCallback(
    async (to: "/" | "/console" = "/") => {
      await queryClient.cancelQueries();
      queryClient.clear();
      await supabase.auth.signOut();
      await router.navigate({ to, replace: true });
    },
    [queryClient, router],
  );

  const value = useMemo<AuthState>(
    () => ({
      status: user === undefined ? "loading" : user ? "signed-in" : "signed-out",
      user: user ?? null,
      isAdmin: user ? admin.data : false,
      profile: user ? profile.data : undefined,
      avatarUrl: user && avatarPath ? (avatar.data ?? null) : null,
      name: profile.data?.displayName || (user?.email ?? "").split("@")[0] || "",
      signOut,
    }),
    [user, admin.data, profile.data, avatar.data, avatarPath, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth needs AuthProvider");
  return value;
}
