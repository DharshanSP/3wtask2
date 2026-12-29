require("dotenv").config();

const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const http = require("http");
const mongoose = require("mongoose");
const { Server } = require("socket.io");
const { io: createClient } = require("socket.io-client");

const { connectDB } = require("../src/config/db");
const { createApp } = require("../src/app");
const { initSockets, disconnectGuestSockets } = require("../src/sockets");
const { cleanupInactiveGuests } = require("../src/services/guestCleanup");
const User = require("../src/models/User");
const Room = require("../src/models/Room");

let server;
let io;
let baseUrl;
let testUri;
let alice;
let bob;
let groupRoom;
let dmRoom;

function testDatabaseUri(uri) {
  return uri.replace(/\/chat_app(\?|$)/, "/chat_app_test$1");
}

async function api(path, { method = "GET", token, body } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

function connectSocket(token) {
  return new Promise((resolve, reject) => {
    const socket = createClient(baseUrl, {
      auth: { token },
      transports: ["websocket"],
      reconnection: false,
    });
    socket.once("connect", () => resolve(socket));
    socket.once("connect_error", (err) => reject(err));
  });
}

function emitAck(socket, event, payload) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Ack timeout for ${event}`)), 5000);
    socket.emit(event, payload, (response) => {
      clearTimeout(timer);
      resolve(response);
    });
  });
}

function waitForEvent(socket, event, predicate = () => true, timeoutMs = 5000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(event, handler);
      reject(new Error(`Timeout waiting for ${event}`));
    }, timeoutMs);
    function handler(payload) {
      if (predicate(payload)) {
        clearTimeout(timer);
        socket.off(event, handler);
        resolve(payload);
      }
    }
    socket.on(event, handler);
  });
}

before(async () => {
  testUri = testDatabaseUri(process.env.MONGODB_URI);
  await connectDB(testUri);
  await mongoose.connection.dropDatabase();

  const app = createApp();
  server = http.createServer(app);
  io = new Server(server, { cors: { origin: true } });
  initSockets(io);
  await new Promise((resolve) => server.listen(0, resolve));
  baseUrl = `http://localhost:${server.address().port}`;
});

after(async () => {
  if (io) io.close();
  if (server) await new Promise((resolve) => server.close(resolve));
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});

test("auth: register, guest, login and validation", async () => {
  const registerRes = await api("/api/auth/register", {
    method: "POST",
    body: { username: "alice", password: "secret123" },
  });
  assert.equal(registerRes.status, 201);
  assert.ok(registerRes.data.token);
  alice = registerRes.data;

  const guestRes = await api("/api/auth/guest", {
    method: "POST",
    body: { username: "bob_guest" },
  });
  assert.equal(guestRes.status, 201);
  assert.equal(guestRes.data.user.isGuest, true);
  bob = guestRes.data;

  const loginRes = await api("/api/auth/login", {
    method: "POST",
    body: { username: "alice", password: "secret123" },
  });
  assert.equal(loginRes.status, 200);
  assert.equal(loginRes.data.user.username, "alice");

  const badLogin = await api("/api/auth/login", {
    method: "POST",
    body: { username: "alice", password: "wrongpass" },
  });
  assert.equal(badLogin.status, 401);

  const guestLogin = await api("/api/auth/login", {
    method: "POST",
    body: { username: "bob_guest", password: "anything" },
  });
  assert.equal(guestLogin.status, 401);

  const duplicate = await api("/api/auth/register", {
    method: "POST",
    body: { username: "alice", password: "secret123" },
  });
  assert.equal(duplicate.status, 409);

  const meRes = await api("/api/auth/me", { token: alice.token });
  assert.equal(meRes.status, 200);
  assert.equal(meRes.data.user.username, "alice");

  const noAuth = await api("/api/rooms");
  assert.equal(noAuth.status, 401);
});

