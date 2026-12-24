// What the person typed into search: a YouTube link, a bare video ID, or a title.

const ID = /^[A-Za-z0-9_-]{11}$/;

/** True when the text is meant as a link, even a broken one. */
export function looksLikeLink(input: string): boolean {
  const text = input.trim();
  return /^https?:\/\//i.test(text) || /(youtube\.com|youtu\.be)/i.test(text);
}

/** The video ID in a YouTube link or a bare ID; null for a title or a link without a video. */
export function parseVideoId(input: string): string | null {
  const text = input.trim();
  if (!text) return null;
  if (looksLikeLink(text)) {
    const short = /youtu\.be\/([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/.exec(text);
    if (short) return short[1];
    const query = /[?&]v=([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/.exec(text);
    if (query) return query[1];
    const path = /youtube\.com\/(?:shorts|embed|live|v)\/([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/.exec(text);
    return path ? path[1] : null;
  }
  // A bare ID has a digit, a dash, an underscore or a capital inside it; an eleven-letter word is a title.
  if (ID.test(text) && /[0-9_-]|.[A-Z]/.test(text)) return text;
  return null;
}

/** Videos whose title or channel holds every word of the query, in rating order. */
export function searchByTitle<T extends { title: string; channel: string }>(videos: readonly T[], query: string): T[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  return videos.filter((video) => {
    const text = `${video.title} ${video.channel}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
}
