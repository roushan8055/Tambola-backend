const express = require("express");
const router = express.Router();

const Ticket = require("../models/Ticket");
const User = require("../models/user");

const { verifyToken } = require("../middleware/authMiddleware");


/* ================= BUY TICKET ================= */

router.post("/buy-ticket", verifyToken, async (req, res) => {

  try {

    const { date, time, serialNumber, tickets } = req.body;

    const userId = req.user.id;

    // ===== FIX DATE FORMAT =====
    const gameDate = new Date(date);
    gameDate.setFullYear(new Date().getFullYear());

    /* ===== FIND USER ===== */

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    /* ===== FIND GAME CREATED BY ADMIN ===== */

    const game = await Ticket.findOne({
      date: gameDate,
      time
    });

    if (!game) {
      return res.status(404).json({
        message: "Game not found"
      });
    }

    const ticketPrice = game.price || 100;

    /* ===== CHECK BALANCE ===== */

    if (user.balance < ticketPrice) {
      return res.status(400).json({
        message: "Insufficient balance",
        balance: user.balance
      });
    }

    /* ===== PREVENT DUPLICATE SERIAL ===== */

    const existing = await Ticket.findOne({
      date: gameDate,
      time,
      serialNumber
    });

    if (existing) {
      return res.status(400).json({
        message: "This serial number is already sold"
      });
    }

    /* ===== CHECK TOTAL TICKETS LIMIT ===== */

    const soldCount = await Ticket.countDocuments({
      date: gameDate,
      time
    });

    if (soldCount >= game.totalTickets) {
      return res.status(400).json({
        message: "All tickets sold"
      });
    }

    /* ===== CREATE NEW TICKET ===== */

   const gameDateTime = new Date(`${date}T${time}`);

const newTicket = new Ticket({
  userId:req.user.id,
  date,
  time,
  gameDateTime,  // ✅ important
  serialNumber,
  tickets
});

    await newTicket.save();

    /* ===== DEDUCT USER BALANCE ===== */

    user.balance -= ticketPrice;
    await user.save();

    res.json({
      message: "Ticket purchased successfully",
      balance: user.balance
    });

  } catch (err) {

    console.log("BUY TICKET ERROR:", err);

    res.status(500).json({
      message: "Server error"
    });

  }

});


/* ================= GET USER TICKETS ================= */

router.get("/my-tickets", verifyToken, async (req, res) => {

  try {

    const userId = req.user.id;

    const tickets = await Ticket
      .find({ userId })
      .sort({ createdAt: -1 });

    res.json(tickets);

  } catch (err) {

    console.log("FETCH TICKETS ERROR:", err);

    res.status(500).json({
      message: "Server error"
    });

  }

});


/* ================= AVAILABLE TICKETS ================= */

router.get("/available-tickets", async (req, res) => {

  try {

    const games = await Ticket.aggregate([
      {
        $group: {
          _id: {
            date: "$date",
            time: "$time"
          },
          sold: { $sum: 1 },
          price: { $first: "$price" },
          jackpot: { $first: "$jackpot" },
          totalTickets: { $first: "$totalTickets" }
        }
      }
    ]);

    res.json(games);

  } catch (err) {

    console.log("FETCH AVAILABLE TICKETS ERROR:", err);

    res.status(500).json({
      message: "Server error"
    });

  }

});

/* ================= GET ALL LOTTERY TICKETS ================= */

router.get("/", async (req, res) => {

  try {

    const tickets = await Ticket.find().sort({ date: 1 });

    res.json(tickets);

  } catch (err) {

    console.log("FETCH LOTTERY TICKETS ERROR:", err);

    res.status(500).json({
      message: "Server error"
    });

  }

});

module.exports = router;
