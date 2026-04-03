const express = require("express");
const router = express.Router();

const Ticket = require("../models/Ticket");
const { verifyToken } = require("../middleware/authMiddleware");

/* ================= CREATE LOTTERY TICKET ================= */

router.post("/create-ticket", verifyToken, async (req, res) => {
  try {
    const { title, date, time, totalTickets, price, jackpot } = req.body;

    const newTicket = new Ticket({
      title,
      date: new Date(date),
      time,
      totalTickets,
      price,
      jackpot
    });

    await newTicket.save();

    res.json({
      message: "Lottery ticket created successfully",
      ticket: newTicket
    });

  } catch (error) {

    console.log("CREATE TICKET ERROR:", error);

    res.status(500).json({
      message: "Server error"
    });

  }
});


/* ================= POPUP MESSAGE SYSTEM ================= */

global.popupMessage = "";


/* SEND POPUP MESSAGE */

router.post("/send-popup", verifyToken, (req, res) => {

  global.popupMessage = req.body.message;

  res.json({
    message: "Popup message sent successfully"
  });

});


/* GET POPUP MESSAGE */

router.get("/popup-message", (req, res) => {

  res.json({
    message: global.popupMessage || ""
  });

});


module.exports = router;