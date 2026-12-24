import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { fetchVideoMeta } from "@/lib/youtube.functions";
import { defaultCover, parseYouTubeId } from "@/lib/youtube-id";
import { cn } from "@/lib/utils";

import { AWARD_NUMBERS, awardUrl } from "./awards";

export type EntryDraft = {
  youtubeId: string;
  title: string;
  channel: string;
  description: string;
  coverUrl: string;
  award: number;
};

export function EntryDialog({
  open,
  heading,
  initial,
  saving,
  onClose,
  onSave,
}: {
  open: boolean;
  heading: string;
  initial: EntryDraft;
  saving: boolean;
  onClose: () => void;
  onSave: (draft: EntryDraft) => void;
}) {
  const [link, setLink] = useState("");
  const [draft, setDraft] = useState<EntryDraft>(initial);
  const [note, setNote] = useState<{ tone: "error" | "info"; text: string } | null>(null);
  const lookup = useServerFn(fetchVideoMeta);

  useEffect(() => {
    if (!open) return;
    setDraft(initial);
    setLink(initial.youtubeId);
    setNote(null);
    // Reset only when the dialog opens for another entry.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initial.youtubeId, initial.award]);

  const fetchMeta = useMutation({
    mutationFn: (youtubeId: string) => lookup({ data: { youtubeId } }),
    onSuccess: (result) => {
      if (!result.ok) {
        setNote({
          tone: "error",
          text:
            result.reason === "not_found"
              ? "YouTube не нашёл такое видео. Проверьте ссылку или заполните поля вручную."
              : "YouTube сейчас не отвечает. Попробуйте ещё раз или заполните поля вручную.",
        });
        return;
      }
      const video = result.video;
      setDraft((current) => ({
        ...current,
        youtubeId: video.youtubeId,
        title: video.title,
        channel: video.channel,
        description: video.description || current.description,
        coverUrl: video.coverUrl,
      }));
      setNote({
        tone: "info",
        text:
          video.source === "api"
            ? "Данные получены из YouTube. Их можно поправить вручную."
            : "Название, канал и обложка получены из YouTube. Описание пока вводится вручную: автоматически оно появится после подключения ключа YouTube API.",
      });
    },
    onError: () => setNote({ tone: "error", text: "Не получилось обратиться к YouTube. Попробуйте ещё раз." }),
  });

  function runLookup() {
    const youtubeId = parseYouTubeId(link);
    if (!youtubeId) {
      setNote({ tone: "error", text: "Это не похоже на ссылку или ID видео YouTube." });
      return;
    }
    setNote(null);
    setDraft((current) => ({ ...current, youtubeId }));
    fetchMeta.mutate(youtubeId);
  }

  const ready = /^[A-Za-z0-9_-]{11}$/.test(draft.youtubeId) && draft.title.trim().length > 0;
  const cover = draft.coverUrl.trim() || (draft.youtubeId ? defaultCover(draft.youtubeId) : "");

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{heading}</DialogTitle>
          <DialogDescription>Вставьте ссылку или ID — данные подтянутся из YouTube, затем их можно изменить.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="entry-link">Ссылка YouTube или ID видео</Label>
            <div className="flex gap-2">
              <Input
                id="entry-link"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="https://youtu.be/…"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    runLookup();
                  }
                }}
              />
              <Button type="button" variant="secondary" onClick={runLookup} disabled={fetchMeta.isPending}>
                {fetchMeta.isPending ? "Ищем…" : "Получить данные"}
              </Button>
            </div>
            {note ? (
              <p role="status" className={cn("text-sm", note.tone === "error" ? "text-destructive" : "text-muted-foreground")}>
                {note.text}
              </p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_200px]">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="entry-title">Название</Label>
                <Input
                  id="entry-title"
                  maxLength={200}
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="entry-channel">Канал</Label>
                <Input
                  id="entry-channel"
                  maxLength={200}
                  value={draft.channel}
                  onChange={(e) => setDraft({ ...draft, channel: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <span className="text-sm font-medium">Обложка</span>
              {cover ? (
                <img src={cover} alt="Обложка видео" className="aspect-video w-full rounded-xl border border-border object-cover" />
              ) : (
                <div className="flex aspect-video w-full items-center justify-center rounded-xl bg-muted text-xs text-muted-foreground">
                  Появится после ссылки
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="entry-cover">Адрес своей обложки (необязательно)</Label>
            <Input
              id="entry-cover"
              maxLength={500}
              value={draft.coverUrl}
              onChange={(e) => setDraft({ ...draft, coverUrl: e.target.value })}
              placeholder="Пусто — обложка YouTube"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="entry-description">Описание</Label>
            <Textarea
              id="entry-description"
              rows={4}
              maxLength={5000}
              value={draft.description}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            />
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Статуэтка</legend>
            <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
              {AWARD_NUMBERS.map((number) => (
                <button
                  key={number}
                  type="button"
                  aria-pressed={draft.award === number}
                  aria-label={`Статуэтка ${number}`}
                  onClick={() => setDraft({ ...draft, award: number })}
                  className={cn(
                    "flex flex-col items-center rounded-xl border-2 bg-muted p-1 transition-colors",
                    draft.award === number ? "border-foreground bg-accent" : "border-transparent hover:border-border",
                  )}
                >
                  <img src={awardUrl(number)} alt="" className="h-14 w-full object-contain" />
                  <span className="text-xs font-semibold">{number}</span>
                </button>
              ))}
            </div>
          </fieldset>
        </div>

        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onClose}>
            Отмена
          </Button>
          <Button
            type="button"
            disabled={!ready || saving}
            onClick={() =>
              onSave({
                ...draft,
                title: draft.title.trim(),
                channel: draft.channel.trim(),
                description: draft.description.trim(),
                coverUrl: draft.coverUrl.trim() === defaultCover(draft.youtubeId) ? "" : draft.coverUrl.trim(),
              })
            }
          >
            {saving ? "Сохраняем…" : "Сохранить в черновик"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
