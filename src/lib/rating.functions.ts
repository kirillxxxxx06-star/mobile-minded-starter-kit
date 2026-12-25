import { createServerFn } from "@tanstack/react-start";

import { loadPublishedRating } from "./rating.server";

// Open to everyone: it returns only what the administrator published.
export const getPublishedRating = createServerFn({ method: "GET" }).handler(async () => loadPublishedRating());
