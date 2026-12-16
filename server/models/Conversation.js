const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ["user", "assistant"], required: true },
    text: { type: String, required: true, trim: true },
    emergency: { type: Boolean, default: false },
    sources: [
      {
        _id: false,
        source: { type: String },
        page: { type: Number },
      },
    ],
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const conversationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    title: {
      type: String,
      default: "New Conversation",
      trim: true,
    },

    messages: {
      type: [messageSchema],
      default: [],
    },
  },
  { timestamps: true }
);

// The guard prevents "Cannot overwrite model once compiled" errors
module.exports =
  mongoose.models.Conversation ||
  mongoose.model("Conversation", conversationSchema);