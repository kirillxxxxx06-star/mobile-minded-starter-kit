import a1 from "@/assets/awards/award-1.png.asset.json";
import a2 from "@/assets/awards/award-2.png.asset.json";
import a3 from "@/assets/awards/award-3.png.asset.json";
import a4 from "@/assets/awards/award-4.png.asset.json";
import a5 from "@/assets/awards/award-5.png.asset.json";
import a6 from "@/assets/awards/award-6.png.asset.json";
import a7 from "@/assets/awards/award-7.png.asset.json";
import a8 from "@/assets/awards/award-8.png.asset.json";
import a9 from "@/assets/awards/award-9.png.asset.json";
import a10 from "@/assets/awards/award-10.png.asset.json";

const urls = [a1, a2, a3, a4, a5, a6, a7, a8, a9, a10].map((asset) => asset.url);

/** The picture of statuette 1 to 10. */
export function awardUrl(award: number): string {
  return urls[award - 1] ?? urls[0] ?? "";
}

export const AWARD_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
