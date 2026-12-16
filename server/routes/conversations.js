const express = require("express");
const mongoose = require("mongoose");
const { protect } = require("../middleware/auth");
const Conversation = require("../models/Conversation");

const router = express.Router();

// Every route needs a logged-in user
router.use(protect);

const getUserId = (req) => req.user._id || req.user.id;

// The database stores page as a number, so keep only valid values
const cleanSources = (sources) => {
  if (!Array.isArray(sources)) return [];

  return sources
    .filter((item) => item && typeof item === "object")
    .slice(0, 10)
    .map((item) => {
      const cleaned = { source: String(item.source || "Unknown").slice(0, 200) };
      const page = Number(item.page);
      if (Number.isFinite(page)) cleaned.page = page;
      return cleaned;
    });
};

// GET /api/conversations  -> this user's chat list
router.get("/", async (req, res) => {
  try {
    const conversations = await Conversation.find({ user: getUserId(req) })
      .select("title createdAt updatedAt")
      .sort({ updatedAt: -1 });

    res.json({ success: true, conversations });
  } catch (error) {
    console.error("List conversations error:", error);
    res.status(500).json({
      success: false,
      message: `Unable to load conversations: ${error.message}`,
    });
  }
});

// POST /api/conversations  -> start a new chat
router.post("/", async (req, res) => {
  try {
    const conversation = await Conversation.create({ user: getUserId(req) });
    res.status(201).json({ success: true, conversation });
  } catch (error) {
    console.error("Create conversation error:", error);
    res.status(500).json({
      success: false,
      message: `Unable to create conversation: ${error.message}`,
    });
  }
});

// GET /api/conversations/:id  -> one chat with its messages
router.get("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid conversation ID." });
    }

    const conversation = await Conversation.findOne({
      _id: req.params.id,
      user: getUserId(req),
    });

    if (!conversation) {
      return res
        .status(404)
        .json({ success: false, message: "Conversation not found." });
    }

    res.json({ success: true, conversation });
  } catch (error) {
    console.error("Get conversation error:", error);
    res.status(500).json({
      success: false,
      message: `Unable to load conversation: ${error.message}`,
    });
  }
});

// POST /api/conversations/:id/messages  -> save one message
router.post("/:id/messages", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid conversation ID." });
    }

    const { role, text, emergency = false, sources = [] } = req.body || {};

    if (
      !["user", "assistant"].includes(role) ||
      typeof text !== "string" ||
      !text.trim()
    ) {
      return res.status(400).json({ success: false, message: "Invalid message." });
    }

    const conversation = await Conversation.findOne({
      _id: req.params.id,
      user: getUserId(req),
    });

    if (!conversation) {
      return res
        .status(404)
        .json({ success: false, message: "Conversation not found." });
    }

    conversation.messages.push({
      role,
      text: text.trim(),
      emergency: emergency === true,
      sources: cleanSources(sources),
    });

    // Use the first question as the chat title
    if (role === "user" && conversation.title === "New Conversation") {
      conversation.title = text.trim().slice(0, 50);
    }

    await conversation.save();

    res.json({ success: true, conversation });
  } catch (error) {
    console.error("Save message error:", error);
    res.status(500).json({
      success: false,
      message: `Unable to save message: ${error.message}`,
    });
  }
});

// DELETE /api/conversations/:id
router.delete("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid conversation ID." });
    }

    const deleted = await Conversation.findOneAndDelete({
      _id: req.params.id,
      user: getUserId(req),
    });

    if (!deleted) {
      return res
        .status(404)
        .json({ success: false, message: "Conversation not found." });
    }

    res.json({ success: true, message: "Conversation deleted." });
  } catch (error) {
    console.error("Delete conversation error:", error);
    res.status(500).json({
      success: false,
      message: `Unable to delete conversation: ${error.message}`,
    });
  }
});

module.exports = router;