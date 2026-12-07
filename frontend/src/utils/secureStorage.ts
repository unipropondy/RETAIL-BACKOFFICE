// ==============================================================================
// Author: JENCY
// Started Date: 24-11-2026
// Project: Supermarket Retail Backoffice
// File: src/utils/secureStorage.ts
// Description: Secure token & session storage (expo-secure-store on native,
//              AsyncStorage on web). Never stores plaintext passwords.
// ==============================================================================

import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";

const TOKEN_KEY = "unipro_auth_token";
const SESSION_KEY = "@backoffice_active_session";
const REMEMBER_USERNAME_KEY = "unipro_remembered_username";
const REMEMBER_ME_FLAG_KEY = "unipro_remember_me_enabled";

async function setSecureItem(key: string, value: string): Promise<void> {
  if (Platform.OS === "web") {
    await AsyncStorage.setItem(key, value);
  } else {
    await SecureStore.setItemAsync(key, value);
  }
}

async function getSecureItem(key: string): Promise<string | null> {
  if (Platform.OS === "web") {
    return AsyncStorage.getItem(key);
  }
  return SecureStore.getItemAsync(key);
}

async function removeSecureItem(key: string): Promise<void> {
  if (Platform.OS === "web") {
    await AsyncStorage.removeItem(key);
  } else {
    await SecureStore.deleteItemAsync(key);
  }
}

export async function saveRememberedUsername(username: string): Promise<void> {
  await setSecureItem(REMEMBER_USERNAME_KEY, username.trim());
  await setSecureItem(REMEMBER_ME_FLAG_KEY, "true");
}

export async function getRememberedUsername(): Promise<{
  rememberMe: boolean;
  username: string;
}> {
  const [flag, savedUser] = await Promise.all([
    getSecureItem(REMEMBER_ME_FLAG_KEY),
    getSecureItem(REMEMBER_USERNAME_KEY),
  ]);
  if (flag === "true" && savedUser) {
    return { rememberMe: true, username: savedUser };
  }
  return { rememberMe: false, username: "" };
}

export async function clearRememberedUsername(): Promise<void> {
  await Promise.all([
    removeSecureItem(REMEMBER_USERNAME_KEY),
    removeSecureItem(REMEMBER_ME_FLAG_KEY),
  ]);
}

export async function saveAuthToken(token: string): Promise<void> {
  if (Platform.OS === "web") {
    await AsyncStorage.setItem(TOKEN_KEY, token);
  } else {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  }
}

export async function getAuthToken(): Promise<string | null> {
  if (Platform.OS === "web") {
    return AsyncStorage.getItem(TOKEN_KEY);
  }
  return SecureStore.getItemAsync(TOKEN_KEY);
}

export async function saveSessionData(session: Record<string, unknown>): Promise<void> {
  await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export async function getSessionData<T>(): Promise<T | null> {
  const raw = await AsyncStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  return JSON.parse(raw) as T;
}

export async function clearAuthSession(): Promise<void> {
  if (Platform.OS === "web") {
    await AsyncStorage.removeItem(TOKEN_KEY);
  } else {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  }
  await AsyncStorage.removeItem(SESSION_KEY);
}
