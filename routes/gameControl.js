const express = require("express");
const router = express.Router();

let gameState = {
  isRunning: false,
  startTime: null
};

// ================= SET GAME START TIME =================
router.post("/admin/set-start-time", (req, res) => {

  const { startTime } = req.body;

  if (!startTime) {
    return res.json({ message: "Start time required" });
  }

  gameState.startTime = startTime;
  gameState.isRunning = false;

  res.json({
    message: "Auto game start time saved",
    startTime
  });

});

// ================= CANCEL AUTO START =================
router.post("/admin/cancel-auto-start", (req, res) => {

  gameState.startTime = null;

  res.json({
    message: "Auto start cancelled"
  });

});

// ================= GET GAME STATUS =================
router.get("/game-status", (req, res) => {

  const now = new Date();
  const currentTime = now.toTimeString().slice(0, 5); // HH:MM

  // AUTO START GAME
  if (gameState.startTime && currentTime >= gameState.startTime) {
    gameState.isRunning = true;
  }

  res.json(gameState);

});

// ================= START GAME =================
router.post("/admin/start-game", (req, res) => {

  gameState.isRunning = true;

  res.json({
    message: "Game Started",
    isRunning: true
  });

});

// ================= STOP GAME =================
router.post("/admin/stop-game", (req, res) => {

  gameState.isRunning = false;

  res.json({
    message: "Game Stopped",
    isRunning: false
  });

});

module.exports = router;