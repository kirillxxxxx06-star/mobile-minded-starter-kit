import { Image } from "expo-image";
import { useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GlassButton } from "@/components/ui/GlassButton";
import { ZoomTarget } from "@/components/ui/ZoomLink";
import { readable } from "@/lib/layout";
import { awardFor, cover, useRating, watchUrl } from "@/lib/rating";
import { useAppState } from "@/lib/store";
import { display, useAppColorScheme, useThemeColors } from "@/lib/theme";

export default function VideoScreen() {
  const params = useLocalSearchParams<{ id: string; title?: string; channel?: string }>();
  const c = useThemeColors();
  const dark = useAppColorScheme() === "dark";
  const insets = useSafeAreaInsets();
  const { potato } = useAppState();
  const rating = useRating();
  const place = rating.findIndex((video) => video.id === params.id) + 1;
  const ranked = place ? rating[place - 1] : undefined;
  const title = ranked?.title ?? params.title ?? "Видео YouTube";
  const channel = ranked?.channel ?? params.channel ?? "";

  return (
    <ScrollView className="flex-1 bg-background" contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
      <ZoomTarget style={{ backgroundColor: c.crystal, paddingTop: insets.top }}>
        <Image
          source={{ uri: cover(ranked ?? { id: params.id }, potato) }}
          contentFit="cover"
          accessibilityLabel={`Обложка: ${title}`}
          style={{ width: "100%", maxWidth: 900, alignSelf: "center", aspectRatio: 16 / 9 }}
        />
      </ZoomTarget>
      <View style={{ ...readable, paddingHorizontal: 20 }}>
        {place ? (
          <View style={{ marginTop: 12, flexDirection: "row", alignItems: "center", gap: 16 }}>
            <Image
              source={awardFor(ranked, place)}
              contentFit="contain"
              accessibilityLabel={`Статуэтка за ${place} место`}
              style={{ width: 120, height: 164 }}
            />
            <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8 }}>
              <Text style={{ fontFamily: display.bold, fontSize: 17, lineHeight: 22, letterSpacing: 2, color: c.mutedForeground }}>
                TOP
              </Text>
              <Text style={{ fontFamily: display.heavy, fontSize: 72, lineHeight: 86, color: c.foreground }}>{place}</Text>
            </View>
          </View>
        ) : null}
        <Text accessibilityRole="header" style={{ marginTop: 20, fontSize: 22, lineHeight: 28, fontWeight: "700", color: c.foreground }}>
          {title}
        </Text>
        {channel ? (
          <Text style={{ marginTop: 4, fontSize: 17, lineHeight: 22, color: c.mutedForeground }}>{channel}</Text>
        ) : null}
        <View style={{ marginTop: 32 }}>
          <GlassButton
            label="Смотреть на YouTube"
            systemImage="play.fill"
            prominent
            fullWidth
            tint={dark ? "#8f6e00" : c.crystal}
            onPress={() => WebBrowser.openBrowserAsync(watchUrl(params.id))}
          />
        </View>
      </View>
    </ScrollView>
  );
}
