// The video ID in a YouTube link or a bare ID; null when the text holds neither.
export function parseYouTubeId(input: string): string | null {
  const text = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(text)) return text;
  const match =
    /youtu\.be\/([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/.exec(text) ??
    /[?&]v=([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/.exec(text) ??
    /youtube\.com\/(?:shorts|embed|live|v)\/([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/.exec(text);
  return match?.[1] ?? null;
}

export function defaultCover(youtubeId: string): string {
  return `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`;
}
