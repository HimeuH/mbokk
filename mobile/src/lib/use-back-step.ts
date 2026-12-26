import { useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { BackHandler } from "react-native";

/** The phone's own back button goes one step back before leaving the screen. */
export function useBackStep(active: boolean, back: () => void) {
  useFocusEffect(
    useCallback(() => {
      const listener = BackHandler.addEventListener("hardwareBackPress", () => {
        if (active) back();
        return active;
      });
      return () => listener.remove();
    }, [active, back]),
  );
}
