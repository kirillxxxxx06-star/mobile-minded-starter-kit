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
