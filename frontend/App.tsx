// ==============================================================================
// Author: JENCY
// Started Date: 24-11-2026
// Project: Supermarket Retail Backoffice
// File: App.tsx
// Description: Main application root with secure token storage, backend logout,
//              and HQ/Outlet dashboard routing.
// ==============================================================================

import React, { useState, useEffect } from "react";
import { StatusBar } from "expo-status-bar";
import { StyleSheet, View, ActivityIndicator } from "react-native";
import LoginScreen, { LoginSuccessPayload } from "./src/screens/login";
import BackofficeHomeScreen from "./src/screens/Home";
import { ConfigProvider } from "./src/config/ConfigProvider";
import { ThemeProvider, useAppTheme } from "./src/context/ThemeContext";
import { getBackendBaseUrl } from "./src/config/appConfig";
import {
  saveAuthToken,
  getAuthToken,
  saveSessionData,
  getSessionData,
  clearAuthSession,
} from "./src/utils/secureStorage";

const API_URL = getBackendBaseUrl();

function AppContent() {
  const { theme } = useAppTheme();
  const [session, setSession] = useState<LoginSuccessPayload | null>(null);
  const [isRestoring, setIsRestoring] = useState(true);

  useEffect(() => {
    const restoreSession = async () => {
      try {
        const [token, saved] = await Promise.all([
          getAuthToken(),
          getSessionData<LoginSuccessPayload>(),
        ]);
        if (token && saved && saved.userCode) {
          const baseUrl = getBackendBaseUrl();
          const verifyRes = await fetch(`${baseUrl}/api/auth/permissions`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (verifyRes.ok) {
            setSession({ ...saved, token });
          } else {
            await clearAuthSession();
          }
        }
      } catch (e) {
        console.warn("⚠️ Could not restore user session from secure storage.");
      } finally {
        setIsRestoring(false);
      }
    };

    restoreSession();
  }, []);

  const handleLoginSuccess = async (payload: LoginSuccessPayload) => {
    setSession(payload);
    try {
      await saveAuthToken(payload.token);
      const { token: _omit, ...sessionWithoutToken } = payload;
      await saveSessionData(sessionWithoutToken);
    } catch (e) {
      console.warn("⚠️ Could not persist session to secure storage.");
    }
  };

  const handleLogout = async () => {
    const activeToken = session?.token || (await getAuthToken());
    setSession(null);
    try {
      if (activeToken) {
        await fetch(`${API_URL}/api/auth/logout`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${activeToken}`,
          },
        }).catch(() => {});
      }
      await clearAuthSession();
    } catch (e) {
      console.warn("⚠️ Could not clear session from secure storage.");
    }
  };

  if (isRestoring) {
    return (
      <View style={[styles.container, styles.centerLoader, { backgroundColor: theme.pageBg }]}>
        <ActivityIndicator size="large" color={theme.burgundy} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.pageBg }]}>
      {!session ? (
        <LoginScreen onLoginSuccess={handleLoginSuccess} />
      ) : (
        <BackofficeHomeScreen session={session} onLogout={handleLogout} />
      )}
      <StatusBar style="dark" />
    </View>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ConfigProvider>
        <AppContent />
      </ConfigProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: "100%",
    height: "100%",
    backgroundColor: "#ffffff",
  },
  centerLoader: {
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#ffffff",
  },
});
