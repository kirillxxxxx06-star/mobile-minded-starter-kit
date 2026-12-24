
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useSyncExternalStore } from "react";
import { AppState } from "react-native";

import { getRating } from "./api.gen";
import { isBackendAvailable } from "./lovable-api";

// `award` is which statuette stands with the video (1 to 10); `coverUrl` is the owner's own cover, when set.
export type Video = { id: string; title: string; channel: string; award?: number; coverUrl?: string };

// The owner's ten statuettes, place N = image N. Never swap or crop them.
export const AWARDS: number[] = [
  require("../assets/awards/award-1.png"),
  require("../assets/awards/award-2.png"),
  require("../assets/awards/award-3.png"),
  require("../assets/awards/award-4.png"),
  require("../assets/awards/award-5.png"),
  require("../assets/awards/award-6.png"),
  require("../assets/awards/award-7.png"),
  require("../assets/awards/award-8.png"),
  require("../assets/awards/award-9.png"),
  require("../assets/awards/award-10.png"),
];

// The example rating a fresh install shows before it has reached the published one.
export const SAMPLE_RATING: Video[] = [
  { id: "fJ9rUzIMcZQ", title: "Queen – Bohemian Rhapsody", channel: "Queen Official" },
  { id: "aqz-KE-bpKQ", title: "Big Buck Bunny — короткометражный фильм", channel: "Blender" },
  { id: "hT_nvWreIhg", title: "OneRepublic – Counting Stars", channel: "OneRepublic" },
  { id: "YQHsXMglC9A", title: "Adele – Hello", channel: "Adele" },
  { id: "OPf0YbXqDm0", title: "Mark Ronson – Uptown Funk ft. Bruno Mars", channel: "Mark Ronson" },
  { id: "JGwWNGJdvx8", title: "Ed Sheeran – Shape of You", channel: "Ed Sheeran" },
  { id: "kJQP7kiw5Fk", title: "Luis Fonsi – Despacito ft. Daddy Yankee", channel: "Luis Fonsi" },
  { id: "RgKAFK5djSk", title: "Wiz Khalifa – See You Again ft. Charlie Puth", channel: "Wiz Khalifa" },
  { id: "9bZkp7q19f0", title: "PSY – Gangnam Style", channel: "officialpsy" },
  { id: "jNQXAC9IVRw", title: "Me at the zoo — первое видео YouTube", channel: "jawed" },
];

/** The video's cover; `light` is the smaller file Potato mode uses. */
export function cover(video: { id: string; coverUrl?: string }, light = false): string {
  if (video.coverUrl) return video.coverUrl;
  const id = video.id;
  return `https://i.ytimg.com/vi/${id}/${light ? "mqdefault" : "hqdefault"}.jpg`;
}

export function watchUrl(id: string): string {
  return `https://www.youtube.com/watch?v=${id}`;
}

/** The statuette picture for a video at a place: the one the owner tied to it, else the place's own. */
export function awardFor(video: Video | undefined, place: number): number {
  const number = video?.award ?? place;
  return AWARDS[Math.min(Math.max(number, 1), AWARDS.length) - 1] ?? AWARDS[0]!;
}

// The published rating: the bundled example at first, then the last one this phone saw, then the live one.
const KEY = "pulse.rating.v1";
let rating: Video[] = SAMPLE_RATING;
let live = false;
const listeners = new Set<() => void>();

function set(next: Video[]) {
  rating = next;
  listeners.forEach((listener) => listener());
}

AsyncStorage.getItem(KEY)
  .then((raw) => {
    if (raw && !live) set(JSON.parse(raw) as Video[]);
  })
  .catch(() => {});

async function refresh() {
  if (!isBackendAvailable()) return;
  try {
    const { entries } = await getRating();
    if (entries.length === 0) return;
    live = true;
    const next = [...entries]
      .sort((a, b) => a.place - b.place)
      .map((entry) => ({
        id: entry.youtubeId,
        title: entry.title,
        channel: entry.channel,
        award: entry.award,
        ...(entry.coverUrl ? { coverUrl: entry.coverUrl } : null),
      }));
    set(next);
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  } catch {
    // Offline or the server is away: keep showing the last rating this phone saw.
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The current rating, first place first; refreshed when the app opens and when it comes back to the front. */
export function useRating(): Video[] {
  useEffect(() => {
    void refresh();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") void refresh();
    });
    return () => sub.remove();
  }, []);
  return useSyncExternalStore(subscribe, () => rating, () => rating);
}
