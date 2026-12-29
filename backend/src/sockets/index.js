const mongoose = require("mongoose");
const Message = require("../models/Message");
const Room = require("../models/Room");
const User = require("../models/User");
const { verifyToken } = require("../middleware/auth");
const { touchGuest } = require("../services/guestCleanup");

const onlineByRoom = new Map();
const socketsByUser = new Map();

function trackSocket(userId, socket) {
  const key = String(userId);
  if (!socketsByUser.has(key)) socketsByUser.set(key, new Set());
  socketsByUser.get(key).add(socket);
}

function untrackSocket(userId, socket) {
  const key = String(userId);
  const sockets = socketsByUser.get(key);
  if (!sockets) return;
  sockets.delete(socket);
  if (sockets.size === 0) socketsByUser.delete(key);
}

function getOnlineUserIds() {
  return Array.from(socketsByUser.keys());
}

function broadcastOnlinePeople(io) {
  io.emit("onlinePeople", { userIds: getOnlineUserIds() });
}

function disconnectGuestSockets(userIds) {
  for (const userId of userIds) {
    const key = String(userId);
    const sockets = socketsByUser.get(key);
    if (!sockets) continue;
    for (const socket of Array.from(sockets)) {
      socket.emit("guestExpired", {
        message: "Guest session expired after 10 minutes of inactivity",
      });
      socket.disconnect(true);
    }
    socketsByUser.delete(key);
  }
}

function getOnlineUsers(roomId) {
  const room = onlineByRoom.get(roomId);
  if (!room) return [];
  return Array.from(room.values()).map((entry) => ({
    id: entry.id,
    username: entry.username,
  }));
}

function broadcastOnlineUsers(io, roomId) {
  io.to(roomId).emit("onlineUsers", {
    roomId,
    users: getOnlineUsers(roomId),
  });
}

function addOnlineUser(roomId, user, socketId) {
  if (!onlineByRoom.has(roomId)) onlineByRoom.set(roomId, new Map());
  const room = onlineByRoom.get(roomId);
  if (!room.has(user.id)) {
    room.set(user.id, { id: user.id, username: user.username, sockets: new Set() });
  }
  room.get(user.id).sockets.add(socketId);
}

function removeOnlineUser(roomId, userId, socketId) {
  const room = onlineByRoom.get(roomId);
  if (!room) return;
  const entry = room.get(userId);
  if (!entry) return;
  entry.sockets.delete(socketId);
  if (entry.sockets.size === 0) room.delete(userId);
  if (room.size === 0) onlineByRoom.delete(roomId);
}

function serializeRoom(room) {
  return {
    _id: room._id,
    name: room.name,
    type: room.type,
    members: room.members,
    createdBy: room.createdBy,
    createdAt: room.createdAt,
    updatedAt: room.updatedAt,
  };
}

async function fetchHistory(roomId) {
  const messages = await Message.find({ room: roomId })
    .sort({ createdAt: -1 })
    .limit(50)
    .populate("sender", "username isGuest");
  return messages.reverse();
}

