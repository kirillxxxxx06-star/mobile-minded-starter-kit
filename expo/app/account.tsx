import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HeaderActions, SegmentedControl } from "@/components/native";
import { GlassButton } from "@/components/ui/GlassButton";
import { Input } from "@/components/ui/Input";
import { readable } from "@/lib/layout";
import { setAppState } from "@/lib/store";
import { useAppColorScheme, useThemeColors } from "@/lib/theme";

const DEMO_NAME = "Гость PULSE";

export default function AccountScreen() {
  const c = useThemeColors();
  const dark = useAppColorScheme() === "dark";
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [name, setName] = useState("");
  const [error, setError] = useState(false);

  function finish() {
    const chosen = mode === "in" ? DEMO_NAME : name.trim();
    if (!chosen) return setError(true);
    setAppState({ account: { name: chosen } });
    router.back();
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <HeaderActions actions={[{ icon: "xmark", label: "Закрыть", onPress: () => router.back() }]} />
      <ScrollView
        className="flex-1 bg-background"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...readable, padding: 20, paddingBottom: insets.bottom + 32, gap: 12 }}
      >
        <View className="rounded-card bg-card" style={{ padding: 16 }}>
          <Text style={{ fontSize: 15, lineHeight: 20, color: c.foreground }}>
            Это тестовый аккаунт без пароля. Он хранится только на этом телефоне и ничего не защищает — настоящие аккаунты
            появятся позже.
          </Text>
        </View>

        <SegmentedControl
          options={[
            { label: "Вход", value: "in" },
            { label: "Регистрация", value: "up" },
          ]}
          value={mode}
          onChange={(value) => {
            setMode(value);
            setError(false);
          }}
        />

        {mode === "in" ? (
          <Text style={{ fontSize: 17, lineHeight: 22, color: c.foreground }}>
            Вы войдёте как «{DEMO_NAME}» — готовый тестовый профиль.
          </Text>
        ) : (
          <View style={{ gap: 8 }}>
            <Text style={{ fontSize: 15, lineHeight: 20, color: c.mutedForeground }}>Как вас называть</Text>
            <Input
              value={name}
              onChangeText={(value) => {
                setName(value);
                setError(false);
              }}
              placeholder="Имя"
              placeholderTextColor={c.mutedForeground}
              accessibilityLabel="Имя"
              autoComplete="name"
              textContentType="name"
              returnKeyType="done"
              onSubmitEditing={finish}
              maxLength={40}
              className="text-[17px]"
            />
            {error ? (
              <Text style={{ fontSize: 15, lineHeight: 20, color: c.destructive }}>Введите имя, чтобы создать тестовый профиль.</Text>
            ) : null}
          </View>
        )}

        <View style={{ marginTop: 20 }}>
          <GlassButton
            label={mode === "in" ? "Войти" : "Создать тестовый профиль"}
            prominent
            fullWidth
            tint={dark ? "#8f6e00" : c.crystal}
            onPress={finish}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
