// const express = require("express");
// const router = express.Router();
// const Winner = require("../models/Winner");

// /* ================= GET WINNERS ================= */

// router.get("/winners", async (req, res) => {

//   try {

//     const winners = await Winner.find()
//       .populate("ticketId")
//       .populate("userId", "name");

//     const formatted = winners.map(w => ({

//       category: w.category,

//       ticket: {
//         userName: w.userName || (w.userId ? w.userId.name : "Player"),
//         ticketId: w.ticketId ? w.ticketId._id : null,
//         numbers: w.ticketNumbers || []
//       }

//     }));

//     res.json(formatted);

//   } catch (err) {

//     res.status(500).json({ error: err.message });

//   }

// });

// module.exports = router;