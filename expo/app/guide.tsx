import { Image } from "expo-image";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { ScrollView, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HeaderActions } from "@/components/native";
import { GlassButton } from "@/components/ui/GlassButton";
import { readable } from "@/lib/layout";
import { useEntrance } from "@/lib/motion";
import { useCalm } from "@/lib/store";
import { display, useAppColorScheme, useThemeColors } from "@/lib/theme";

const STEPS = [
  { title: "Откройте YouTube", text: "В приложении YouTube или в браузере — как вам удобнее." },
  { title: "Найдите нужное видео", text: "Введите название в поиске YouTube и откройте видео." },
  { title: "Скопируйте ссылку", text: "Под видео нажмите «Поделиться», затем «Копировать ссылку»." },
  { title: "Или запомните название", text: "Видео из рейтинга PULSE можно найти и по названию, без ссылки." },
  { title: "Вернитесь в PULSE", text: "Вставьте ссылку в поле поиска и нажмите кнопку с лупой." },
];

export default function GuideScreen() {
  const c = useThemeColors();
  const dark = useAppColorScheme() === "dark";
  const insets = useSafeAreaInsets();
  const calm = useCalm();
  const entrance = useEntrance("guide");
  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{ ...readable, padding: 20, paddingBottom: insets.bottom + 32, gap: 12 }}
    >
      <HeaderActions actions={[{ icon: "xmark", label: "Закрыть", onPress: () => router.back() }]} />
      <View style={{ alignItems: "center", paddingVertical: 8 }}>
        <Image source={require("../assets/video-button.png")} contentFit="contain" style={{ width: 132, height: 112 }} />
      </View>
      {STEPS.map((step, i) => (
        <Animated.View
          key={step.title}
          entering={calm ? undefined : entrance(i)}
          className="flex-row gap-item rounded-card bg-card"
          style={{ padding: 16 }}
        >
          <Text
            style={{ width: 32, fontFamily: display.heavy, fontSize: 28, lineHeight: 34, color: c.foreground, fontVariant: ["tabular-nums"] }}
          >
            {i + 1}
          </Text>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 17, lineHeight: 22, fontWeight: "700", color: c.foreground }}>{step.title}</Text>
            <Text style={{ marginTop: 4, fontSize: 15, lineHeight: 20, color: c.mutedForeground }}>{step.text}</Text>
          </View>
        </Animated.View>
      ))}
      <View style={{ marginTop: 20, gap: 12 }}>
        <GlassButton
          label="Открыть YouTube"
          prominent
          fullWidth
          tint={dark ? "#8f6e00" : c.crystal}
          onPress={() => WebBrowser.openBrowserAsync("https://www.youtube.com")}
        />
        <GlassButton label="Понятно" fullWidth onPress={() => router.back()} />
      </View>
    </ScrollView>
  );
}
