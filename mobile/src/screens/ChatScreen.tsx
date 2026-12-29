import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Socket } from "socket.io-client";
import { createSocket } from "../socket";
import { AckResponse, Message, OnlineUser, Room, User } from "../types";
import { avatarColor, formatTime, initials, roomDisplayName } from "../utils";

interface Props {
  token: string;
  user: User;
  room: Room;
  onBack: () => void;
  onGuestExpired: () => void;
}

function ChatScreen({ token, user, room, onBack, onGuestExpired }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([]);
  const [typingUsers, setTypingUsers] = useState<Record<string, string>>({});
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  const socketRef = useRef<Socket | null>(null);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const typingStopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const socket = createSocket(token);
    socketRef.current = socket;
    const timers: Record<string, ReturnType<typeof setTimeout>> = {};

    const clearTimer = (userId: string) => {
      if (timers[userId]) {
        clearTimeout(timers[userId]);
        delete timers[userId];
      }
    };

    const removeTyping = (userId: string) => {
      clearTimer(userId);
      setTypingUsers(prev => {
        if (!(userId in prev)) return prev;
        const next = { ...prev };
        delete next[userId];
        return next;
      });
    };

    const onConnect = () => {
      setConnected(true);
      setError("");
      socket.emit("joinRoom", { roomId: room._id }, (response: AckResponse) => {
        setLoading(false);
        if (!response || !response.ok) {
          setError((response && response.error) || "Failed to join room");
        }
      });
    };

    const onDisconnect = () => {
      setConnected(false);
      setOnlineUsers([]);
    };

    const onConnectError = (err: Error) => {
      setConnected(false);
      setLoading(false);
      setError(err.message || "Unable to connect to chat server");
    };

    const onGuestExpiredEvent = () => {
      onGuestExpired();
    };

    const onHistory = (payload: { roomId: string; messages: Message[] }) => {
      if (payload.roomId !== room._id) return;
      setMessages(payload.messages || []);
      setLoading(false);
    };

    const onMessage = (payload: { roomId: string; message: Message }) => {
      if (payload.roomId !== room._id) return;
      setMessages(prev => {
        if (prev.some(item => item._id === payload.message._id)) return prev;
        return [...prev, payload.message];
      });
    };

    const onOnlineUsers = (payload: { roomId: string; users: OnlineUser[] }) => {
      if (payload.roomId !== room._id) return;
      setOnlineUsers(payload.users || []);
    };

    const onTyping = (payload: {
      roomId: string;
      user: { id: string; username: string };
      isTyping: boolean;
    }) => {
      if (payload.roomId !== room._id) return;
      const typingUserId = payload.user && payload.user.id;
      if (!typingUserId || typingUserId === user.id) return;
      if (payload.isTyping) {
        setTypingUsers(prev => ({ ...prev, [typingUserId]: payload.user.username }));
        clearTimer(typingUserId);
        timers[typingUserId] = setTimeout(() => removeTyping(typingUserId), 4000);
      } else {
        removeTyping(typingUserId);
      }
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);
    socket.on("roomHistory", onHistory);
    socket.on("chatMessage", onMessage);
    socket.on("onlineUsers", onOnlineUsers);
    socket.on("typing", onTyping);
    socket.on("guestExpired", onGuestExpiredEvent);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
      socket.off("roomHistory", onHistory);
      socket.off("chatMessage", onMessage);
      socket.off("onlineUsers", onOnlineUsers);
      socket.off("typing", onTyping);
      socket.off("guestExpired", onGuestExpiredEvent);
      Object.keys(timers).forEach(clearTimer);
      if (typingStopTimer.current) clearTimeout(typingStopTimer.current);
      socket.emit("leaveRoom", { roomId: room._id });
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token, room._id, user.id, onGuestExpired]);

  const emitTyping = useCallback(
    (isTyping: boolean) => {
      const socket = socketRef.current;
      if (!socket) return;
      socket.emit("typing", { roomId: room._id, isTyping });
      if (typingStopTimer.current) clearTimeout(typingStopTimer.current);
      if (isTyping) {
        typingStopTimer.current = setTimeout(() => {
          if (socketRef.current) {
            socketRef.current.emit("typing", { roomId: room._id, isTyping: false });
          }
        }, 1500);
      }
    },
    [room._id],
  );

  const handleChangeText = (value: string) => {
    setText(value);
    if (error) setError("");
    emitTyping(value.trim().length > 0);
  };

  const sendMessage = () => {
    const trimmed = text.trim();
    if (!trimmed) {
      setError("Message cannot be empty");
      return;
    }
    const socket = socketRef.current;
    if (!socket) return;
    setSending(true);
    setError("");
    socket.emit("chatMessage", { roomId: room._id, text: trimmed }, (response: AckResponse) => {
      setSending(false);
      if (response && response.ok) {
        setText("");
        emitTyping(false);
      } else {
        setError((response && response.error) || "Failed to send message");
      }
    });
  };

  const displayName = roomDisplayName(room, user.id);
  const typingNames = Object.values(typingUsers);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack}>
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <View style={[styles.avatar, { backgroundColor: avatarColor(displayName) }]}>
          <Text style={styles.avatarText}>{initials(displayName)}</Text>
        </View>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {displayName}
          </Text>
          <Text style={styles.headerSubtitle}>
            {connected ? `${onlineUsers.length} online` : "Connecting..."}
            {room.type === "dm" ? " - direct message" : ""}
          </Text>
        </View>
        <View style={[styles.statusDot, connected ? styles.statusOnline : styles.statusOffline]} />
      </View>

      {onlineUsers.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.onlineBar}
          contentContainerStyle={styles.onlineBarContent}
        >
          {onlineUsers.map(person => (
            <View key={person.id} style={styles.onlineChip}>
              <View style={styles.onlineDot} />
              <Text style={styles.onlineChipText}>
                {person.username}
                {person.id === user.id ? " (you)" : ""}
              </Text>
            </View>
          ))}
        </ScrollView>
      )}

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <ScrollView
        ref={scrollRef}
        style={styles.messages}
        contentContainerStyle={styles.messagesContent}
        onContentSizeChange={() => {
          if (scrollRef.current) scrollRef.current.scrollToEnd({ animated: true });
        }}
        keyboardShouldPersistTaps="handled"
      >
        {loading ? (
          <ActivityIndicator color="#00a884" style={styles.loader} />
        ) : messages.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyTitle}>No messages yet</Text>
            <Text style={styles.emptyText}>Say hello to start the conversation.</Text>
          </View>
        ) : (
          messages.map(message => {
            const sender = message.sender;
            const senderId = sender ? sender._id : "";
            const isOwn = senderId === user.id;
            return (
              <View
                key={message._id}
                style={[styles.messageRow, isOwn ? styles.messageRowOwn : null]}
              >
                <View style={[styles.bubble, isOwn ? styles.bubbleOwn : styles.bubbleOther]}>
                  {!isOwn && (
                    <Text style={styles.senderName}>{sender ? sender.username : "Unknown"}</Text>
                  )}
                  <Text style={styles.messageText}>{message.text}</Text>
                  <Text style={styles.messageTime}>{formatTime(message.createdAt)}</Text>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {typingNames.length > 0 && (
        <Text style={styles.typing}>
          {typingNames.length === 1
            ? `${typingNames[0]} is typing...`
            : typingNames.length === 2
            ? `${typingNames[0]} and ${typingNames[1]} are typing...`
            : "Several people are typing..."}
        </Text>
      )}

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          value={text}
          onChangeText={handleChangeText}
          placeholder={connected ? "Type a message" : "Connecting..."}
          placeholderTextColor="#6b7c85"
          editable={connected && !sending}
          maxLength={2000}
          multiline
        />
        <Pressable
          style={[
            styles.sendBtn,
            (!text.trim() || sending || !connected) && styles.sendBtnDisabled,
          ]}
          onPress={sendMessage}
          disabled={!text.trim() || sending || !connected}
        >
          <Text style={styles.sendBtnText}>Send</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0b141a" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 10,
    backgroundColor: "#111b21",
    borderBottomWidth: 1,
    borderBottomColor: "#233138",
  },
  backBtn: { paddingHorizontal: 8, paddingVertical: 8, marginRight: 2 },
  backText: { color: "#00a884", fontSize: 13.5, fontWeight: "700" },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 9,
  },
  avatarText: { color: "#ffffff", fontWeight: "700", fontSize: 12 },
  headerInfo: { flex: 1, minWidth: 0 },
  headerTitle: { color: "#e9edef", fontSize: 15, fontWeight: "700" },
  headerSubtitle: { color: "#8696a0", fontSize: 11.5, marginTop: 2 },
  statusDot: { width: 9, height: 9, borderRadius: 5, marginLeft: 8 },
  statusOnline: { backgroundColor: "#25d366" },
  statusOffline: { backgroundColor: "#8696a0" },
  onlineBar: {
    maxHeight: 42,
    backgroundColor: "#111b21",
    borderBottomWidth: 1,
    borderBottomColor: "#233138",
  },
  onlineBarContent: { paddingHorizontal: 12, paddingVertical: 8, gap: 8 },
  onlineChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#202c33",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginRight: 6,
  },
  onlineDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#25d366",
    marginRight: 6,
  },
  onlineChipText: { color: "#e9edef", fontSize: 11.5, fontWeight: "600" },
  error: { color: "#f15c6d", fontSize: 12.5, paddingHorizontal: 14, paddingTop: 8 },
  messages: { flex: 1 },
  messagesContent: { padding: 14, flexGrow: 1, justifyContent: "flex-end" },
  loader: { marginTop: 40 },
  emptyWrap: { alignItems: "center", paddingVertical: 50 },
  emptyTitle: { color: "#e9edef", fontSize: 15, fontWeight: "700" },
  emptyText: { color: "#8696a0", fontSize: 12.5, marginTop: 6 },
  messageRow: { flexDirection: "row", marginVertical: 3 },
  messageRowOwn: { justifyContent: "flex-end" },
  bubble: { maxWidth: "82%", borderRadius: 12, paddingHorizontal: 11, paddingVertical: 7 },
  bubbleOwn: { backgroundColor: "#005c4b", borderBottomRightRadius: 4 },
  bubbleOther: { backgroundColor: "#202c33", borderBottomLeftRadius: 4 },
  senderName: { color: "#53bdeb", fontSize: 11.5, fontWeight: "700", marginBottom: 2 },
  messageText: { color: "#e9edef", fontSize: 14, lineHeight: 20 },
  messageTime: {
    color: "rgba(233,237,239,0.55)",
    fontSize: 10,
    textAlign: "right",
    marginTop: 3,
  },
  typing: {
    color: "#00a884",
    fontSize: 12,
    paddingHorizontal: 16,
    paddingBottom: 6,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    padding: 10,
    backgroundColor: "#111b21",
    borderTopWidth: 1,
    borderTopColor: "#233138",
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: "#2a3942",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: "#e9edef",
    fontSize: 14,
    maxHeight: 110,
  },
  sendBtn: {
    backgroundColor: "#00a884",
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  sendBtnDisabled: { opacity: 0.45 },
  sendBtnText: { color: "#04231c", fontWeight: "700", fontSize: 13.5 },
});

export default ChatScreen;
