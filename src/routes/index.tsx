import { createFileRoute } from "@tanstack/react-router";

import { Console } from "@/components/console/Console";
import { SignIn } from "@/components/console/SignIn";
import { useAdminSession } from "@/components/console/useAdminSession";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "PULSE — консоль администратора" },
      { name: "description", content: "Консоль PULSE: управление рейтингом TOP-10 и публикация в приложение." },
      { property: "og:title", content: "PULSE — консоль администратора" },
      { property: "og:description", content: "Консоль PULSE: управление рейтингом TOP-10 и публикация в приложение." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Index,
});

function Index() {
  const session = useAdminSession();
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="bg-primary text-primary-foreground">
        <div className="mx-auto flex w-full max-w-5xl items-center gap-3 px-4 py-3 sm:px-6">
          <img src="/favicon.png" alt="" className="size-9 rounded-xl" />
          <span className="font-display text-lg font-extrabold tracking-widest">PULSE</span>
          <span className="text-sm font-medium opacity-80">Консоль</span>
        </div>
      </header>
      <main>
        {session.status === "loading" ? (
          <div className="mx-auto w-full max-w-5xl space-y-3 px-4 py-8 sm:px-6">
            <Skeleton className="h-9 w-64" />
            <Skeleton className="h-24 w-full rounded-3xl" />
            <Skeleton className="h-24 w-full rounded-3xl" />
          </div>
        ) : null}
        {session.status === "signed-out" ? (
          <div className="px-4 py-12">
            <SignIn />
          </div>
        ) : null}
        {session.status === "denied" ? (
          <div className="mx-auto w-full max-w-md px-4 py-12">
            <h1 className="font-display text-2xl font-extrabold">Нет доступа</h1>
            <p className="mt-3 text-muted-foreground">
              Аккаунт {session.email} не является администратором PULSE. Войдите с почтой администратора.
            </p>
            <Button className="mt-5" variant="secondary" onClick={() => void supabase.auth.signOut()}>
              Выйти
            </Button>
          </div>
        ) : null}
        {session.status === "admin" ? <Console email={session.email} /> : null}
      </main>
    </div>
  );
}
