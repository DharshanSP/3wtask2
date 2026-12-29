const mongoose = require("mongoose");

const roomSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 40,
    },
    type: {
      type: String,
      enum: ["group", "dm"],
      default: "group",
    },
    members: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    dmKey: {
      type: String,
      unique: true,
      sparse: true,
    },
  },
  { timestamps: true }
);

roomSchema.index({ name: 1, type: 1 }, { unique: true, partialFilterExpression: { type: "group" } });

module.exports = mongoose.model("Room", roomSchema);
