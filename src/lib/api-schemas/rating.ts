import { z } from "zod/v4";

export const RatingEntry = z.object({
  place: z.number().int(),
  youtubeId: z.string(),
  title: z.string(),
  channel: z.string(),
  description: z.string(),
  coverUrl: z.string(),
  // Which of the ten statuettes stands at this place, 1 to 10.
  award: z.number().int(),
});

export const Rating = z.object({
  publishedAt: z.iso.datetime({ offset: true }).nullable(),
  entries: z.array(RatingEntry),
});
