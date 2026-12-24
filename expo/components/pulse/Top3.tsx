import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Pressable, Text, View, useWindowDimensions } from "react-native";
import Animated, {
  interpolate,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";

import { ZoomLink } from "@/components/ui/ZoomLink";
import { awardFor, cover, type Video } from "@/lib/rating";
import { useAppState, useCalm } from "@/lib/store";
import { symbolProps } from "@/lib/symbols";
import { display, radius, useAppColorScheme, useThemeColors } from "@/lib/theme";

const GAP = 12;

/** The first three places as one large swipeable card each, first place the most expressive. */
export function Top3({ videos }: { videos: Video[] }) {
  const { width } = useWindowDimensions();
  const c = useThemeColors();
  const calm = useCalm();
  const cardWidth = Math.min(width - 56, 400);
  const step = cardWidth + GAP;
  const side = (width - cardWidth) / 2;
  const scrollX = useSharedValue(0);
  const ref = useAnimatedRef<Animated.ScrollView>();
  const [index, setIndex] = useState(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollX.value = e.contentOffset.x;
  });
  const go = (to: number) => {
    const next = Math.max(0, Math.min(videos.length - 1, to));
    setIndex(next);
    ref.current?.scrollTo({ x: next * step, animated: !calm });
  };

  return (
    <View>
      <Animated.ScrollView
        ref={ref}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={step}
        decelerationRate="fast"
        scrollEventThrottle={16}
        onScroll={onScroll}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / step))}
        contentContainerStyle={{ paddingHorizontal: side, gap: GAP, paddingVertical: 12 }}
      >
        {videos.map((video, i) => (
          <LeaderCard key={video.id} video={video} place={i + 1} width={cardWidth} step={step} scrollX={scrollX} calm={calm} />
        ))}
      </Animated.ScrollView>

      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}>
        <Arrow label="Предыдущее место" symbol="chevron.left" disabled={index === 0} onPress={() => go(index - 1)} />
        <View
          accessibilityLabel={`Место ${index + 1} из ${videos.length}`}
          style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 8 }}
        >
          {videos.map((video, i) => (
            <View
              key={video.id}
              style={{
                width: i === index ? 24 : 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: i === index ? c.foreground : c.border,
              }}
            />
          ))}
        </View>
        <Arrow
          label="Следующее место"
          symbol="chevron.right"
          disabled={index === videos.length - 1}
          onPress={() => go(index + 1)}
        />
      </View>
    </View>
  );
}

function Arrow({
  label,
  symbol,
  disabled,
  onPress,
}: {
  label: string;
  symbol: "chevron.left" | "chevron.right";
  disabled: boolean;
  onPress: () => void;
}) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full active:bg-secondary"
      style={{ opacity: disabled ? 0.35 : 1 }}
    >
      <SymbolView {...symbolProps(symbol)} size={22} tintColor={c.foreground} />
    </Pressable>
  );
}

function LeaderCard({
  video,
  place,
  width,
  step,
  scrollX,
  calm,
}: {
  video: Video;
  place: number;
  width: number;
  step: number;
  scrollX: SharedValue<number>;
  calm: boolean;
}) {
  const c = useThemeColors();
  const dark = useAppColorScheme() === "dark";
  const { potato } = useAppState();
  const first = place === 1;
  const at = (place - 1) * step;
  const settle = useAnimatedStyle(() => {
    if (calm) return { transform: [{ scale: 1 }] };
    const scale = interpolate(scrollX.value, [at - step, at, at + step], [0.93, 1, 0.93], "clamp");
    return { transform: [{ scale }] };
  });
  const inset = 16;
  return (
    <Animated.View style={[{ width }, settle]}>
      <ZoomLink
        href={{ pathname: "/video/[id]", params: { id: video.id, title: video.title, channel: video.channel } }}
        accessibilityLabel={`Место ${place}. ${video.title}, ${video.channel}`}
        style={{
          borderRadius: radius.hero,
          backgroundColor: c.crystal,
          padding: inset,
          borderWidth: first ? 2 : 1,
          borderColor: first ? c.gold : dark ? "rgba(255,255,255,0.10)" : "rgba(21,19,10,0.08)",
          boxShadow: potato || dark ? undefined : "0 10px 22px rgba(21,19,10,0.30)",
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" }}>
          <Image
            source={awardFor(video, place)}
            contentFit="contain"
            accessibilityLabel={`Статуэтка за ${place} место`}
            style={{ width: first ? 150 : 128, height: first ? 204 : 176 }}
          />
          <View style={{ alignItems: "flex-end" }}>
            <Text style={{ fontFamily: display.bold, fontSize: 15, lineHeight: 20, letterSpacing: 2, color: c.onCrystalMuted }}>
              TOP
            </Text>
            <Text
              style={{
                fontFamily: display.heavy,
                fontSize: first ? 120 : 96,
                lineHeight: first ? 140 : 114,
                color: first ? c.gold : c.onCrystal,
                fontVariant: ["tabular-nums"],
              }}
            >
              {place}
            </Text>
          </View>
        </View>
        <Image
          source={{ uri: cover(video, potato) }}
          contentFit="cover"
          transition={potato ? 0 : 200}
          style={{
            marginTop: 12,
            width: "100%",
            aspectRatio: 16 / 9,
            borderRadius: radius.hero - inset,
            backgroundColor: "#2a2718",
            borderWidth: 1,
            borderColor: "rgba(255,255,255,0.10)",
          }}
        />
        <Text numberOfLines={2} style={{ marginTop: 12, fontSize: 17, lineHeight: 22, fontWeight: "700", color: c.onCrystal }}>
          {video.title}
        </Text>
        <Text numberOfLines={1} style={{ marginTop: 4, fontSize: 15, lineHeight: 20, color: c.onCrystalMuted }}>
          {video.channel}
        </Text>
      </ZoomLink>
    </Animated.View>
  );
}
