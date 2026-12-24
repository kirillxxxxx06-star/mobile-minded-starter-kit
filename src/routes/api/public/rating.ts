import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { Rating, RatingEntry } from "@/lib/api-schemas/rating";

export const Route = createFileRoute("/api/public/rating")({
  server: {
    handlers: apiHandlers(
      // The rating the administrator last published; open to everyone, it holds no private data.
      apiGet({
        name: "getRating",
        public: true,
        output: Rating,
        handler: async ({ supabase }) => {
          const { data, error } = await supabase
            .from("published_ratings")
            .select("entries, published_at")
            .order("published_at", { ascending: false })
            .limit(1)
            .maybeSingle();
          if (error) throw error;
          if (!data) return { publishedAt: null, entries: [] };
          const entries = z.array(RatingEntry).safeParse(data.entries);
          return {
            publishedAt: new Date(data.published_at).toISOString(),
            entries: entries.success ? entries.data : [],
          };
        },
      }),
    ),
  },
});
