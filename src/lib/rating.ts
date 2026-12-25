import { queryOptions } from "@tanstack/react-query";
import type { z } from "zod/v4";

import type { RatingEntry } from "@/lib/api-schemas/rating";

import { getPublishedRating } from "./rating.functions";

export type RatingVideo = z.infer<typeof RatingEntry>;

// The rating the administrator last published, as every visitor sees it.
export const ratingQuery = queryOptions({
  queryKey: ["site", "rating"],
  queryFn: () => getPublishedRating(),
  staleTime: 60_000,
});

/** Videos of the rating whose title or channel holds every word of the text. */
export function matchRating(entries: RatingVideo[], text: string): RatingVideo[] {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  return entries.filter((entry) => {
    const hay = `${entry.title} ${entry.channel}`.toLowerCase();
    return words.every((word) => hay.includes(word));
  });
}
