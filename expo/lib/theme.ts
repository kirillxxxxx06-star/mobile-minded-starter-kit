import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
export const palette = {
  light: {
    background: "#ffd426",
    foreground: "#15130a",
    card: "#ffe873",
    cardForeground: "#15130a",
    primary: "#15130a",
    primaryForeground: "#ffd426",
    secondary: "#f0c51e",
    secondaryForeground: "#15130a",
    muted: "#f0c51e",
    mutedForeground: "#5c4a00",
    destructive: "#a8001a",
    destructiveForeground: "#ffffff",
    border: "#e3bc1f",
    input: "#fff7d1",
    crystal: "#15130a",
    onCrystal: "#fff6d6",
    onCrystalMuted: "#c9be94",
    gold: "#ffd426",
  },
  dark: {
    background: "#12110a",
    foreground: "#fff6d6",
    card: "#1f1d12",
    cardForeground: "#fff6d6",
    primary: "#ffd426",
    primaryForeground: "#15130a",
    secondary: "#2a2718",
    secondaryForeground: "#fff6d6",
    muted: "#2a2718",
    mutedForeground: "#b8ae8a",
    destructive: "#ff6b5e",
    destructiveForeground: "#15130a",
    border: "#37331f",
    input: "#2a2718",
    crystal: "#24210f",
    onCrystal: "#fff6d6",
    onCrystalMuted: "#c9be94",
    gold: "#ffd426",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};

// The app's display face (wordmark, place numerals, titles); loaded in app/_layout.tsx.
export const display = { bold: "Unbounded_700Bold", heavy: "Unbounded_800ExtraBold" } as const;
