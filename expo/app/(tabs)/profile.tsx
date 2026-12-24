import { Image } from "expo-image";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import type { SFSymbol } from "expo-symbols";
import { Pressable, ScrollView, Text, View } from "react-native";

import { Toggle } from "@/components/native";
import { useTabInsets } from "@/components/pulse/useTabInsets";
import { GlassButton } from "@/components/ui/GlassButton";
import { useToast } from "@/components/ui/Toast";
import { readable } from "@/lib/layout";
import { setAppState, useAppState } from "@/lib/store";
import { symbolProps } from "@/lib/symbols";
import { display, hairline, useAppColorScheme, useThemeColors } from "@/lib/theme";

const SOON: { title: string; symbol: SFSymbol }[] = [
  { title: "Избранное", symbol: "heart" },
  { title: "История просмотров", symbol: "clock" },
  { title: "Коллекции", symbol: "folder" },
  { title: "Настройки профиля", symbol: "gearshape" },
];

export default function ProfileScreen() {
  const c = useThemeColors();
  const dark = useAppColorScheme() === "dark";
  const pad = useTabInsets();
  const toast = useToast();
  const { account, potato } = useAppState();

  function signOut() {
    const previous = account;
    setAppState({ account: null });
    toast.show({ message: "Вы вышли из тестового аккаунта", action: { label: "Вернуть", onPress: () => setAppState({ account: previous }) } });
  }

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ ...readable, paddingTop: pad.top + 16, paddingBottom: pad.bottom + 32, paddingHorizontal: 20 }}
    >
      <Text accessibilityRole="header" style={{ fontFamily: display.heavy, fontSize: 28, lineHeight: 34, color: c.foreground }}>
        Профиль
      </Text>

      <View style={{ marginTop: 32, flexDirection: "row", alignItems: "center", gap: 16 }}>
        <View
          style={{
            width: 80,
            height: 80,
            borderRadius: 40,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: dark ? c.gold : c.crystal,
          }}
        >
          {account ? (
            <Text style={{ fontFamily: display.heavy, fontSize: 34, lineHeight: 42, color: dark ? c.crystal : c.gold }}>
              {account.name.trim().charAt(0).toUpperCase()}
            </Text>
          ) : (
            <Image source={require("../../assets/crystal.png")} contentFit="contain" style={{ width: 30, height: 54 }} />
          )}
        </View>
        <View style={{ flex: 1 }}>
          <Text numberOfLines={2} style={{ fontSize: 22, lineHeight: 28, fontWeight: "700", color: c.foreground }}>
            {account ? account.name : "Гость"}
          </Text>
          <Text style={{ marginTop: 2, fontSize: 15, lineHeight: 20, color: c.mutedForeground }}>
            {account ? "Тестовый аккаунт · только на этом телефоне" : "Вы ещё не вошли"}
          </Text>
        </View>
      </View>

      {account ? null : (
        <View style={{ marginTop: 16 }}>
          <GlassButton
            label="Войти в тестовый аккаунт"
            prominent
            fullWidth
            tint={dark ? "#8f6e00" : c.crystal}
            onPress={() => router.push("/account")}
          />
        </View>
      )}

      <Text accessibilityRole="header" style={{ marginTop: 32, fontSize: 17, lineHeight: 22, fontWeight: "700", color: c.foreground }}>
        Скоро в PULSE
      </Text>
      <View style={{ marginTop: 4 }}>
        {SOON.map((item, i) => (
          <View
            key={item.title}
            accessibilityLabel={`${item.title}: скоро`}
            style={{
              minHeight: 52,
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              borderTopWidth: i === 0 ? 0 : hairline,
              borderColor: c.border,
            }}
          >
            <SymbolView {...symbolProps(item.symbol)} size={22} tintColor={c.mutedForeground} />
            <Text style={{ flex: 1, fontSize: 17, lineHeight: 22, color: c.mutedForeground }}>{item.title}</Text>
            <Text style={{ fontSize: 13, lineHeight: 18, color: c.mutedForeground }}>скоро</Text>
          </View>
        ))}
      </View>

      <Text accessibilityRole="header" style={{ marginTop: 32, marginBottom: 4, fontSize: 17, lineHeight: 22, fontWeight: "700", color: c.foreground }}>
        Настройки
      </Text>
      <Toggle
        label="Режим «Картошка»"
        detail="Меньше анимаций и эффектов, лёгкие обложки — для слабых телефонов"
        value={potato}
        onChange={(value) => setAppState({ potato: value })}
        tint={dark ? c.gold : c.crystal}
      />

      {account ? (
        <Pressable
          accessibilityRole="button"
          onPress={signOut}
          className="mt-group min-h-[44px] justify-center self-start active:opacity-60"
        >
          <Text style={{ fontSize: 17, fontWeight: "600", color: c.destructive }}>Выйти</Text>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}