test("rooms: create, list, join and direct messages", async () => {
  const createRes = await api("/api/rooms", {
    method: "POST",
    token: alice.token,
    body: { name: "General" },
  });
  assert.equal(createRes.status, 201);
  groupRoom = createRes.data.room;
  assert.equal(groupRoom.type, "group");

  const duplicateRes = await api("/api/rooms", {
    method: "POST",
    token: bob.token,
    body: { name: "general" },
  });
  assert.equal(duplicateRes.status, 409);

  const listRes = await api("/api/rooms", { token: bob.token });
  assert.equal(listRes.status, 200);
  assert.equal(listRes.data.rooms.length, 1);

  const joinRes = await api(`/api/rooms/${groupRoom._id}/join`, {
    method: "POST",
    token: bob.token,
  });
  assert.equal(joinRes.status, 200);

  const dmRes = await api("/api/rooms/dm", {
    method: "POST",
    token: alice.token,
    body: { userId: bob.user.id },
  });
  assert.equal(dmRes.status, 200);
  dmRoom = dmRes.data.room;
  assert.equal(dmRoom.type, "dm");

  const dmAgain = await api("/api/rooms/dm", {
    method: "POST",
    token: bob.token,
    body: { userId: alice.user.id },
  });
  assert.equal(dmAgain.data.room._id, dmRoom._id);

  const usersRes = await api("/api/users", { token: bob.token });
  assert.equal(usersRes.status, 200);
  assert.equal(usersRes.data.users.length, 1);
  assert.equal(usersRes.data.users[0].username, "alice");
});

test("sockets: realtime messages, online users, typing and history", async () => {
  const aliceSocket = await connectSocket(alice.token);
  const bobSocket = await connectSocket(bob.token);

  try {
    const aliceJoin = await emitAck(aliceSocket, "joinRoom", { roomId: groupRoom._id });
    assert.equal(aliceJoin.ok, true);

    const onlineAfterBob = waitForEvent(
      aliceSocket,
      "onlineUsers",
      (p) => p.roomId === groupRoom._id && p.users.length === 2
    );
    const bobHistory = waitForEvent(bobSocket, "roomHistory");
    const bobJoin = await emitAck(bobSocket, "joinRoom", { roomId: groupRoom._id });
    assert.equal(bobJoin.ok, true);
    const online = await onlineAfterBob;
    const names = online.users.map((u) => u.username).sort();
    assert.deepEqual(names, ["alice", "bob_guest"]);
    const history = await bobHistory;
    assert.deepEqual(history.messages, []);

    const bobTyping = waitForEvent(
      bobSocket,
      "typing",
      (p) => p.user.username === "alice" && p.isTyping === true
    );
    aliceSocket.emit("typing", { roomId: groupRoom._id, isTyping: true });
    await bobTyping;

    const bobReceives = waitForEvent(
      bobSocket,
      "chatMessage",
      (p) => p.message.text === "Hello room!"
    );
    const sendAck = await emitAck(aliceSocket, "chatMessage", {
      roomId: groupRoom._id,
      text: "  Hello room!  ",
    });
    assert.equal(sendAck.ok, true);
    assert.equal(sendAck.message.text, "Hello room!");
    const received = await bobReceives;
    assert.equal(received.message.sender.username, "alice");

    const emptyAck = await emitAck(aliceSocket, "chatMessage", {
      roomId: groupRoom._id,
      text: "   ",
    });
    assert.equal(emptyAck.ok, false);

    const historyRes = await api(`/api/rooms/${groupRoom._id}/messages`, {
      token: bob.token,
    });
    assert.equal(historyRes.status, 200);
    assert.equal(historyRes.data.messages.length, 1);
    assert.equal(historyRes.data.messages[0].text, "Hello room!");

    const onlineAfterSwitch = waitForEvent(
      bobSocket,
      "onlineUsers",
      (p) =>
        p.roomId === dmRoom._id &&
        p.users.length === 1 &&
        p.users[0].username === "bob_guest"
    );
    const dmJoin = await emitAck(bobSocket, "joinRoom", { roomId: dmRoom._id });
    assert.equal(dmJoin.ok, true);
    await onlineAfterSwitch;

    const dmMessage = await emitAck(bobSocket, "chatMessage", {
      roomId: dmRoom._id,
      text: "Hi alice, DM here",
    });
    assert.equal(dmMessage.ok, true);

    const dmHistory = await api(`/api/rooms/${dmRoom._id}/messages`, {
      token: alice.token,
    });
    assert.equal(dmHistory.data.messages.length, 1);
    assert.equal(dmHistory.data.messages[0].text, "Hi alice, DM here");

    const groupHistory = await api(`/api/rooms/${groupRoom._id}/messages`, {
      token: alice.token,
    });
    assert.equal(groupHistory.data.messages.length, 1);
  } finally {
    aliceSocket.disconnect();
    bobSocket.disconnect();
  }
});

