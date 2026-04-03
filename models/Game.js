const mongoose = require("mongoose");

const gameSchema = new mongoose.Schema({
  name: String,
  ticketPrice: Number,
  maxTickets: Number,
  totalPrize: Number,
  date: Date,
});

module.exports = mongoose.model("Game", gameSchema);