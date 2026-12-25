import { useAuth } from "@/hooks/use-auth";

export type AdminSession =
  | { status: "loading" }
  | { status: "signed-out" }
  | { status: "denied"; email: string }
  | { status: "admin"; email: string };

/** Who is signed in, and whether the database says they are the administrator. */
export function useAdminSession(): AdminSession {
  const auth = useAuth();
  if (auth.status === "loading") return { status: "loading" };
  if (!auth.user) return { status: "signed-out" };
  if (auth.isAdmin === undefined) return { status: "loading" };
  const email = auth.user.email ?? "";
  return auth.isAdmin ? { status: "admin", email } : { status: "denied", email };
}
