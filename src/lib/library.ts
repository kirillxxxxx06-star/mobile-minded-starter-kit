import { supabase } from "@/integrations/supabase/client";

// A video as the account keeps it in favourites, history and collections.
export type SavedVideo = { youtubeId: string; title: string; channel: string; coverUrl: string };
export type WatchedVideo = SavedVideo & { watchedAt: string };
export type Collection = { id: string; name: string; videos: SavedVideo[] };

type VideoRow = { youtube_id: string; title: string; channel: string; cover_url: string };

const toRow = (video: SavedVideo): VideoRow => ({
  youtube_id: video.youtubeId,
  title: video.title.slice(0, 200),
  channel: video.channel.slice(0, 200),
  cover_url: video.coverUrl.slice(0, 500),
});
const fromRow = (row: VideoRow): SavedVideo => ({
  youtubeId: row.youtube_id,
  title: row.title,
  channel: row.channel,
  coverUrl: row.cover_url,
});

export const libraryKeys = {
  all: ["library"] as const,
  favorites: (userId: string) => ["library", "favorites", userId] as const,
  history: (userId: string) => ["library", "history", userId] as const,
  collections: (userId: string) => ["library", "collections", userId] as const,
};

export async function listFavorites(): Promise<SavedVideo[]> {
  const { data, error } = await supabase
    .from("favorites")
    .select("youtube_id, title, channel, cover_url")
    .order("created_at", { ascending: false })
    .order("youtube_id")
    .limit(500);
  if (error) throw error;
  return data.map(fromRow);
}

export async function setFavorite(video: SavedVideo, on: boolean): Promise<void> {
  const { error } = on
    ? await supabase.from("favorites").upsert(toRow(video), { onConflict: "user_id,youtube_id" })
    : await supabase.from("favorites").delete().eq("youtube_id", video.youtubeId);
  if (error) throw error;
}

export async function listHistory(): Promise<WatchedVideo[]> {
  const { data, error } = await supabase
    .from("watch_history")
    .select("youtube_id, title, channel, cover_url, watched_at")
    .order("watched_at", { ascending: false })
    .order("youtube_id")
    .limit(200);
  if (error) throw error;
  return data.map((row) => ({ ...fromRow(row), watchedAt: row.watched_at }));
}

export async function recordWatch(video: SavedVideo): Promise<void> {
  const { error } = await supabase
    .from("watch_history")
    .upsert({ ...toRow(video), watched_at: new Date().toISOString() }, { onConflict: "user_id,youtube_id" });
  if (error) throw error;
}

export async function removeFromHistory(youtubeId: string): Promise<void> {
  const { error } = await supabase.from("watch_history").delete().eq("youtube_id", youtubeId);
  if (error) throw error;
}

export async function clearHistory(userId: string): Promise<void> {
  const { error } = await supabase.from("watch_history").delete().eq("user_id", userId);
  if (error) throw error;
}

export async function listCollections(): Promise<Collection[]> {
  const { data, error } = await supabase
    .from("collections")
    .select("id, name, collection_items(youtube_id, title, channel, cover_url, added_at)")
    .order("created_at")
    .order("id")
    .limit(200);
  if (error) throw error;
  return data.map((row) => ({
    id: row.id,
    name: row.name,
    videos: [...row.collection_items].sort((a, b) => b.added_at.localeCompare(a.added_at)).map(fromRow),
  }));
}

export async function createCollection(name: string): Promise<string> {
  const { data, error } = await supabase.from("collections").insert({ name: name.trim() }).select("id").single();
  if (error) throw error;
  return data.id;
}

export async function deleteCollection(id: string): Promise<void> {
  const { error } = await supabase.from("collections").delete().eq("id", id);
  if (error) throw error;
}

export async function setInCollection(collectionId: string, video: SavedVideo, on: boolean): Promise<void> {
  const { error } = on
    ? await supabase
        .from("collection_items")
        .upsert({ ...toRow(video), collection_id: collectionId }, { onConflict: "collection_id,youtube_id" })
    : await supabase.from("collection_items").delete().eq("collection_id", collectionId).eq("youtube_id", video.youtubeId);
  if (error) throw error;
}