function initSockets(io) {
  io.use(async (socket, next) => {
    try {
      const token = (socket.handshake.auth && socket.handshake.auth.token) || socket.handshake.query.token;
      if (!token) return next(new Error("Authentication required"));
      const payload = verifyToken(token);
      const user = await User.findById(payload.id);
      if (!user) return next(new Error("User not found"));
      socket.user = { id: String(user._id), username: user.username, isGuest: Boolean(user.isGuest) };
      if (user.isGuest) await touchGuest(user._id);
      return next();
    } catch (err) {
      return next(new Error("Invalid or expired token"));
    }
  });

  io.on("connection", (socket) => {
    socket.data.joinedRooms = new Set();
    trackSocket(socket.user.id, socket);
    broadcastOnlinePeople(io);

    let lastGuestTouch = Date.now();
    const touchGuestActivity = (force = false) => {
      if (!socket.user.isGuest) return;
      const now = Date.now();
      if (!force && now - lastGuestTouch < 30 * 1000) return;
      lastGuestTouch = now;
      touchGuest(socket.user.id).catch(() => {});
    };

    const leaveRoomInternal = async (roomId, notifySelf = false) => {
      touchGuestActivity();
      if (!socket.data.joinedRooms.has(roomId)) return;
      socket.data.joinedRooms.delete(roomId);
      socket.leave(roomId);
      removeOnlineUser(roomId, socket.user.id, socket.id);
      socket.to(roomId).emit("typing", {
        roomId,
        user: { id: socket.user.id, username: socket.user.username },
        isTyping: false,
      });
      broadcastOnlineUsers(io, roomId);
      if (notifySelf) socket.emit("roomLeft", { roomId });
    };

    socket.on("joinRoom", async (payload, ack) => {
      const respond = typeof ack === "function" ? ack : () => {};
      touchGuestActivity(true);
      try {
        const roomId = payload && (payload.roomId || payload.room);
        if (!roomId || !mongoose.isValidObjectId(roomId)) {
          return respond({ ok: false, error: "Invalid room id" });
        }
        const room = await Room.findById(roomId);
        if (!room) return respond({ ok: false, error: "Room not found" });

        if (room.type === "dm") {
          const isMember = room.members.some((m) => String(m) === String(socket.user.id));
          if (!isMember) return respond({ ok: false, error: "You are not a member of this chat" });
        } else if (!room.members.some((m) => String(m) === String(socket.user.id))) {
          room.members.push(socket.user.id);
          await room.save();
        }

        for (const previousRoomId of Array.from(socket.data.joinedRooms)) {
          await leaveRoomInternal(previousRoomId);
        }

        const id = String(room._id);
        socket.join(id);
        socket.data.joinedRooms.add(id);
        addOnlineUser(id, socket.user, socket.id);

        const history = await fetchHistory(room._id);
        const populated = await Room.findById(room._id)
          .select("name type members createdBy createdAt updatedAt")
          .populate("members", "username isGuest");

        socket.emit("roomHistory", { roomId: id, messages: history });
        broadcastOnlineUsers(io, id);
        return respond({ ok: true, room: serializeRoom(populated) });
      } catch (err) {
        return respond({ ok: false, error: "Failed to join room" });
      }
    });

    socket.on("leaveRoom", async (payload, ack) => {
      const respond = typeof ack === "function" ? ack : () => {};
      try {
        const roomId = payload && (payload.roomId || payload.room);
        if (!roomId) return respond({ ok: false, error: "Invalid room id" });
        await leaveRoomInternal(String(roomId));
        return respond({ ok: true });
      } catch (err) {
        return respond({ ok: false, error: "Failed to leave room" });
      }
    });

    socket.on("chatMessage", async (payload, ack) => {
      const respond = typeof ack === "function" ? ack : () => {};
      touchGuestActivity(true);
      try {
        const roomId = payload && (payload.roomId || payload.room);
        const rawText = payload && payload.text;
        if (!roomId || !socket.data.joinedRooms.has(String(roomId))) {
          return respond({ ok: false, error: "Join the room before sending messages" });
        }
        if (typeof rawText !== "string" || !rawText.trim()) {
          return respond({ ok: false, error: "Message cannot be empty" });
        }
        const text = rawText.trim();
        if (text.length > 2000) {
          return respond({ ok: false, error: "Message is too long" });
        }

        const message = await Message.create({
          room: roomId,
          sender: socket.user.id,
          text,
        });
        await Room.updateOne({ _id: roomId }, { $set: { updatedAt: new Date() } });
        const populated = await Message.findById(message._id).populate("sender", "username isGuest");

        io.to(String(roomId)).emit("chatMessage", {
          roomId: String(roomId),
          message: populated,
        });
        socket.to(String(roomId)).emit("typing", {
          roomId: String(roomId),
          user: { id: socket.user.id, username: socket.user.username },
          isTyping: false,
        });
        return respond({ ok: true, message: populated });
      } catch (err) {
        return respond({ ok: false, error: "Failed to send message" });
      }
    });

    socket.on("typing", (payload) => {
      touchGuestActivity();
      const roomId = payload && (payload.roomId || payload.room);
      if (!roomId || !socket.data.joinedRooms.has(String(roomId))) return;
      socket.to(String(roomId)).emit("typing", {
        roomId: String(roomId),
        user: { id: socket.user.id, username: socket.user.username },
        isTyping: Boolean(payload.isTyping),
      });
    });

    socket.on("disconnect", async () => {
      untrackSocket(socket.user.id, socket);
      broadcastOnlinePeople(io);
      for (const roomId of Array.from(socket.data.joinedRooms)) {
        socket.data.joinedRooms.delete(roomId);
        removeOnlineUser(roomId, socket.user.id, socket.id);
        socket.to(roomId).emit("typing", {
          roomId,
          user: { id: socket.user.id, username: socket.user.username },
          isTyping: false,
        });
        broadcastOnlineUsers(io, roomId);
      }
    });
  });
}

module.exports = {
  initSockets,
  getOnlineUsers,
  getOnlineUserIds,
  disconnectGuestSockets,
};
