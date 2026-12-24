import type { AndroidSymbol, SFSymbol } from "expo-symbols";

export type AppTab = {
  name: string;
  title: string;
  sf: { default: SFSymbol; selected: SFSymbol };
  md: AndroidSymbol;
  web: AndroidSymbol;
};

// The one list both tab layouts map over.
export const TABS: AppTab[] = [
  { name: "index", title: "Рейтинг", sf: { default: "trophy", selected: "trophy.fill" }, md: "emoji_events", web: "emoji_events" },
  { name: "profile", title: "Профиль", sf: { default: "person.circle", selected: "person.circle.fill" }, md: "account_circle", web: "account_circle" },
];
