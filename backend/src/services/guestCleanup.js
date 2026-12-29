const mongoose = require("mongoose");
const User = require("../models/User");
const Room = require("../models/Room");
const Message = require("../models/Message");

const GUEST_INACTIVITY_MINUTES = Number(process.env.GUEST_INACTIVITY_MINUTES) || 10;
const GUEST_CLEANUP_INTERVAL_SECONDS = Number(process.env.GUEST_CLEANUP_INTERVAL_SECONDS) || 60;
const GUEST_INACTIVITY_MS = GUEST_INACTIVITY_MINUTES * 60 * 1000;
const GUEST_CLEANUP_INTERVAL_MS = GUEST_CLEANUP_INTERVAL_SECONDS * 1000;

async function touchGuest(userId) {
  if (!mongoose.isValidObjectId(userId)) return;
  await User.updateOne(
    { _id: userId, isGuest: true },
    { $set: { lastActiveAt: new Date() } }
  );
}

async function cleanupInactiveGuests(now = new Date()) {
  const cutoff = new Date(now.getTime() - GUEST_INACTIVITY_MS);
  const inactiveGuests = await User.find({
    isGuest: true,
    $or: [
      { lastActiveAt: { $lt: cutoff } },
      { lastActiveAt: { $exists: false }, updatedAt: { $lt: cutoff } },
    ],
  }).select("_id");

  const userIds = inactiveGuests.map((user) => user._id);
  if (userIds.length === 0) {
    return { userIds: [], dmRoomIds: [] };
  }

  const dmRooms = await Room.find({ type: "dm", members: { $in: userIds } }).select("_id");
  const dmRoomIds = dmRooms.map((room) => room._id);

  if (dmRoomIds.length > 0) {
    await Message.deleteMany({ room: { $in: dmRoomIds } });
    await Room.deleteMany({ _id: { $in: dmRoomIds } });
  }

  await Room.updateMany(
    { members: { $in: userIds } },
    { $pull: { members: { $in: userIds } } }
  );
  await User.deleteMany({ _id: { $in: userIds }, isGuest: true });

  return { userIds, dmRoomIds };
}

function startGuestCleanup({ onDeleted, intervalMs = GUEST_CLEANUP_INTERVAL_MS } = {}) {
  let running = false;

  const run = async () => {
    if (running) return;
    running = true;
    try {
      const result = await cleanupInactiveGuests();
      if (result.userIds.length > 0) {
        console.log(`Removed ${result.userIds.length} inactive guest account(s)`);
        if (typeof onDeleted === "function") {
          onDeleted(result);
        }
      }
    } catch (err) {
      console.error("Guest cleanup failed:", err.message);
    } finally {
      running = false;
    }
  };

  run();
  const timer = setInterval(run, intervalMs);
  return {
    run,
    stop: () => clearInterval(timer),
  };
}

module.exports = {
  GUEST_INACTIVITY_MS,
  GUEST_CLEANUP_INTERVAL_MS,
  touchGuest,
  cleanupInactiveGuests,
  startGuestCleanup,
};
