import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

// The browser has no secure store. The web build is for development only.
const web = Platform.OS === "web";

export async function readItem(key: string): Promise<string | null> {
  return web ? localStorage.getItem(key) : SecureStore.getItemAsync(key);
}

export async function writeItem(key: string, value: string | null): Promise<void> {
  if (web) {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } else if (value === null) await SecureStore.deleteItemAsync(key);
  else await SecureStore.setItemAsync(key, value);
}