test("guests: inactive guests are removed after 10 minutes of inactivity", async () => {
  const idleRes = await api("/api/auth/guest", {
    method: "POST",
    body: { username: "idle_guest" },
  });
  const activeRes = await api("/api/auth/guest", {
    method: "POST",
    body: { username: "active_guest" },
  });
  assert.equal(idleRes.status, 201);
  assert.equal(activeRes.status, 201);

  const idleId = idleRes.data.user.id;
  const activeId = activeRes.data.user.id;

  const joinRes = await api(`/api/rooms/${groupRoom._id}/join`, {
    method: "POST",
    token: idleRes.data.token,
  });
  assert.equal(joinRes.status, 200);

  const dmRes = await api("/api/rooms/dm", {
    method: "POST",
    token: idleRes.data.token,
    body: { userId: alice.user.id },
  });
  assert.equal(dmRes.status, 200);
  const idleDmId = dmRes.data.room._id;

  const idleSocket = await connectSocket(idleRes.data.token);
  let expiredEvent;
  let disconnected;
  try {
    await User.updateOne(
      { _id: idleId },
      { $set: { lastActiveAt: new Date(Date.now() - 11 * 60 * 1000) } }
    );
    await User.updateOne(
      { _id: activeId },
      { $set: { lastActiveAt: new Date(Date.now() - 9 * 60 * 1000) } }
    );

    expiredEvent = waitForEvent(idleSocket, "guestExpired");
    disconnected = new Promise((resolve) => idleSocket.once("disconnect", resolve));

    const result = await cleanupInactiveGuests();
    const deletedIds = result.userIds.map(String);
    assert.ok(deletedIds.includes(String(idleId)));
    assert.ok(!deletedIds.includes(String(activeId)));

    disconnectGuestSockets(result.userIds);
    const payload = await expiredEvent;
    assert.match(payload.message, /inactivity/i);
    await disconnected;
  } finally {
    idleSocket.disconnect();
  }

  const idleMe = await api("/api/auth/me", { token: idleRes.data.token });
  assert.equal(idleMe.status, 401);
  assert.equal(idleMe.data.error, "Guest session expired");

  const activeMe = await api("/api/auth/me", { token: activeRes.data.token });
  assert.equal(activeMe.status, 200);
  assert.equal(activeMe.data.user.username, "active_guest");

  const activeUser = await User.findById(activeId);
  assert.ok(activeUser);
  assert.ok(Date.now() - activeUser.lastActiveAt.getTime() < 5000);

  const groupAfter = await Room.findById(groupRoom._id);
  assert.ok(!groupAfter.members.map(String).includes(String(idleId)));
  assert.equal(await Room.findById(idleDmId), null);

  const usersRes = await api("/api/users", { token: alice.token });
  const names = usersRes.data.users.map((user) => user.username);
  assert.ok(!names.includes("idle_guest"));
  assert.ok(names.includes("active_guest"));
});
