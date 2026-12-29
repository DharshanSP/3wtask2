const express = require("express");
const User = require("../models/User");
const { authenticate } = require("../middleware/auth");

const router = express.Router();
router.use(authenticate);

router.get("/", async (req, res, next) => {
  try {
    const users = await User.find({ _id: { $ne: req.user.id } })
      .select("username isGuest")
      .sort({ username: 1 });
    return res.json({
      users: users.map((u) => ({
        id: String(u._id),
        username: u.username,
        isGuest: Boolean(u.isGuest),
      })),
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
