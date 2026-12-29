import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { apiRequest } from "../api";
import { createSocket } from "../socket";
import { Room, User } from "../types";
import { avatarColor, getOtherMember, initials, roomDisplayName } from "../utils";

interface Props {
  token: string;
  user: User;
  onSelectRoom: (room: Room) => void;
  onLogout: () => void;
}

function RoomsScreen({ token, user, onSelectRoom, onLogout }: Props) {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [tab, setTab] = useState<"rooms" | "people">("rooms");
  const [newRoomName, setNewRoomName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    try {
      const [roomsData, usersData] = await Promise.all([
        apiRequest<{ rooms: Room[] }>("/api/rooms", { token }),
        apiRequest<{ users: User[] }>("/api/users", { token }),
      ]);
      setRooms(roomsData.rooms);
      setUsers(usersData.users);
      setError("");
    } catch (err) {
      if (err instanceof Error && (err as Error & { status?: number }).status === 401) {
        onLogout();
        return;
      }
      setError(err instanceof Error ? err.message : "Failed to load rooms");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token, onLogout]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const socket = createSocket(token);
    const onPresenceChange = () => {
      load();
    };
    socket.on("connect", onPresenceChange);
    socket.on("onlinePeople", onPresenceChange);

    return () => {
      socket.off("connect", onPresenceChange);
      socket.off("onlinePeople", onPresenceChange);
      socket.disconnect();
    };
  }, [token, load]);

  const createRoom = async () => {
    const name = newRoomName.trim();
    if (!name) {
      setError("Enter a room name");
      return;
    }
    setError("");
    setCreating(true);
    try {
      const data = await apiRequest<{ room: Room }>("/api/rooms", {
        method: "POST",
        token,
        body: { name },
      });
      setNewRoomName("");
      setRooms(prev => [data.room, ...prev.filter(r => r._id !== data.room._id)]);
      onSelectRoom(data.room);
    } catch (err) {
      if (err instanceof Error && (err as Error & { status?: number }).status === 401) {
        onLogout();
        return;
      }
      setError(err instanceof Error ? err.message : "Failed to create room");
    } finally {
      setCreating(false);
    }
  };

  const openDm = async (person: User) => {
    setError("");
    try {
      const data = await apiRequest<{ room: Room }>("/api/rooms/dm", {
        method: "POST",
        token,
        body: { userId: person.id },
      });
      setRooms(prev => [data.room, ...prev.filter(r => r._id !== data.room._id)]);
      onSelectRoom(data.room);
    } catch (err) {
      if (err instanceof Error && (err as Error & { status?: number }).status === 401) {
        onLogout();
        return;
      }
      setError(err instanceof Error ? err.message : "Failed to open direct message");
    }
  };

  const renderRoom = ({ item }: { item: Room }) => {
    const name = roomDisplayName(item, user.id);
    const memberCount = (item.members || []).length;
    const preview =
      item.type === "dm" ? "Direct message" : `${memberCount} member${memberCount === 1 ? "" : "s"}`;
    return (
      <TouchableOpacity style={styles.row} onPress={() => onSelectRoom(item)}>
        <View style={[styles.avatar, { backgroundColor: avatarColor(name) }]}>
          <Text style={styles.avatarText}>{initials(name)}</Text>
        </View>
        <View style={styles.rowInfo}>
          <Text style={styles.rowTitle} numberOfLines={1}>
            {name}
          </Text>
          <Text style={styles.rowSubtitle} numberOfLines={1}>
            {preview}
          </Text>
        </View>
        {item.type === "dm" && <Text style={styles.tag}>DM</Text>}
      </TouchableOpacity>
    );
  };

  const renderPerson = ({ item }: { item: User }) => {
    const existing = rooms.find(
      room =>
        room.type === "dm" &&
        getOtherMember(room, user.id) &&
        getOtherMember(room, user.id)?._id === item.id,
    );
    return (
      <View style={styles.row}>
        <View style={[styles.avatar, { backgroundColor: avatarColor(item.username) }]}>
          <Text style={styles.avatarText}>{item.username.slice(0, 1).toUpperCase()}</Text>
        </View>
        <View style={styles.rowInfo}>
          <Text style={styles.rowTitle} numberOfLines={1}>
            {item.username}
            {item.isGuest ? " (guest)" : ""}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.smallBtn}
          onPress={() => (existing ? onSelectRoom(existing) : openDm(item))}
        >
          <Text style={styles.smallBtnText}>{existing ? "Open" : "Chat"}</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={[styles.avatar, { backgroundColor: avatarColor(user.username) }]}>
          <Text style={styles.avatarText}>{user.username.slice(0, 1).toUpperCase()}</Text>
        </View>
        <View style={styles.rowInfo}>
          <Text style={styles.username}>{user.username}</Text>
          <Text style={styles.userMeta}>{user.isGuest ? "Guest" : "Member"}</Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, tab === "rooms" && styles.tabActive]}
          onPress={() => setTab("rooms")}
        >
          <Text style={[styles.tabText, tab === "rooms" && styles.tabTextActive]}>Rooms</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, tab === "people" && styles.tabActive]}
          onPress={() => {
            setTab("people");
            load();
          }}
        >
          <Text style={[styles.tabText, tab === "people" && styles.tabTextActive]}>People</Text>
        </TouchableOpacity>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {tab === "rooms" ? (
        <>
          <View style={styles.createRow}>
            <TextInput
              style={styles.createInput}
              placeholder="New room name"
              placeholderTextColor="#6b7c85"
              value={newRoomName}
              onChangeText={setNewRoomName}
              maxLength={40}
              editable={!creating}
            />
            <TouchableOpacity
              style={[styles.createBtn, creating && styles.btnDisabled]}
              onPress={createRoom}
              disabled={creating}
            >
              <Text style={styles.createBtnText}>{creating ? "..." : "Create"}</Text>
            </TouchableOpacity>
          </View>
          <FlatList
            data={rooms}
            keyExtractor={item => item._id}
            renderItem={renderRoom}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  setRefreshing(true);
                  load();
                }}
                tintColor="#00a884"
              />
            }
            ListEmptyComponent={
              loading ? (
                <ActivityIndicator color="#00a884" style={styles.loader} />
              ) : (
                <Text style={styles.emptyText}>No rooms yet. Create one above.</Text>
              )
            }
          />
        </>
      ) : (
        <FlatList
          data={users}
          keyExtractor={item => item.id}
          renderItem={renderPerson}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            loading ? (
              <ActivityIndicator color="#00a884" style={styles.loader} />
            ) : (
              <Text style={styles.emptyText}>No other users online right now.</Text>
            )
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0b141a" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    backgroundColor: "#111b21",
    borderBottomWidth: 1,
    borderBottomColor: "#233138",
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  avatarText: { color: "#ffffff", fontWeight: "700", fontSize: 13 },
  rowInfo: { flex: 1, minWidth: 0 },
  username: { color: "#e9edef", fontSize: 15, fontWeight: "700" },
  userMeta: { color: "#8696a0", fontSize: 12, marginTop: 2 },
  logoutBtn: {
    borderWidth: 1,
    borderColor: "#233138",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  logoutText: { color: "#8696a0", fontSize: 12, fontWeight: "600" },
  tabs: { flexDirection: "row", padding: 12, gap: 8 },
  tab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    backgroundColor: "#182229",
    alignItems: "center",
  },
  tabActive: { backgroundColor: "#008069" },
  tabText: { color: "#8696a0", fontSize: 13, fontWeight: "600" },
  tabTextActive: { color: "#ffffff" },
  error: { color: "#f15c6d", fontSize: 12.5, paddingHorizontal: 16, paddingBottom: 6 },
  createRow: { flexDirection: "row", paddingHorizontal: 12, gap: 8, marginBottom: 8 },
  createInput: {
    flex: 1,
    backgroundColor: "#2a3942",
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: "#e9edef",
    fontSize: 13.5,
  },
  createBtn: {
    backgroundColor: "#00a884",
    borderRadius: 9,
    paddingHorizontal: 16,
    justifyContent: "center",
  },
  btnDisabled: { opacity: 0.6 },
  createBtnText: { color: "#04231c", fontWeight: "700", fontSize: 13 },
  listContent: { paddingHorizontal: 12, paddingBottom: 24 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 10,
  },
  rowTitle: { color: "#e9edef", fontSize: 14, fontWeight: "600" },
  rowSubtitle: { color: "#8696a0", fontSize: 12, marginTop: 2 },
  tag: {
    color: "#4fe0b8",
    fontSize: 10,
    fontWeight: "700",
    backgroundColor: "rgba(0,168,132,0.2)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: "hidden",
  },
  smallBtn: {
    backgroundColor: "#202c33",
    borderWidth: 1,
    borderColor: "#233138",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  smallBtnText: { color: "#e9edef", fontSize: 12, fontWeight: "600" },
  emptyText: { color: "#8696a0", fontSize: 13, textAlign: "center", marginTop: 30 },
  loader: { marginTop: 30 },
});

export default RoomsScreen;
