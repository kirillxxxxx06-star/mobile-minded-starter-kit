import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { loadVideoMeta, searchYouTube } from "./youtube.server";

// Looks a video up on YouTube for the console. Only the administrator may call it.
export const fetchVideoMeta = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ youtubeId: z.string().regex(/^[A-Za-z0-9_-]{11}$/) }).parse(data))
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (error || !isAdmin) throw new Error("Forbidden");
    return loadVideoMeta(data.youtubeId, process.env["YOUTUBE_API_KEY"]);
  });

const videoId = z.object({ youtubeId: z.string().regex(/^[A-Za-z0-9_-]{11}$/) });

// The player's lookup of one video by its ID; open to every visitor, it returns only public YouTube data.
export const lookupVideo = createServerFn({ method: "GET" })
  .inputValidator((data) => videoId.parse(data))
  .handler(async ({ data }) => loadVideoMeta(data.youtubeId, process.env["YOUTUBE_API_KEY"]));

// The player's search by title across YouTube; it answers "no_key" until a YOUTUBE_API_KEY secret is set.
export const searchVideos = createServerFn({ method: "GET" })
  .inputValidator((data) => z.object({ query: z.string().trim().min(2).max(100) }).parse(data))
  .handler(async ({ data }) => searchYouTube(data.query, process.env["YOUTUBE_API_KEY"]));
