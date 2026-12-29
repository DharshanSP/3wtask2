import React, { useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiRequest } from "../api";
import { getApiUrl, setApiUrl } from "../config";
import { AuthResponse } from "../types";

type Mode = "login" | "register" | "guest";

interface Props {
  onAuth: (token: string, user: AuthResponse["user"]) => void;
}

function AuthScreen({ onAuth }: Props) {
  const [mode, setMode] = useState<Mode>("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [serverUrl, setServerUrl] = useState(getApiUrl());
  const [showServer, setShowServer] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError("");
    const cleanName = username.trim();
    if (!cleanName) {
      setError("Please enter a username");
      return;
    }
    if (mode !== "guest" && password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    setApiUrl(serverUrl);
    await AsyncStorage.setItem("chatter_api_url", serverUrl.trim());

    setLoading(true);
    try {
      let data: AuthResponse;
      if (mode === "login") {
        data = await apiRequest<AuthResponse>("/api/auth/login", {
          method: "POST",
          body: { username: cleanName, password },
        });
      } else if (mode === "register") {
        data = await apiRequest<AuthResponse>("/api/auth/register", {
          method: "POST",
          body: { username: cleanName, password },
        });
      } else {
        data = await apiRequest<AuthResponse>("/api/auth/guest", {
          method: "POST",
          body: { username: cleanName },
        });
      }
      onAuth(data.token, data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.brandRow}>
          <View style={styles.brandMark}>
            <Image source={require("../assets/logo-mark.png")} style={styles.brandLogo} resizeMode="contain" />
          </View>
          <View style={styles.flex}>
            <Text style={styles.title}>Chatter</Text>
            <Text style={styles.subtitle}>Real-time rooms, DMs and presence</Text>
          </View>
        </View>

        <View style={styles.tabs}>
          {(["login", "register", "guest"] as Mode[]).map(tab => (
            <TouchableOpacity
              key={tab}
              style={[styles.tab, mode === tab && styles.tabActive]}
              onPress={() => {
                setMode(tab);
                setError("");
              }}
            >
              <Text style={[styles.tabText, mode === tab && styles.tabTextActive]}>
                {tab === "login" ? "Login" : tab === "register" ? "Register" : "Guest"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Username</Text>
        <TextInput
          style={styles.input}
          value={username}
          onChangeText={setUsername}
          placeholder="e.g. dharshan_07"
          placeholderTextColor="#6b7c85"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={20}
          editable={!loading}
        />

        {mode !== "guest" && (
          <>
            <Text style={styles.label}>Password</Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="At least 6 characters"
              placeholderTextColor="#6b7c85"
              secureTextEntry
              autoCapitalize="none"
              editable={!loading}
            />
          </>
        )}

        {mode === "guest" && (
          <Text style={styles.hint}>
            Guest mode creates a temporary account without a password. Pick a unique username.
          </Text>
        )}

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <TouchableOpacity
          style={[styles.primaryBtn, loading && styles.btnDisabled]}
          onPress={submit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#04231c" />
          ) : (
            <Text style={styles.primaryBtnText}>
              {mode === "login"
                ? "Login"
                : mode === "register"
                ? "Create account"
                : "Continue as guest"}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setShowServer(prev => !prev)}>
          <Text style={styles.serverToggle}>
            {showServer ? "Hide server settings" : "Server settings"}
          </Text>
        </TouchableOpacity>

        {showServer && (
          <View style={styles.serverBox}>
            <Text style={styles.label}>Backend URL</Text>
            <TextInput
              style={styles.input}
              value={serverUrl}
              onChangeText={setServerUrl}
              placeholder="http://10.0.2.2:5000"
              placeholderTextColor="#6b7c85"
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Text style={styles.hint}>
              Use http://10.0.2.2:5000 on the Android emulator, or your computer LAN IP for a
              physical device.
            </Text>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 24,
    backgroundColor: "#0b141a",
  },
  brandRow: { flexDirection: "row", alignItems: "center", marginBottom: 24 },
  brandMark: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
    padding: 5,
    marginRight: 14,
  },
  brandLogo: { width: "100%", height: "100%" },
  title: { color: "#e9edef", fontSize: 24, fontWeight: "700" },
  subtitle: { color: "#8696a0", fontSize: 13, marginTop: 2 },
  tabs: {
    flexDirection: "row",
    backgroundColor: "#182229",
    borderRadius: 12,
    padding: 4,
    marginBottom: 18,
  },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 9, alignItems: "center" },
  tabActive: { backgroundColor: "#008069" },
  tabText: { color: "#8696a0", fontSize: 13, fontWeight: "600" },
  tabTextActive: { color: "#ffffff" },
  label: {
    color: "#8696a0",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 6,
    marginTop: 10,
  },
  input: {
    backgroundColor: "#2a3942",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: "#e9edef",
    fontSize: 14,
  },
  hint: { color: "#8696a0", fontSize: 12, lineHeight: 18, marginTop: 10 },
  error: { color: "#f15c6d", fontSize: 12.5, marginTop: 10 },
  primaryBtn: {
    backgroundColor: "#00a884",
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 18,
  },
  btnDisabled: { opacity: 0.6 },
  primaryBtnText: { color: "#04231c", fontWeight: "700", fontSize: 14.5 },
  serverToggle: {
    color: "#00a884",
    fontSize: 12.5,
    fontWeight: "600",
    textAlign: "center",
    marginTop: 18,
  },
  serverBox: { marginTop: 4 },
});

export default AuthScreen;
