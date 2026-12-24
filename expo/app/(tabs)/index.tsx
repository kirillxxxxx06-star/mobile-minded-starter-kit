import { Image } from "expo-image";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import * as WebBrowser from "expo-web-browser";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import Animated from "react-native-reanimated";

import { Top3 } from "@/components/pulse/Top3";
import { useTabInsets } from "@/components/pulse/useTabInsets";
import { VideoRow } from "@/components/pulse/VideoRow";
import { Wordmark } from "@/components/pulse/Wordmark";
import { READABLE_WIDTH } from "@/lib/layout";
import { useEntrance } from "@/lib/motion";
import { useRating, type Video } from "@/lib/rating";
import { looksLikeLink, parseVideoId, searchByTitle } from "@/lib/search";
import { useAppState, useCalm } from "@/lib/store";
import { symbolProps } from "@/lib/symbols";
import { display, hairline, useThemeColors } from "@/lib/theme";

type Search =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "found"; videos: Video[] }
  | { kind: "missing"; query: string; link: boolean }
  | { kind: "failed" };

export default function RatingScreen() {
  const c = useThemeColors();
  const pad = useTabInsets();
  const { width } = useWindowDimensions();
  const rating = useRating();
  const { account } = useAppState();
  const calm = useCalm();
  const entrance = useEntrance("rating");
  const enter = (i: number) => (calm ? undefined : entrance(i));
  const [text, setText] = useState("");
  const [search, setSearch] = useState<Search>({ kind: "idle" });
  const run = useRef(0);

  const column = Math.min(width, READABLE_WIDTH);
  const twoUp = column >= 600;
  const rowWidth = twoUp ? (column - 40 - 20) / 2 : undefined;

  async function submit() {
    const query = text.trim();
    if (!query) return;
    const id = parseVideoId(query);
    if (!id) {
      if (looksLikeLink(query)) return setSearch({ kind: "missing", query, link: true });
      const videos = searchByTitle(rating, query);
      return setSearch(videos.length ? { kind: "found", videos } : { kind: "missing", query, link: false });
    }
    const inRating = rating.find((video) => video.id === id);
    if (inRating) return setSearch({ kind: "found", videos: [inRating] });
    const mine = ++run.current;
    setSearch({ kind: "loading" });
    try {
      const url = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`;
      const response = await fetch(url);
      if (mine !== run.current) return;
      if (!response.ok) return setSearch({ kind: "missing", query, link: true });
      const data = (await response.json()) as { title?: string; author_name?: string };
      if (mine !== run.current) return;
      setSearch({ kind: "found", videos: [{ id, title: data.title ?? "Видео YouTube", channel: data.author_name ?? "" }] });
    } catch {
      if (mine === run.current) setSearch({ kind: "failed" });
    }
  }

  function clear() {
    run.current++;
    setText("");
    setSearch({ kind: "idle" });
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: pad.top + 8, paddingBottom: pad.bottom + 32 }}
      >
        <View style={{ width: "100%", maxWidth: READABLE_WIDTH, alignSelf: "center", paddingHorizontal: 20 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 44 }}>
            <Wordmark />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={account ? `Профиль: ${account.name}` : "Профиль"}
              onPress={() => router.navigate("/profile")}
              className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-primary active:opacity-80"
            >
              {account ? (
                <Text style={{ fontFamily: display.bold, fontSize: 15, lineHeight: 20, color: c.primaryForeground }}>
                  {account.name.trim().charAt(0).toUpperCase()}
                </Text>
              ) : (
                <SymbolView {...symbolProps("person.fill")} size={20} tintColor={c.primaryForeground} />
              )}
            </Pressable>
          </View>

          <View
            className="mt-item flex-row items-center rounded-full bg-input"
            style={{ minHeight: 60, paddingLeft: 16, paddingRight: 8, gap: 8, borderWidth: 1, borderColor: c.border }}
          >
            <SymbolView {...symbolProps("link")} size={20} tintColor={c.mutedForeground} />
            <TextInput
              value={text}
              onChangeText={setText}
              onSubmitEditing={submit}
              placeholder="Ссылка YouTube или название"
              placeholderTextColor={c.mutedForeground}
              accessibilityLabel="Поиск видео по ссылке или названию"
              returnKeyType="search"
              autoCapitalize="none"
              autoCorrect={false}
              style={{ flex: 1, minHeight: 44, fontSize: 17, color: c.foreground }}
            />
            {text ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Очистить поиск"
                onPress={clear}
                className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full active:bg-secondary"
              >
                <SymbolView {...symbolProps("xmark")} size={18} tintColor={c.mutedForeground} />
              </Pressable>
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Найти"
              onPress={submit}
              className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-primary active:opacity-80"
            >
              {search.kind === "loading" ? (
                <ActivityIndicator color={c.primaryForeground} />
              ) : (
                <SymbolView {...symbolProps("magnifyingglass")} size={20} tintColor={c.primaryForeground} />
              )}
            </Pressable>
          </View>

          {search.kind === "idle" ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Не знаете, как найти видео? Покажем!"
              onPress={() => router.push("/guide")}
              className="mt-stack flex-row items-center gap-item rounded-card active:bg-secondary"
              style={{ minHeight: 64, paddingHorizontal: 4 }}
            >
              <Image source={require("../../assets/video-button.png")} contentFit="contain" style={{ width: 56, height: 48 }} />
              <Text style={{ flex: 1, fontSize: 15, lineHeight: 20, fontWeight: "600", color: c.foreground }}>
                Не знаете, как найти видео? Покажем!
              </Text>
              <SymbolView {...symbolProps("chevron.right")} size={18} tintColor={c.mutedForeground} />
            </Pressable>
          ) : (
            <View className="mt-item" accessibilityLiveRegion="polite">
              {search.kind === "loading" ? (
                <View style={{ minHeight: 92, flexDirection: "row", alignItems: "center", gap: 12 }}>
                  <View style={{ flex: 1, gap: 8 }}>
                    <View className="rounded-control bg-muted" style={{ height: 18, width: "90%" }} />
                    <View className="rounded-control bg-muted" style={{ height: 14, width: "50%" }} />
                  </View>
                  <View className="bg-muted" style={{ width: 96, height: 54, borderRadius: 10 }} />
                </View>
              ) : null}
              {search.kind === "found" ? (
                <View>
                  {search.videos.map((video) => {
                    const place = rating.findIndex((item) => item.id === video.id) + 1;
                    return <VideoRow key={video.id} video={video} place={place || undefined} />;
                  })}
                </View>
              ) : null}
              {search.kind === "missing" ? (
                <View style={{ gap: 8, paddingVertical: 8 }}>
                  <Text style={{ fontSize: 17, lineHeight: 22, fontWeight: "600", color: c.foreground }}>
                    {search.link ? "Видео по этой ссылке не найдено" : "В рейтинге PULSE такого видео нет"}
                  </Text>
                  <Text style={{ fontSize: 15, lineHeight: 20, color: c.mutedForeground }}>
                    {search.link
                      ? "Проверьте, что ссылка скопирована целиком и видео открыто для всех."
                      : "По названию мы пока ищем только среди видео рейтинга. Вставьте ссылку на видео или найдите его на YouTube."}
                  </Text>
                  {search.link ? null : (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() =>
                        WebBrowser.openBrowserAsync(
                          `https://www.youtube.com/results?search_query=${encodeURIComponent(search.query)}`,
                        )
                      }
                      className="min-h-[44px] justify-center self-start active:opacity-60"
                    >
                      <Text style={{ fontSize: 17, fontWeight: "600", color: c.foreground, textDecorationLine: "underline" }}>
                        Искать на YouTube
                      </Text>
                    </Pressable>
                  )}
                </View>
              ) : null}
              {search.kind === "failed" ? (
                <View style={{ gap: 8, paddingVertical: 8 }}>
                  <Text style={{ fontSize: 17, lineHeight: 22, fontWeight: "600", color: c.destructive }}>
                    Не получилось проверить ссылку
                  </Text>
                  <Text style={{ fontSize: 15, lineHeight: 20, color: c.mutedForeground }}>
                    Похоже, нет связи с интернетом. Попробуйте ещё раз.
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    onPress={submit}
                    className="min-h-[44px] justify-center self-start active:opacity-60"
                  >
                    <Text style={{ fontSize: 17, fontWeight: "600", color: c.foreground, textDecorationLine: "underline" }}>
                      Повторить
                    </Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          )}

          <Text
            accessibilityRole="header"
            style={{ marginTop: 32, fontFamily: display.heavy, fontSize: 28, lineHeight: 34, color: c.foreground }}
          >
            Тройка лидеров
          </Text>
        </View>

        <Animated.View entering={enter(0)}>
          <Top3 videos={rating.slice(0, 3)} />
        </Animated.View>

        <Animated.View
          entering={enter(1)}
          style={{ width: "100%", maxWidth: READABLE_WIDTH, alignSelf: "center", paddingHorizontal: 20 }}
        >
          <Text
            accessibilityRole="header"
            style={{ marginTop: 32, marginBottom: 4, fontFamily: display.heavy, fontSize: 22, lineHeight: 28, color: c.foreground }}
          >
            Места 4–10
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 20 }}>
            {rating.slice(3).map((video, i) => (
              <View
                key={video.id}
                style={{
                  width: rowWidth ?? "100%",
                  borderTopWidth: i === 0 || (twoUp && i === 1) ? 0 : hairline,
                  borderColor: c.border,
                }}
              >
                <VideoRow video={video} place={i + 4} />
              </View>
            ))}
          </View>
          <Text style={{ marginTop: 32, fontSize: 13, lineHeight: 18, color: c.mutedForeground }}>
            Пример рейтинга: настоящий появится после публикации из консоли PULSE.
          </Text>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
