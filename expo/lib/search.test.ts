import { expect, test } from "bun:test";

import { parseVideoId, searchByTitle } from "./search";

test("a YouTube link in any common form gives its video ID", () => {
  expect(parseVideoId("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10s")).toBe("dQw4w9WgXcQ");
  expect(parseVideoId(" https://youtu.be/dQw4w9WgXcQ?si=abc ")).toBe("dQw4w9WgXcQ");
  expect(parseVideoId("youtube.com/shorts/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
  expect(parseVideoId("dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
});

test("a title or a link without a video is not an ID", () => {
  expect(parseVideoId("despacitooo")).toBeNull();
  expect(parseVideoId("https://www.youtube.com/")).toBeNull();
  expect(parseVideoId("Bohemian Rhapsody")).toBeNull();
});

test("title search finds by any words of title or channel, ignoring case", () => {
  const videos = [
    { title: "Queen – Bohemian Rhapsody", channel: "Queen Official" },
    { title: "Adele - Hello", channel: "Adele" },
  ];
  expect(searchByTitle(videos, "rhapsody QUEEN")).toEqual([videos[0]]);
  expect(searchByTitle(videos, "нет такого")).toEqual([]);
});
