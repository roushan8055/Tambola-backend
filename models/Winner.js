const mongoose = require("mongoose");

const winnerSchema = new mongoose.Schema({

  userId:{
    type: mongoose.Schema.Types.ObjectId,
    ref:"User",
    required:true
  },

  ticketId:{
    type: mongoose.Schema.Types.ObjectId,
    ref:"Ticket",
    required:true
  },

  userName:{
    type:String,
    default:"Player"
  },

  category:{
    type:String,
    enum:[
      "Quick-5",
      "Quick-7",
      "4 Corner",
      "Topline",
      "Bottom Line",
      "Middle Line",
      "Full House",
      "2nd Full House"
    ]
  },

  // ✅ ADD THIS (IMPORTANT)
  prize:{
    type:Number,
    default:0
  },

  // ✅ prevent double payment
  credited:{
    type:Boolean,
    default:false
  },

  /* ⭐ STORE FULL 3x9 GRID */
  ticketNumbers:{
    type:[[mongoose.Schema.Types.Mixed]],
    default:[]
  },

  gameId:{
    type: mongoose.Schema.Types.ObjectId,
    ref:"Game"
  }

},{
  timestamps:true
});

module.exports = mongoose.model("Winner",winnerSchema);