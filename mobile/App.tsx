import React, { useEffect, useState } from "react";
import { ActivityIndicator, Image, StatusBar, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiRequest } from "./src/api";
import { setApiUrl } from "./src/config";
import { Room, User } from "./src/types";
import AuthScreen from "./src/screens/AuthScreen";
import RoomsScreen from "./src/screens/RoomsScreen";
import ChatScreen from "./src/screens/ChatScreen";

interface AuthState {
  token: string;
  user: User;
}

function AppContent() {
  const [loading, setLoading] = useState(true);
  const [auth, setAuth] = useState<AuthState | null>(null);
  const [activeRoom, setActiveRoom] = useState<Room | null>(null);

  useEffect(() => {
    const restore = async () => {
      try {
        const storedUrl = await AsyncStorage.getItem("chatter_api_url");
        if (storedUrl) {
          setApiUrl(storedUrl);
        }
        const token = await AsyncStorage.getItem("chatter_token");
        const rawUser = await AsyncStorage.getItem("chatter_user");
        if (token && rawUser) {
          try {
            const data = await apiRequest<{ user: User }>("/api/auth/me", { token });
            setAuth({ token, user: data.user });
            await AsyncStorage.setItem("chatter_user", JSON.stringify(data.user));
          } catch {
            await AsyncStorage.removeItem("chatter_token");
            await AsyncStorage.removeItem("chatter_user");
          }
        }
      } catch {
        setAuth(null);
      } finally {
        setLoading(false);
      }
    };
    restore();
  }, []);

  const handleAuth = async (token: string, user: User) => {
    await AsyncStorage.setItem("chatter_token", token);
    await AsyncStorage.setItem("chatter_user", JSON.stringify(user));
    setAuth({ token, user });
  };

  const handleLogout = async () => {
    await AsyncStorage.removeItem("chatter_token");
    await AsyncStorage.removeItem("chatter_user");
    setActiveRoom(null);
    setAuth(null);
  };

  if (loading) {
    return (
      <View style={styles.splash}>
        <View style={styles.brandMark}>
          <Image source={require("./src/assets/logo-mark.png")} style={styles.brandLogo} resizeMode="contain" />
        </View>
        <ActivityIndicator color="#00a884" style={styles.spinner} />
        <Text style={styles.splashText}>Checking session...</Text>
      </View>
    );
  }

  if (!auth) {
    return <AuthScreen onAuth={handleAuth} />;
  }

  if (activeRoom) {
    return (
      <ChatScreen
        token={auth.token}
        user={auth.user}
        room={activeRoom}
        onBack={() => setActiveRoom(null)}
        onGuestExpired={handleLogout}
      />
    );
  }

  return (
    <RoomsScreen
      token={auth.token}
      user={auth.user}
      onSelectRoom={setActiveRoom}
      onLogout={handleLogout}
    />
  );
}

function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
        <AppContent />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#0b141a" },
  splash: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0b141a",
  },
  brandMark: {
    width: 56,
    height: 56,
    borderRadius: 17,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
    padding: 5,
  },
  brandLogo: { width: "100%", height: "100%" },
  spinner: { marginTop: 18 },
  splashText: { color: "#8696a0", fontSize: 13, marginTop: 10 },
});

export default App;
