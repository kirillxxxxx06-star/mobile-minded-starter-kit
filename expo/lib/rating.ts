
export type Video = { id: string; title: string; channel: string };

// The owner's ten statuettes, place N = image N. Never swap or crop them.
export const AWARDS: number[] = [
  require("../assets/awards/award-1.png"),
  require("../assets/awards/award-2.png"),
  require("../assets/awards/award-3.png"),
  require("../assets/awards/award-4.png"),
  require("../assets/awards/award-5.png"),
  require("../assets/awards/award-6.png"),
  require("../assets/awards/award-7.png"),
  require("../assets/awards/award-8.png"),
  require("../assets/awards/award-9.png"),
  require("../assets/awards/award-10.png"),
];

// Example rating shown until the owner publishes their own from the admin console.
export const SAMPLE_RATING: Video[] = [
  { id: "fJ9rUzIMcZQ", title: "Queen – Bohemian Rhapsody", channel: "Queen Official" },
  { id: "aqz-KE-bpKQ", title: "Big Buck Bunny — короткометражный фильм", channel: "Blender" },
  { id: "hT_nvWreIhg", title: "OneRepublic – Counting Stars", channel: "OneRepublic" },
  { id: "YQHsXMglC9A", title: "Adele – Hello", channel: "Adele" },
  { id: "OPf0YbXqDm0", title: "Mark Ronson – Uptown Funk ft. Bruno Mars", channel: "Mark Ronson" },
  { id: "JGwWNGJdvx8", title: "Ed Sheeran – Shape of You", channel: "Ed Sheeran" },
  { id: "kJQP7kiw5Fk", title: "Luis Fonsi – Despacito ft. Daddy Yankee", channel: "Luis Fonsi" },
  { id: "RgKAFK5djSk", title: "Wiz Khalifa – See You Again ft. Charlie Puth", channel: "Wiz Khalifa" },
  { id: "9bZkp7q19f0", title: "PSY – Gangnam Style", channel: "officialpsy" },
  { id: "jNQXAC9IVRw", title: "Me at the zoo — первое видео YouTube", channel: "jawed" },
];

/** The video's cover; `light` is the smaller file Potato mode uses. */
export function cover(id: string, light = false): string {
  return `https://i.ytimg.com/vi/${id}/${light ? "mqdefault" : "hqdefault"}.jpg`;
}

export function watchUrl(id: string): string {
  return `https://www.youtube.com/watch?v=${id}`;
}

/** The current rating, first place first. */
export function useRating(): Video[] {
  return SAMPLE_RATING;
}
