const express = require("express");
const router = express.Router();

const PaymentRequest = require("../models/PaymentRequest");
const WithdrawRequest = require("../models/WithdrawRequest");
const User = require("../models/user");
const { verifyToken } = require("../middleware/authMiddleware");


// ================= ADD MONEY =================
router.post("/add-money", verifyToken, async (req, res) => {
  try {
    const { amount, utr } = req.body;

    if (!amount || !utr) {
      return res.status(400).json({ message: "All fields required" });
    }

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const newPayment = new PaymentRequest({
      email: user.email,
      amount: Number(amount),
      utr,
      status: "pending",
    });

    await newPayment.save();

    res.status(200).json({
      message: "Payment request submitted successfully",
      data: newPayment,
    });

  } catch (err) {
    console.log("ADD MONEY ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});


// ================= WITHDRAW =================
router.post("/withdraw", verifyToken, async (req, res) => {
  try {
    const { amount, upiId } = req.body;

    if (!amount || !upiId) {
      return res.status(400).json({ message: "All fields required" });
    }

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.balance < Number(amount)) {
      return res.status(400).json({ message: "Insufficient balance" });
    }

    const newWithdraw = new WithdrawRequest({
      email: user.email,
      amount: Number(amount),
      upiId,
      status: "pending",
    });

    await newWithdraw.save();

    res.status(200).json({
      message: "Withdraw request submitted successfully",
      data: newWithdraw,
    });

  } catch (err) {
    console.log("WITHDRAW ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});


// ================= GET MY PAYMENT REQUESTS =================
router.get("/my-payment-requests", verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    const payments = await PaymentRequest.find({
      email: user.email,
    }).sort({ createdAt: -1 });

    res.status(200).json(payments);
  } catch (err) {
    console.log("FETCH PAYMENT ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});


// ================= GET MY WITHDRAW REQUESTS =================
router.get("/my-withdraw-requests", verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    const withdraws = await WithdrawRequest.find({
      email: user.email,
    }).sort({ createdAt: -1 });

    res.status(200).json(withdraws);
  } catch (err) {
    console.log("FETCH WITHDRAW ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
