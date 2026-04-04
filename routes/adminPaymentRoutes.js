const express = require("express");
const PaymentRequest = require("../models/PaymentRequest");
const WithdrawRequest = require("../models/WithdrawRequest");
const User = require("../models/user");
const { verifyToken, verifyAdmin } = require("../middleware/authMiddleware");

const router = express.Router();


// ================= GET ALL PAYMENT REQUESTS =================
router.get("/payment-requests", verifyToken, verifyAdmin, async (req, res) => {
  const requests = await PaymentRequest.find({ status: "pending" });
  res.json(requests);
});


// ================= APPROVE PAYMENT =================
router.post("/approve-payment/:id", verifyToken, verifyAdmin, async (req, res) => {
  const request = await PaymentRequest.findById(req.params.id);

  if (!request) return res.status(404).json({ message: "Not found" });

  const user = await User.findOne({ email: request.email });

  user.balance += request.amount;
  await user.save();

  request.status = "approved";
  await request.save();

  res.json({ message: "Payment approved & balance updated" });
});


// ================= REJECT PAYMENT =================
router.post("/reject-payment/:id", verifyToken, verifyAdmin, async (req, res) => {
  await PaymentRequest.findByIdAndUpdate(req.params.id, {
    status: "rejected",
  });

  res.json({ message: "Payment rejected" });
});


// ================= GET WITHDRAW REQUESTS =================
router.get("/withdraw-requests", verifyToken, verifyAdmin, async (req, res) => {
  const requests = await WithdrawRequest.find({ status: "pending" });
  res.json(requests);
});


// ================= APPROVE WITHDRAW =================
router.post("/approve-withdraw/:id", verifyToken, verifyAdmin, async (req, res) => {
  const request = await WithdrawRequest.findById(req.params.id);

  if (!request) return res.status(404).json({ message: "Not found" });

  const user = await User.findOne({ email: request.email });

  if (user.balance < request.amount) {
    return res.status(400).json({ message: "Insufficient balance" });
  }

  user.balance -= request.amount;
  await user.save();

  request.status = "approved";
  await request.save();

  res.json({ message: "Withdraw approved & balance deducted" });
});


// ================= REJECT WITHDRAW =================
router.post("/reject-withdraw/:id", verifyToken, verifyAdmin, async (req, res) => {
  await WithdrawRequest.findByIdAndUpdate(req.params.id, {
    status: "rejected",
  });

  res.json({ message: "Withdraw rejected" });
});

module.exports = router;
