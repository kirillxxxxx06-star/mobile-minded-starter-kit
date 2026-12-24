import { Image } from "expo-image";
import { Text, View } from "react-native";

import { ZoomLink } from "@/components/ui/ZoomLink";
import { awardFor, cover, type Video } from "@/lib/rating";
import { useAppState } from "@/lib/store";
import { display, useThemeColors } from "@/lib/theme";

/** One video as a row: its statuette and place when it is in the rating, then the title and the cover. */
export function VideoRow({ video, place, width }: { video: Video; place?: number; width?: number }) {
  const c = useThemeColors();
  const { potato } = useAppState();
  return (
    <ZoomLink
      href={{ pathname: "/video/[id]", params: { id: video.id, title: video.title, channel: video.channel } }}
      accessibilityLabel={place ? `Место ${place}. ${video.title}, ${video.channel}` : `${video.title}, ${video.channel}`}
      style={{ width, minHeight: 92, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8 }}
    >
      {place ? (
        <>
          <Image source={awardFor(video, place)} contentFit="contain" style={{ width: 52, height: 76 }} />
          <Text
            style={{
              width: 38,
              fontFamily: display.heavy,
              fontSize: 22,
              lineHeight: 28,
              color: c.foreground,
              fontVariant: ["tabular-nums"],
            }}
          >
            {place}
          </Text>
        </>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text numberOfLines={2} style={{ fontSize: 17, lineHeight: 22, fontWeight: "600", color: c.foreground }}>
          {video.title}
        </Text>
        <Text numberOfLines={1} style={{ marginTop: 2, fontSize: 15, lineHeight: 20, color: c.mutedForeground }}>
          {video.channel}
        </Text>
      </View>
      <Image
        source={{ uri: cover(video, true) }}
        contentFit="cover"
        transition={potato ? 0 : 200}
        style={{
          width: 96,
          height: 54,
          borderRadius: 10,
          backgroundColor: c.secondary,
          borderWidth: 1,
          borderColor: "rgba(21,19,10,0.10)",
        }}
      />
    </ZoomLink>
  );
}
