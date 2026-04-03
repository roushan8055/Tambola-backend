const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },        // user name
  email: { type: String, required: true, unique: true }, // email must be unique
  password: { type: String, required: true },    // hashed password

  // ✅ Use this as wallet (already exists)
  balance: { type: Number, default: 100 },

  role: { 
    type: String, 
    enum: ["user", "admin"], 
    default: "user" 
  },

  // ✅ OPTIONAL (recommended for tracking winnings)
  transactions: [
    {
      amount: Number,
      type: String,      // "WIN"
      category: String,  // Full House, Topline etc
      date: { type: Date, default: Date.now }
    }
  ]
});

module.exports = mongoose.model("User", userSchema);