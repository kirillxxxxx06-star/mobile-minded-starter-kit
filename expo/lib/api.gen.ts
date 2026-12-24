// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

export interface GetRatingOutput {
  publishedAt: string | null;
  entries: {
    place: number;
    youtubeId: string;
    title: string;
    channel: string;
    description: string;
    coverUrl: string;
    award: number;
  }[];
}
export function getRating(): Promise<GetRatingOutput> {
  return api.get<GetRatingOutput>(`/api/public/rating`);
}
