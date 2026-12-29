const express = require("express");
const mongoose = require("mongoose");
const Room = require("../models/Room");
const Message = require("../models/Message");
const User = require("../models/User");
const { authenticate } = require("../middleware/auth");

const router = express.Router();
router.use(authenticate);

const ROOM_FIELDS = "name type members createdBy dmKey createdAt updatedAt";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function dmKeyFor(a, b) {
  return [String(a), String(b)].sort().join("_");
}

async function populateRoom(room) {
  return Room.findById(room._id).select(ROOM_FIELDS).populate("members", "username isGuest");
}

router.get("/", async (req, res, next) => {
  try {
    const rooms = await Room.find({
      $or: [{ type: "group" }, { type: "dm", members: req.user.id }],
    })
      .select(ROOM_FIELDS)
      .populate("members", "username isGuest")
      .sort({ updatedAt: -1 });
    return res.json({ rooms });
  } catch (err) {
    return next(err);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const rawName = req.body && req.body.name;
    if (typeof rawName !== "string" || !rawName.trim()) {
      return res.status(400).json({ error: "Room name is required" });
    }
    const name = rawName.trim();
    if (name.length > 40) {
      return res.status(400).json({ error: "Room name must be 40 characters or fewer" });
    }

    const existing = await Room.findOne({
      type: "group",
      name: new RegExp(`^${escapeRegex(name)}$`, "i"),
    });
    if (existing) return res.status(409).json({ error: "A room with that name already exists" });

    const room = await Room.create({
      name,
      type: "group",
      members: [req.user.id],
      createdBy: req.user.id,
    });
    const populated = await populateRoom(room);
    return res.status(201).json({ room: populated });
  } catch (err) {
    return next(err);
  }
});

router.post("/dm", async (req, res, next) => {
  try {
    const { userId } = req.body || {};
    if (!mongoose.isValidObjectId(userId)) {
      return res.status(400).json({ error: "A valid userId is required" });
    }
    if (String(userId) === String(req.user.id)) {
      return res.status(400).json({ error: "You cannot start a direct chat with yourself" });
    }
    const target = await User.findById(userId);
    if (!target) return res.status(404).json({ error: "User not found" });

    const dmKey = dmKeyFor(req.user.id, userId);
    const room = await Room.findOneAndUpdate(
      { dmKey },
      {
        $setOnInsert: {
          name: `dm-${dmKey}`,
          type: "dm",
          members: [req.user.id, userId],
          createdBy: req.user.id,
          dmKey,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    const populated = await populateRoom(room);
    return res.json({ room: populated });
  } catch (err) {
    if (err && err.code === 11000) {
      const dmKey = dmKeyFor(req.user.id, req.body.userId);
      const room = await populateRoom(await Room.findOne({ dmKey }));
      return res.json({ room });
    }
    return next(err);
  }
});

router.post("/:id/join", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid room id" });
    }
    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ error: "Room not found" });

    if (room.type === "dm") {
      const isMember = room.members.some((m) => String(m) === String(req.user.id));
      if (!isMember) return res.status(403).json({ error: "You are not a member of this chat" });
    } else if (!room.members.some((m) => String(m) === String(req.user.id))) {
      room.members.push(req.user.id);
      await room.save();
    }
    return res.json({ room: await populateRoom(room) });
  } catch (err) {
    return next(err);
  }
});

router.get("/:id/messages", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid room id" });
    }
    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ error: "Room not found" });

    if (room.type === "dm") {
      const isMember = room.members.some((m) => String(m) === String(req.user.id));
      if (!isMember) return res.status(403).json({ error: "You are not a member of this chat" });
    }

    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 100);
    const messages = await Message.find({ room: room._id })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate("sender", "username isGuest");
    messages.reverse();
    return res.json({ messages });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
