import React, { useCallback, useEffect, useRef, useState } from "react";
import { apiRequest } from "../api";
import { createSocket } from "../socket";
import ChatRoom from "./ChatRoom";
import Sidebar from "./Sidebar";
import OnlineUsersList from "./OnlineUsersList";

function ChatApp({ token, user, onLogout }) {
  const [rooms, setRooms] = useState([]);
  const [users, setUsers] = useState([]);
  const [activeRoom, setActiveRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState({});
  const [status, setStatus] = useState("connecting");
  const [loadingRoom, setLoadingRoom] = useState(false);
  const [error, setError] = useState("");

  const socketRef = useRef(null);
  const activeRoomRef = useRef(null);
  const typingTimers = useRef({});
  const typingStopTimer = useRef(null);

  useEffect(() => {
    activeRoomRef.current = activeRoom;
  }, [activeRoom]);

  const loadRooms = useCallback(async () => {
    try {
      const data = await apiRequest("/api/rooms", { token });
      setRooms((prev) =>
        data.rooms.map((room) => {
          const existing = prev.find((item) => item._id === room._id);
          return existing && existing.lastMessage
            ? { ...room, lastMessage: existing.lastMessage }
            : room;
        })
      );
    } catch (err) {
      if (err.status === 401) {
        onLogout();
        return;
      }
      setError(err.message);
    }
  }, [token, onLogout]);

  const loadUsers = useCallback(async () => {
    try {
      const data = await apiRequest("/api/users", { token });
      setUsers(data.users);
    } catch (err) {
      if (err.status === 401) {
        onLogout();
        return;
      }
      setError(err.message);
    }
  }, [token, onLogout]);

  const refresh = useCallback(() => {
    loadRooms();
    loadUsers();
  }, [loadRooms, loadUsers]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    const socket = createSocket(token);
    socketRef.current = socket;
    const timers = typingTimers.current;

    const clearTypingTimer = (userId) => {
      if (timers[userId]) {
        clearTimeout(timers[userId]);
        delete timers[userId];
      }
    };

    const removeTypingUser = (userId) => {
      clearTypingTimer(userId);
      setTypingUsers((prev) => {
        if (!(userId in prev)) return prev;
        const next = { ...prev };
        delete next[userId];
        return next;
      });
    };

    const onConnect = () => {
      setStatus("online");
      setError("");
      loadUsers();
      const room = activeRoomRef.current;
      if (room) {
        socket.emit("joinRoom", { roomId: room._id }, (response) => {
          if (response && !response.ok) setError(response.error || "Failed to rejoin room");
        });
      }
    };

    const onDisconnect = () => {
      setStatus("offline");
      setOnlineUsers([]);
    };

    const onConnectError = (err) => {
      setStatus("error");
      setError(err.message || "Unable to connect to chat server");
    };

    const onGuestExpired = () => {
      onLogout();
    };

    const onOnlinePeople = () => {
      loadUsers();
    };

    const onOnlineUsers = (payload) => {
      const room = activeRoomRef.current;
      if (!room || payload.roomId !== String(room._id)) return;
      setOnlineUsers(payload.users || []);
    };

    const onRoomHistory = (payload) => {
      const room = activeRoomRef.current;
      if (!room || payload.roomId !== String(room._id)) return;
      setMessages(payload.messages || []);
    };

    const onChatMessage = (payload) => {
      const room = activeRoomRef.current;
      if (!room || payload.roomId !== String(room._id)) {
        setRooms((prev) =>
          prev.map((item) =>
            item._id === payload.roomId ? { ...item, lastMessage: payload.message } : item
          )
        );
        return;
      }
      setMessages((prev) => {
        if (prev.some((message) => message._id === payload.message._id)) return prev;
        return [...prev, payload.message];
      });
      setRooms((prev) =>
        prev.map((item) =>
          item._id === payload.roomId ? { ...item, lastMessage: payload.message } : item
        )
      );
    };

    const onTyping = (payload) => {
      const room = activeRoomRef.current;
      if (!room || payload.roomId !== String(room._id)) return;
      const typingUserId = payload.user && payload.user.id;
      if (!typingUserId || String(typingUserId) === String(user.id)) return;

      if (payload.isTyping) {
        setTypingUsers((prev) => ({
          ...prev,
          [typingUserId]: payload.user.username,
        }));
        clearTypingTimer(typingUserId);
        timers[typingUserId] = setTimeout(() => {
          removeTypingUser(typingUserId);
        }, 4000);
      } else {
        removeTypingUser(typingUserId);
      }
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);
    socket.on("onlineUsers", onOnlineUsers);
    socket.on("roomHistory", onRoomHistory);
    socket.on("chatMessage", onChatMessage);
    socket.on("typing", onTyping);
    socket.on("guestExpired", onGuestExpired);
    socket.on("onlinePeople", onOnlinePeople);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
      socket.off("onlineUsers", onOnlineUsers);
      socket.off("roomHistory", onRoomHistory);
      socket.off("chatMessage", onChatMessage);
      socket.off("typing", onTyping);
      socket.off("guestExpired", onGuestExpired);
      socket.off("onlinePeople", onOnlinePeople);
      Object.keys(timers).forEach(clearTypingTimer);
      if (typingStopTimer.current) clearTimeout(typingStopTimer.current);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token, user.id, onLogout, loadUsers]);

  const selectRoom = useCallback((room) => {
    const socket = socketRef.current;
    if (!socket) return;
    setError("");
    setActiveRoom(room);
    activeRoomRef.current = room;
    setMessages([]);
    setOnlineUsers([]);
    setTypingUsers({});
    setLoadingRoom(true);

    socket.emit("joinRoom", { roomId: room._id }, (response) => {
      setLoadingRoom(false);
      if (!response || !response.ok) {
        setError((response && response.error) || "Failed to join room");
        return;
      }
      if (response.room) {
        setActiveRoom(response.room);
        activeRoomRef.current = response.room;
        setRooms((prev) =>
          prev.map((item) => (item._id === response.room._id ? { ...item, ...response.room } : item))
        );
      }
    });
  }, []);

  const upsertRoom = useCallback((room) => {
    setRooms((prev) => [room, ...prev.filter((item) => item._id !== room._id)]);
  }, []);

  const createRoom = useCallback(
    async (name) => {
      const data = await apiRequest("/api/rooms", {
        method: "POST",
        token,
        body: { name },
      });
      upsertRoom(data.room);
      selectRoom(data.room);
    },
    [token, upsertRoom, selectRoom]
  );

  const startDm = useCallback(
    async (userId) => {
      const data = await apiRequest("/api/rooms/dm", {
        method: "POST",
        token,
        body: { userId },
      });
      upsertRoom(data.room);
      selectRoom(data.room);
    },
    [token, upsertRoom, selectRoom]
  );

  const sendMessage = useCallback(
    (text) =>
      new Promise((resolve, reject) => {
        const socket = socketRef.current;
        const room = activeRoomRef.current;
        if (!socket || !room) {
          reject(new Error("No active room"));
          return;
        }
        socket.emit("chatMessage", { roomId: room._id, text }, (response) => {
          if (response && response.ok) {
            resolve(response.message);
          } else {
            reject(new Error((response && response.error) || "Failed to send message"));
          }
        });
      }),
    []
  );

  const handleTyping = useCallback((isTyping) => {
    const socket = socketRef.current;
    const room = activeRoomRef.current;
    if (!socket || !room) return;
    socket.emit("typing", { roomId: room._id, isTyping });
    if (typingStopTimer.current) clearTimeout(typingStopTimer.current);
    if (isTyping) {
      typingStopTimer.current = setTimeout(() => {
        if (socketRef.current && activeRoomRef.current) {
          socketRef.current.emit("typing", {
            roomId: activeRoomRef.current._id,
            isTyping: false,
          });
        }
      }, 1500);
    }
  }, []);

  const typingNames = Object.values(typingUsers);

  return (
    <div className="app-shell">
      <Sidebar
        user={user}
        rooms={rooms}
        users={users}
        activeRoomId={activeRoom ? activeRoom._id : null}
        status={status}
        onSelectRoom={selectRoom}
        onCreateRoom={createRoom}
        onStartDm={startDm}
        onLogout={onLogout}
        onRefresh={refresh}
      />

      <main className="main-area">
        {error && (
          <div className="error-banner">
            <span>{error}</span>
            <button type="button" onClick={() => setError("")}>
              Dismiss
            </button>
          </div>
        )}
        <ChatRoom
          room={activeRoom}
          currentUser={user}
          messages={messages}
          onlineUsers={onlineUsers}
          typingUsers={typingNames}
          loading={loadingRoom}
          connected={status === "online"}
          onSend={sendMessage}
          onTyping={handleTyping}
        />
      </main>

      <aside className="right-panel">
        <OnlineUsersList users={onlineUsers} currentUserId={user.id} />
      </aside>
    </div>
  );
}

export default ChatApp;
