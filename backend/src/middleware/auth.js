const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { touchGuest } = require("../services/guestCleanup");

function signToken(user) {
  return jwt.sign(
    { id: String(user._id), username: user.username, isGuest: Boolean(user.isGuest) },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
}

function verifyToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET);
}

async function authenticate(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ error: "Authentication required" });
  }
  try {
    const payload = verifyToken(token);
    if (payload.isGuest) {
      const guest = await User.exists({ _id: payload.id, isGuest: true });
      if (!guest) {
        return res.status(401).json({ error: "Guest session expired" });
      }
      await touchGuest(payload.id);
    }
    req.user = { id: payload.id, username: payload.username, isGuest: payload.isGuest };
    return next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

module.exports = { signToken, verifyToken, authenticate };
