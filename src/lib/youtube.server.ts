export type VideoMeta = {
  youtubeId: string;
  title: string;
  channel: string;
  description: string;
  coverUrl: string;
  // Where the data came from: the YouTube Data API when its key is set, otherwise YouTube's public oEmbed.
  source: "api" | "oembed";
};

export type VideoMetaResult = { ok: true; video: VideoMeta } | { ok: false; reason: "not_found" | "unavailable" };

/** Title, channel and cover of a video; the description too once a YOUTUBE_API_KEY secret is set. */
export async function loadVideoMeta(youtubeId: string, apiKey: string | undefined): Promise<VideoMetaResult> {
  const fallbackCover = `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`;
  try {
    if (apiKey) {
      const url = `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${youtubeId}&key=${encodeURIComponent(apiKey)}`;
      const response = await fetch(url);
      if (response.ok) {
        const body = (await response.json()) as {
          items?: {
            snippet?: {
              title?: string;
              channelTitle?: string;
              description?: string;
              thumbnails?: { high?: { url?: string } };
            };
          }[];
        };
        const snippet = body.items?.[0]?.snippet;
        if (!snippet) return { ok: false, reason: "not_found" };
        return {
          ok: true,
          video: {
            youtubeId,
            title: (snippet.title ?? "").slice(0, 200),
            channel: (snippet.channelTitle ?? "").slice(0, 200),
            description: (snippet.description ?? "").slice(0, 5000),
            coverUrl: snippet.thumbnails?.high?.url ?? fallbackCover,
            source: "api",
          },
        };
      }
      console.error(`[youtube] Data API answered ${response.status}; falling back to oEmbed`);
    }
    const watch = encodeURIComponent(`https://www.youtube.com/watch?v=${youtubeId}`);
    const response = await fetch(`https://www.youtube.com/oembed?format=json&url=${watch}`);
    if (response.status === 400 || response.status === 404) return { ok: false, reason: "not_found" };
    if (!response.ok) return { ok: false, reason: "unavailable" };
    const body = (await response.json()) as { title?: string; author_name?: string };
    return {
      ok: true,
      video: {
        youtubeId,
        title: (body.title ?? "").slice(0, 200),
        channel: (body.author_name ?? "").slice(0, 200),
        description: "",
        coverUrl: fallbackCover,
        source: "oembed",
      },
    };
  } catch (error) {
    console.error("[youtube] lookup failed", error);
    return { ok: false, reason: "unavailable" };
  }
}

export type FoundVideo = { youtubeId: string; title: string; channel: string; coverUrl: string };
export type VideoSearchResult =
  | { status: "ok"; videos: FoundVideo[] }
  // No YouTube Data API key is set, so searching all of YouTube is not possible yet.
  | { status: "no_key" }
  | { status: "unavailable" };

function decodeEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

/** Videos on YouTube matching a title, through the official YouTube Data API. */
export async function searchYouTube(query: string, apiKey: string | undefined): Promise<VideoSearchResult> {
  if (!apiKey) return { status: "no_key" };
  try {
    const url =
      "https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&maxResults=12" +
      `&q=${encodeURIComponent(query)}&key=${encodeURIComponent(apiKey)}`;
    const response = await fetch(url);
    if (!response.ok) {
      console.error(`[youtube] search answered ${response.status}`);
      return { status: "unavailable" };
    }
    const body = (await response.json()) as {
      items?: {
        id?: { videoId?: string };
        snippet?: { title?: string; channelTitle?: string; thumbnails?: { high?: { url?: string } } };
      }[];
    };
    const videos: FoundVideo[] = [];
    for (const item of body.items ?? []) {
      const youtubeId = item.id?.videoId;
      if (!youtubeId) continue;
      videos.push({
        youtubeId,
        title: decodeEntities(item.snippet?.title ?? "").slice(0, 200),
        channel: decodeEntities(item.snippet?.channelTitle ?? "").slice(0, 200),
        coverUrl: item.snippet?.thumbnails?.high?.url ?? `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`,
      });
    }
    return { status: "ok", videos };
  } catch (error) {
    console.error("[youtube] search failed", error);
    return { status: "unavailable" };
  }
}
