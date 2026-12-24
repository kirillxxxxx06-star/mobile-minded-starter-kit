import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Eye, LogOut, Pencil, Plus, Send, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { defaultCover } from "@/lib/youtube-id";

import { awardUrl } from "./awards";
import { EntryDialog, type EntryDraft } from "./EntryDialog";

type Entry = EntryDraft & { id: string; place: number };
type Snapshot = { place: number; youtubeId: string; title: string; channel: string; description: string; coverUrl: string; award: number };

const MAX = 10;
const draftKey = ["rating", "draft"] as const;
const publishedKey = ["rating", "published"] as const;

async function loadDraft(): Promise<Entry[]> {
  const { data, error } = await supabase
    .from("rating_entries")
    .select("id, place, youtube_id, title, channel, description, cover_url, award")
    .order("place");
  if (error) throw error;
  return data.map((row) => ({
    id: row.id,
    place: row.place,
    youtubeId: row.youtube_id,
    title: row.title,
    channel: row.channel,
    description: row.description,
    coverUrl: row.cover_url,
    award: row.award,
  }));
}

async function loadPublished(): Promise<{ publishedAt: string; entries: Snapshot[] } | null> {
  const { data, error } = await supabase
    .from("published_ratings")
    .select("entries, published_at")
    .order("published_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return { publishedAt: data.published_at, entries: (data.entries ?? []) as unknown as Snapshot[] };
}

function toSnapshot(entries: Entry[]): Snapshot[] {
  return entries.map(({ place, youtubeId, title, channel, description, coverUrl, award }) => ({
    place,
    youtubeId,
    title,
    channel,
    description,
    coverUrl,
    award,
  }));
}

function sameRating(a: Snapshot[], b: Snapshot[]): boolean {
  const keys = ["place", "youtubeId", "title", "channel", "description", "coverUrl", "award"] as const;
  return a.length === b.length && a.every((entry, i) => keys.every((key) => entry[key] === b[i]?.[key]));
}

export function Console({ email }: { email: string }) {
  const client = useQueryClient();
  const draft = useQuery({ queryKey: draftKey, queryFn: loadDraft });
  const published = useQuery({ queryKey: publishedKey, queryFn: loadPublished });
  const [editing, setEditing] = useState<Entry | "new" | null>(null);
  const [removing, setRemoving] = useState<Entry | null>(null);
  const [preview, setPreview] = useState(false);

  const entries = draft.data ?? [];
  const refresh = () => client.invalidateQueries({ queryKey: ["rating"] });
  const fail = () => toast.error("Не получилось сохранить. Проверьте соединение и попробуйте ещё раз.");

  const save = useMutation({
    mutationFn: async (input: { id: string | null; values: EntryDraft }) => {
      const row = {
        youtube_id: input.values.youtubeId,
        title: input.values.title,
        channel: input.values.channel,
        description: input.values.description,
        cover_url: input.values.coverUrl,
        award: input.values.award,
      };
      const result = input.id
        ? await supabase.from("rating_entries").update(row).eq("id", input.id)
        : await supabase.from("rating_entries").insert({ ...row, place: entries.length + 1 });
      if (result.error) throw result.error;
    },
    onSuccess: () => {
      setEditing(null);
      toast.success("Сохранено в черновик");
      return refresh();
    },
    onError: fail,
  });

  const reorder = useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await supabase.rpc("set_rating_order", { _ids: ids });
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: fail,
  });

  const remove = useMutation({
    mutationFn: async (entry: Entry) => {
      const { error } = await supabase.from("rating_entries").delete().eq("id", entry.id);
      if (error) throw error;
      const rest = entries.filter((item) => item.id !== entry.id).map((item) => item.id);
      const order = await supabase.rpc("set_rating_order", { _ids: rest });
      if (order.error) throw order.error;
    },
    onSuccess: () => {
      setRemoving(null);
      toast.success("Видео убрано из черновика");
      return refresh();
    },
    onError: () => {
      fail();
      return refresh();
    },
  });

  const publish = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("publish_rating");
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Рейтинг опубликован — приложение PULSE уже показывает его");
      return refresh();
    },
    onError: () => toast.error("Не получилось опубликовать. Попробуйте ещё раз."),
  });

  function move(index: number, by: number) {
    const ids = entries.map((entry) => entry.id);
    const target = index + by;
    const a = ids[index];
    const b = ids[target];
    if (a === undefined || b === undefined) return;
    ids[index] = b;
    ids[target] = a;
    reorder.mutate(ids);
  }

  const dirty = published.data !== undefined && !sameRating(toSnapshot(entries), published.data?.entries ?? []);
  const publishedAt = published.data
    ? new Date(published.data.publishedAt).toLocaleString("ru-RU", { dateStyle: "long", timeStyle: "short" })
    : null;
  const usedAwards = new Set(entries.map((entry) => entry.award));
  const freeAward = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].find((number) => !usedAwards.has(number)) ?? entries.length + 1;
  const blank: EntryDraft = { youtubeId: "", title: "", channel: "", description: "", coverUrl: "", award: Math.min(freeAward, 10) };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-3xl font-extrabold tracking-tight">Рейтинг TOP-10</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {draft.isPending || published.isPending
              ? "Загружаем…"
              : dirty
                ? "В черновике есть изменения, которых ещё нет в приложении."
                : publishedAt
                  ? `Опубликовано ${publishedAt}. Черновик совпадает с приложением.`
                  : "Рейтинг ещё не публиковался."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden max-w-48 truncate text-sm text-muted-foreground md:block">{email}</span>
          <Button variant="ghost" size="sm" onClick={() => void supabase.auth.signOut()}>
            <LogOut /> Выйти
          </Button>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => setEditing("new")} disabled={draft.isPending || entries.length >= MAX}>
          <Plus /> Добавить видео
        </Button>
        <Button variant="secondary" onClick={() => setPreview(true)} disabled={entries.length === 0}>
          <Eye /> Предпросмотр
        </Button>
        <Button onClick={() => publish.mutate()} disabled={!dirty || publish.isPending}>
          <Send /> {publish.isPending ? "Публикуем…" : "Опубликовать"}
        </Button>
      </div>
      {entries.length >= MAX ? (
        <p className="mt-2 text-sm text-muted-foreground">В рейтинге десять мест. Чтобы добавить видео, уберите одно из списка.</p>
      ) : null}

      <div className="mt-6 overflow-hidden rounded-3xl border border-border bg-card">
        {draft.isPending ? (
          <div className="space-y-3 p-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-20 w-full rounded-2xl" />
            ))}
          </div>
        ) : draft.isError ? (
          <div className="p-6">
            <p className="font-medium">Не получилось загрузить черновик рейтинга.</p>
            <Button className="mt-3" variant="secondary" onClick={() => void draft.refetch()}>
              Повторить
            </Button>
          </div>
        ) : entries.length === 0 ? (
          <div className="p-6">
            <p className="font-medium">В рейтинге пока нет видео.</p>
            <Button className="mt-3" onClick={() => setEditing("new")}>
              <Plus /> Добавить первое видео
            </Button>
          </div>
        ) : (
          <ol>
            {entries.map((entry, index) => (
              <li
                key={entry.id}
                className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-2 border-b border-border p-3 last:border-b-0 sm:grid-cols-[auto_auto_minmax(0,1fr)_auto] sm:p-4"
              >
                <div className="flex items-center gap-3">
                  <span className="w-10 text-center font-display text-2xl font-extrabold tabular-nums">{entry.place}</span>
                  <img
                    src={awardUrl(entry.award)}
                    alt={`Статуэтка ${entry.award}`}
                    className="h-16 w-12 shrink-0 object-contain"
                  />
                </div>
                <img
                  src={entry.coverUrl || defaultCover(entry.youtubeId)}
                  alt=""
                  loading="lazy"
                  className="hidden aspect-video w-32 shrink-0 rounded-xl border border-border object-cover sm:block"
                />
                <div className="min-w-0">
                  <p className="truncate font-semibold">{entry.title}</p>
                  <p className="truncate text-sm text-muted-foreground">{entry.channel || "Канал не указан"}</p>
                </div>
                <div className="col-span-2 flex shrink-0 items-center justify-end gap-1 sm:col-span-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Поднять «${entry.title}» выше`}
                    disabled={index === 0 || reorder.isPending}
                    onClick={() => move(index, -1)}
                  >
                    <ArrowUp />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Опустить «${entry.title}» ниже`}
                    disabled={index === entries.length - 1 || reorder.isPending}
                    onClick={() => move(index, 1)}
                  >
                    <ArrowDown />
                  </Button>
                  <Button variant="ghost" size="icon" aria-label={`Изменить «${entry.title}»`} onClick={() => setEditing(entry)}>
                    <Pencil />
                  </Button>
                  <Button variant="ghost" size="icon" aria-label={`Удалить «${entry.title}»`} onClick={() => setRemoving(entry)}>
                    <Trash2 className="text-destructive" />
                  </Button>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>

      <EntryDialog
        open={editing !== null}
        heading={editing === "new" ? `Новое видео — место ${entries.length + 1}` : "Изменить видео"}
        initial={editing && editing !== "new" ? editing : blank}
        saving={save.isPending}
        onClose={() => setEditing(null)}
        onSave={(values) => save.mutate({ id: editing && editing !== "new" ? editing.id : null, values })}
      />

      <AlertDialog open={removing !== null} onOpenChange={(open) => (open ? undefined : setRemoving(null))}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Убрать видео из рейтинга?</AlertDialogTitle>
            <AlertDialogDescription>
              «{removing?.title}» исчезнет из черновика, места ниже поднимутся. В приложении это изменится после публикации.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction onClick={() => (removing ? remove.mutate(removing) : undefined)}>Убрать</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={preview} onOpenChange={setPreview}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Предпросмотр черновика</DialogTitle>
            <DialogDescription>Так рейтинг будет выглядеть в приложении после публикации.</DialogDescription>
          </DialogHeader>
          <div className="rounded-3xl bg-primary p-4 text-primary-foreground">
            <p className="font-display text-xl font-extrabold">Тройка лидеров</p>
            <div className="mt-3 space-y-3">
              {entries.slice(0, 3).map((entry) => (
                <div key={entry.id} className="rounded-3xl bg-foreground p-4 text-background">
                  <div className="flex items-end justify-between">
                    <img src={awardUrl(entry.award)} alt={`Статуэтка ${entry.award}`} className="h-28 w-24 object-contain" />
                    <span className={entry.place === 1 ? "font-display text-7xl font-extrabold text-primary" : "font-display text-6xl font-extrabold"}>
                      {entry.place}
                    </span>
                  </div>
                  <img
                    src={entry.coverUrl || defaultCover(entry.youtubeId)}
                    alt=""
                    className="mt-3 aspect-video w-full rounded-xl object-cover"
                  />
                  <p className="mt-3 font-bold">{entry.title}</p>
                  <p className="text-sm opacity-70">{entry.channel}</p>
                </div>
              ))}
            </div>
            {entries.length > 3 ? <p className="mt-6 font-display text-lg font-extrabold">Места 4–10</p> : null}
            <ol className="mt-1">
              {entries.slice(3).map((entry) => (
                <li key={entry.id} className="flex items-center gap-3 py-2">
                  <img src={awardUrl(entry.award)} alt={`Статуэтка ${entry.award}`} className="h-14 w-10 shrink-0 object-contain" />
                  <span className="w-8 shrink-0 font-display text-lg font-extrabold">{entry.place}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{entry.title}</p>
                    <p className="truncate text-sm opacity-70">{entry.channel}</p>
                  </div>
                  <img
                    src={entry.coverUrl || defaultCover(entry.youtubeId)}
                    alt=""
                    className="aspect-video w-20 shrink-0 rounded-lg object-cover"
                  />
                </li>
              ))}
            </ol>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
