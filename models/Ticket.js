const mongoose = require("mongoose");

const ticketSchema = new mongoose.Schema({

  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },

  date: Date,

  time: String,

  // ✅ This is required for delete-old-tickets
  gameDateTime: Date,

  serialNumber: Number,

  tickets: Array,

  price: Number,

  jackpot: Number,

  totalTickets: Number

}, { timestamps: true });

ticketSchema.index(
  { date: 1, time: 1, serialNumber: 1 },
  { unique: true }
);

module.exports = mongoose.model("Ticket", ticketSchema);