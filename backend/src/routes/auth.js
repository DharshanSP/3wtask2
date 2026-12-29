const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { signToken, authenticate } = require("../middleware/auth");

const router = express.Router();
const USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/;

function publicUser(user) {
  return { id: String(user._id), username: user.username, isGuest: Boolean(user.isGuest) };
}

function validateUsername(username) {
  if (typeof username !== "string" || !USERNAME_RE.test(username.trim())) {
    return "Username must be 3-20 characters (letters, numbers, underscore)";
  }
  return null;
}

router.post("/register", async (req, res, next) => {
  try {
    const { username, password } = req.body || {};
    const usernameError = validateUsername(username);
    if (usernameError) return res.status(400).json({ error: usernameError });
    if (typeof password !== "string" || password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    }

    const cleanName = username.trim();
    const existing = await User.findOne({ username: cleanName });
    if (existing) return res.status(409).json({ error: "Username is already taken" });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ username: cleanName, passwordHash, isGuest: false });
    const token = signToken(user);
    return res.status(201).json({ token, user: publicUser(user) });
  } catch (err) {
    return next(err);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const { username, password } = req.body || {};
    if (typeof username !== "string" || typeof password !== "string") {
      return res.status(400).json({ error: "Username and password are required" });
    }

    const user = await User.findOne({ username: username.trim() }).select("+passwordHash");
    if (!user) return res.status(401).json({ error: "Invalid username or password" });
    if (user.isGuest || !user.passwordHash) {
      return res.status(401).json({ error: "Guest accounts cannot log in with a password" });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) return res.status(401).json({ error: "Invalid username or password" });

    const token = signToken(user);
    return res.json({ token, user: publicUser(user) });
  } catch (err) {
    return next(err);
  }
});

router.post("/guest", async (req, res, next) => {
  try {
    const { username } = req.body || {};
    const usernameError = validateUsername(username);
    if (usernameError) return res.status(400).json({ error: usernameError });

    const cleanName = username.trim();
    const existing = await User.findOne({ username: cleanName });
    if (existing) return res.status(409).json({ error: "Username is already taken" });

    const user = await User.create({ username: cleanName, isGuest: true });
    const token = signToken(user);
    return res.status(201).json({ token, user: publicUser(user) });
  } catch (err) {
    return next(err);
  }
});

router.get("/me", authenticate, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: "User not found" });
    return res.json({ user: publicUser(user) });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
