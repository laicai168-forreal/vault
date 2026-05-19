import AsyncStorage from "@react-native-async-storage/async-storage";

import { AuthSession } from "../types/auth";

const STORAGE_KEY = "@malo_mobile_auth";

export async function readStoredSession(): Promise<AuthSession | null> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as AuthSession;
  } catch {
    await AsyncStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

export async function persistSession(session: AuthSession) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

export async function clearStoredSession() {
  await AsyncStorage.removeItem(STORAGE_KEY);
}
