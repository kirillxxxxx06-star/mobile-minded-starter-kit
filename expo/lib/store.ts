import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

import { useReduceMotion } from "./motion";

// What this phone remembers: the Potato mode switch and the test account. Nothing here leaves the phone.
export type AppState = { potato: boolean; account: { name: string } | null };

const KEY = "pulse.state.v1";
let state: AppState = { potato: false, account: null };
const listeners = new Set<() => void>();

AsyncStorage.getItem(KEY)
  .then((raw) => {
    if (!raw) return;
    state = { ...state, ...(JSON.parse(raw) as Partial<AppState>) };
    listeners.forEach((l) => l());
  })
  .catch(() => {});

export function setAppState(patch: Partial<AppState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
  AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, () => state, () => state);
}

/** True when heavy motion and effects are off: Potato mode, or the system's Reduce Motion. */
export function useCalm(): boolean {
  const reduce = useReduceMotion();
  return useAppState().potato || reduce;
}
