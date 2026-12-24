import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";

export function SignIn() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "error" | "info"; text: string } | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) {
        setMessage({
          tone: "error",
          text: /confirm/i.test(error.message)
            ? "Почта ещё не подтверждена. Откройте письмо и перейдите по ссылке."
            : "Не получилось войти. Проверьте почту и пароль.",
        });
      }
    } else {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { emailRedirectTo: window.location.origin },
      });
      if (error) {
        setMessage({ tone: "error", text: "Не получилось создать аккаунт. Пароль должен быть не короче 6 символов." });
      } else if (!data.session) {
        setMessage({ tone: "info", text: "Мы отправили письмо. Перейдите по ссылке в нём, затем войдите." });
        setMode("in");
      }
    }
    setBusy(false);
  }

  return (
    <div className="mx-auto w-full max-w-sm rounded-3xl border border-border bg-card p-6 shadow-lg">
      <h1 className="font-display text-2xl font-extrabold">Вход в консоль</h1>
      <p className="mt-2 text-sm text-muted-foreground">Консоль открыта только администратору PULSE.</p>
      <Tabs value={mode} onValueChange={(value) => setMode(value === "up" ? "up" : "in")} className="mt-5">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="in">Вход</TabsTrigger>
          <TabsTrigger value="up">Первый вход</TabsTrigger>
        </TabsList>
      </Tabs>
      <form onSubmit={submit} className="mt-5 space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">Почта</Label>
          <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">{mode === "in" ? "Пароль" : "Придумайте пароль"}</Label>
          <Input
            id="password"
            type="password"
            autoComplete={mode === "in" ? "current-password" : "new-password"}
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {message ? (
          <p role="status" className={message.tone === "error" ? "text-sm text-destructive" : "text-sm text-foreground"}>
            {message.text}
          </p>
        ) : null}
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? "Подождите…" : mode === "in" ? "Войти" : "Создать аккаунт администратора"}
        </Button>
      </form>
    </div>
  );
}
