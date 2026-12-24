import { Image } from "expo-image";
import { Text, View } from "react-native";

import { display, useAppColorScheme, useThemeColors } from "@/lib/theme";

/** The PULSE mark: the black crystal with the name beside it. */
export function Wordmark({ size = 17 }: { size?: number }) {
  const c = useThemeColors();
  const dark = useAppColorScheme() === "dark";
  return (
    <View accessibilityRole="header" accessibilityLabel="PULSE" style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      {/* On the dark ground the black crystal sits on its yellow tile, as on the app icon. */}
      <View style={{ borderRadius: 8, padding: dark ? 4 : 0, backgroundColor: dark ? c.gold : "transparent" }}>
        <Image
          source={require("../../assets/crystal.png")}
          contentFit="contain"
          style={{ width: size * 1.1, height: size * (dark ? 1.5 : 2) }}
        />
      </View>
      <Text style={{ fontFamily: display.heavy, fontSize: size, lineHeight: size * 1.3, letterSpacing: 1.5, color: c.foreground }}>
        PULSE
      </Text>
    </View>
  );
}
