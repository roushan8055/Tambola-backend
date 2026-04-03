const mongoose = require("mongoose");

const withdrawSchema = new mongoose.Schema({
  email: String,
  amount: Number,
  upiId: String,
  status: {
    type: String,
    default: "pending",
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("WithdrawRequest", withdrawSchema);