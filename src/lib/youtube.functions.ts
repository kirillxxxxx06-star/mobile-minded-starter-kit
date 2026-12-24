import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { loadVideoMeta } from "./youtube.server";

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
