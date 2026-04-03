const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema({
  email: String,
  amount: Number,
  utr: String,
  status: {
    type: String,
    default: "pending", // pending, approved, rejected
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("PaymentRequest", paymentSchema);