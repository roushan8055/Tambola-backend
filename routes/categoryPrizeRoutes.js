const express = require("express");
const router = express.Router();

const CategoryPrize = require("../models/CategoryPrize");
const { verifyToken } = require("../middleware/authMiddleware");

/* ================= SAVE CATEGORY PRIZES ================= */
router.post("/admin/set-category-prizes", verifyToken, async (req, res) => {
  try {
    const { prizes } = req.body;

    let existing = await CategoryPrize.findOne();

    if (existing) {
      existing.prizes = prizes;
      await existing.save();
    } else {
      await CategoryPrize.create({ prizes });
    }

    res.json({ message: "Category prizes saved successfully" });

  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Error saving prizes" });
  }
});

/* ================= GET CATEGORY PRIZES ================= */
router.get("/category-prizes", async (req, res) => {
  try {
    const data = await CategoryPrize.findOne();

    if (!data) {
      return res.json({ prizes: {} });
    }

    res.json({ prizes: data.prizes });

  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Error fetching prizes" });
  }
});

module.exports = router;