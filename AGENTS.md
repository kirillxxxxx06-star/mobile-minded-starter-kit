<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- **Two apps, one backend.** `expo/` is the PULSE phone app; the root TanStack Start app is the admin console and the phone's backend. Why: the owner manages the rating on the web and the app only shows it.
- **Draft, then publish.** The console edits `rating_entries` (the draft); `publish_rating()` snapshots it into `published_ratings`, and the phone reads only the latest snapshot through `/api/public/rating`. Why: nothing reaches the app until the owner publishes.
- **Admin by role, checked in the database.** Access is the `admin` role in `user_roles` via `has_role`, enforced by RLS and again in server functions; the console UI check is only for display. Why: a UI check alone protects nothing.
- **YouTube data comes from the server.** `src/lib/youtube.server.ts` uses the YouTube Data API when the `YOUTUBE_API_KEY` secret is set and public oEmbed otherwise. Why: the key can be added later without code changes.
- **Statuette art lives once.** The ten cut-outs are in `expo/assets/awards/`; the console uses CDN pointers in `src/assets/awards/` made from the same files. Why: place N must show the owner's image N everywhere.
- **Phone display type is Unbounded** (`display` in `expo/lib/theme.ts`); reading text stays in the system face. Why: one geometric face with Cyrillic for the wordmark and numerals.
