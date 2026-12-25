import { createClient } from "@supabase/supabase-js";
import { z } from "zod/v4";

import type { Database } from "@/integrations/supabase/types";
import { RatingEntry } from "@/lib/api-schemas/rating";

/** The latest published rating, read with the public key: the table is open to everyone. */
export async function loadPublishedRating() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  const supabase = createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
  const { data, error } = await supabase
    .from("published_ratings")
    .select("entries, published_at")
    .order("published_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error("Rating is unavailable");
  if (!data) return { publishedAt: null, entries: [] };
  const entries = z.array(RatingEntry).safeParse(data.entries);
  return {
    publishedAt: new Date(data.published_at).toISOString(),
    entries: entries.success ? [...entries.data].sort((a, b) => a.place - b.place) : [],
  };
}
