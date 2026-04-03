const mongoose = require("mongoose");

const categoryPrizeSchema = new mongoose.Schema({
  prizes: {
    type: Object,
    required: true
  }
}, { timestamps: true });

module.exports = mongoose.model("CategoryPrize", categoryPrizeSchema);