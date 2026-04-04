require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const User = require("./models/user");
const Ticket = require("./models/Ticket");
const Game = require("./models/Game");
const Winner = require("./models/Winner");

const adminTicketRoutes = require("./routes/adminTicketRoutes");
const ticketRoutes = require("./routes/ticketRoutes");
// const winnerRoutes = require("./routes/winnerRoutes");

const userPaymentRoutes = require("./routes/userPaymentRoutes");
const adminPaymentRoutes = require("./routes/adminPaymentRoutes");
const gameControl = require("./routes/gameControl");
const categoryPrizeRoutes = require("./routes/categoryPrizeRoutes");


// ================= GIVE PRIZE FUNCTION =================

const givePrizeToWinner = async ({
  userId,
  ticketId,
  userName,
  category,
  ticketNumbers
}) => {
  try {

    const prizeData = await mongoose.connection
      .collection("categoryprizes")
      .findOne({});

    const prize = prizeData?.prizes?.[category] || 0;

    const existing = await Winner.findOne({ userId, category });
    if (existing) return;

    await Winner.create({
      userId,
      ticketId,
      userName,
      category,
      prize,
      ticketNumbers,
      credited: true
    });

    await User.findByIdAndUpdate(userId, {
      $inc: { balance: prize }
    });

    console.log(`₹${prize} added to ${userName}`);

  } catch (err) {
    console.log("Prize Error:", err);
  }
};

const app = express();
// 🔹 ONE-TIME SCRIPT: Fix old tickets safely
app.get("/fix-old-tickets", async (req, res) => {
  try {
    const tickets = await Ticket.find();
    let fixedCount = 0;

    for (let t of tickets) {
      if (!t.gameDateTime) {
        if (t.date && t.time) {
          // Ensure date is a proper Date object
          const dateStr = t.date instanceof Date ? t.date.toISOString().split("T")[0] : t.date;
          const dateTimeStr = `${dateStr}T${t.time}`;
          const gameDateTime = new Date(dateTimeStr);

          if (!isNaN(gameDateTime.getTime())) {
            t.gameDateTime = gameDateTime;
            await t.save();
            fixedCount++;
          } else {
            console.log("Invalid date/time for ticket:", t._id);
          }
        } else {
          console.log("Missing date/time for ticket:", t._id);
        }
      }
    }

    res.send(`Old tickets fixed ✅ Total updated: ${fixedCount}`);
  } catch (err) {
    console.log("Fix tickets error:", err);
    res.status(500).send("Error fixing tickets");
  }
});

app.use(cors({
  origin: ["https://your-frontend-domain.netlify.app"], // allow frontend
  credentials: true, // if you use cookies/auth
}));
app.use(express.json());

app.use("/user", userPaymentRoutes);
app.use("/admin", adminPaymentRoutes);
app.use("/", gameControl);
app.use("/admin", adminTicketRoutes);
app.use("/tickets", ticketRoutes);
// app.use("/", winnerRoutes);
app.use(categoryPrizeRoutes);

/* ================= DRAWN NUMBERS MEMORY ================= */

let drawnNumbers = [];

/* ================= REQUIRED WINNER CATEGORIES ================= */

const REQUIRED_CATEGORIES = [
  "Quick-5",
  "Quick-7",
  "Topline",
  "Middle Line",
  "Bottom Line",
  "Full House"
];

/* ================= CONNECT MONGODB ================= */

mongoose.connect(process.env.MONGO_URL)
.then(()=>console.log("MongoDB Connected"))
.catch(err=>console.log("MongoDB Error:",err));

/* ================= TEST ROUTE ================= */

app.get("/",(req,res)=>{
res.send("Backend is running");
});

/* ================= SIGNUP ================= */

app.post("/signup",async(req,res)=>{

try{

const {name,email,password}=req.body;

if(!name||!email||!password){
return res.status(400).json({message:"All fields required"});
}

const existingUser=await User.findOne({email});

if(existingUser){
return res.status(400).json({message:"User already exists"});
}

const hashedPassword=await bcrypt.hash(password,10);

const newUser=new User({
name,
email,
password:hashedPassword,
role:"user",
balance:100
});

await newUser.save();

res.status(201).json({message:"Account Created Successfully"});

}catch(error){

console.log(error);
res.status(500).json({message:"Server Error"});

}

});

/* ================= LOGIN ================= */

app.post("/login",async(req,res)=>{

try{

const {email,password}=req.body;

const user=await User.findOne({email});

if(!user){
return res.status(400).json({message:"Invalid Credentials"});
}

const isMatch=await bcrypt.compare(password,user.password);

if(!isMatch){
return res.status(400).json({message:"Invalid Credentials"});
}

const token=jwt.sign(
{ id:user._id, role:user.role },
process.env.JWT_SECRET,
{expiresIn:"1d"}
);

res.json({
message:"Login Successful",
role:user.role,
token
});

}catch(error){

console.log(error);
res.status(500).json({message:"Server Error"});

}

});

/* ================= CREATE ADMIN ================= */

app.get("/create-admin",async(req,res)=>{

try{

const existingAdmin=await User.findOne({role:"admin"});

if(existingAdmin){
return res.status(400).json({message:"Admin already exists"});
}

const hashedPassword=await bcrypt.hash("admin123",10);

const admin=new User({
name:"Admin",
email:"admin@gmail.com",
password:hashedPassword,
role:"admin",
balance:1000
});

await admin.save();

res.status(201).json({message:"Admin Created Successfully"});

}catch(error){

console.log(error);
res.status(500).json({message:"Server Error"});

}

});

/* ================= AUTH MIDDLEWARE ================= */

const authMiddleware=(req,res,next)=>{

const token=req.headers.authorization?.split(" ")[1];

if(!token){
return res.status(401).json({message:"Unauthorized"});
}

try{

const decoded=jwt.verify(token,process.env.JWT_SECRET);
req.user=decoded;
next();

}catch{

res.status(401).json({message:"Invalid Token"});

}

};

/* ================= GET USER ================= */

app.get("/me",authMiddleware,async(req,res)=>{

const user=await User.findById(req.user.id).select("-password");
res.json(user);

});

/* ================= USERS (ADMIN) ================= */

app.get("/users",authMiddleware,async(req,res)=>{

if(req.user.role!=="admin"){
return res.status(403).json({message:"Admin only"});
}

const users=await User.find().select("-password");

res.json({
total:users.length,
users
});

});

/* ================= BUY TICKET ================= */

app.post("/buy-ticket",authMiddleware,async(req,res)=>{

try{

const {date,time,serialNumber,tickets}=req.body;

const user=await User.findById(req.user.id);

if(user.balance<100){
return res.status(400).json({message:"Insufficient Balance"});
}

const existing=await Ticket.findOne({date,time,serialNumber});

if(existing){
return res.status(400).json({message:"Serial already sold"});
}

user.balance-=300;
await user.save();

const newTicket=new Ticket({
userId:req.user.id,
date,
time,
serialNumber,
tickets
});

await newTicket.save();

res.json({
message:"Ticket purchased",
balance:user.balance,
ticket:newTicket
});

}catch(err){

console.log(err);
res.status(500).json({message:"Server Error"});

}

});

/* ================= MY TICKETS ================= */

app.get("/my-tickets",authMiddleware,async(req,res)=>{

const tickets=await Ticket.find({userId:req.user.id}).sort({createdAt:-1});
res.json(tickets);

});

/* ================= DRAW NUMBER + WINNER ENGINE ================= */

app.post("/draw-number", async (req, res) => {

try {
 

let number = req.body?.number;

/* ================= RANDOM NUMBER ================= */

if (!number) {

const available=[];

for(let i=1;i<=90;i++){
if(!drawnNumbers.includes(i)){
available.push(i);
}
}

if(available.length===0){
return res.json({success:false,message:"All numbers drawn"});
}

number=available[Math.floor(Math.random()*available.length)];

}

/* ================= ADD NUMBER ================= */

if(!drawnNumbers.includes(number)){
drawnNumbers.push(number);
}

/* ================= FETCH DATA ================= */

const tickets = await Ticket.find();
const existingWinners = await Winner.find();

/* ✅ Track winners by ticket + category */
const winnerKeys = existingWinners.map(
  w => `${w.ticketId}_${w.category}`
);

/* ================= CHECK TICKETS ================= */

for(const ticket of tickets){

for(const t of ticket.tickets){

const grid = t.grid;

/* SAFE CHECK */
if(!grid || !Array.isArray(grid)) continue;

const numbers = grid.flat().filter(n=>n!=="").map(Number);
const matched = numbers.filter(n=>drawnNumbers.includes(n));

/* ================= QUICK 5 ================= */

if (
  matched.length >= 5 &&
  !winnerKeys.includes(`${ticket._id}_Quick-5`)
) {

  await givePrizeToWinner({
    userId: ticket.userId,
    ticketId: ticket._id,
    userName: ticket.userName || "Player",
    category: "Quick-5",
    ticketNumbers: grid
  });

  winnerKeys.push(`${ticket._id}_Quick-5`);
}

/* ================= QUICK 7 ================= */

if (
  matched.length >= 7 &&
  !winnerKeys.includes(`${ticket._id}_Quick-7`)
) {

  await givePrizeToWinner({
    userId: ticket.userId,
    ticketId: ticket._id,
    userName: ticket.userName || "Player",
    category: "Quick-7",
    ticketNumbers: grid
  });

  winnerKeys.push(`${ticket._id}_Quick-7`);
}

/* ================= TOP LINE ================= */

const top = grid[0].filter(n=>n!=="").map(Number);

if (
  top.every(n=>drawnNumbers.includes(n)) &&
  !winnerKeys.includes(`${ticket._id}_Topline`)
) {

  await givePrizeToWinner({
    userId: ticket.userId,
    ticketId: ticket._id,
    userName: ticket.userName || "Player",
    category: "Topline",
    ticketNumbers: grid
  });

  winnerKeys.push(`${ticket._id}_Topline`);
}

/* ================= MIDDLE LINE ================= */

const middle = grid[1].filter(n=>n!=="").map(Number);

if (
  middle.every(n=>drawnNumbers.includes(n)) &&
  !winnerKeys.includes(`${ticket._id}_Middle Line`)
) {

  await givePrizeToWinner({
    userId: ticket.userId,
    ticketId: ticket._id,
    userName: ticket.userName || "Player",
    category: "Middle Line",
    ticketNumbers: grid
  });

  winnerKeys.push(`${ticket._id}_Middle Line`);
}

/* ================= BOTTOM LINE ================= */

const bottom = grid[2].filter(n=>n!=="").map(Number);

if (
  bottom.every(n=>drawnNumbers.includes(n)) &&
  !winnerKeys.includes(`${ticket._id}_Bottom Line`)
) {

  await givePrizeToWinner({
    userId: ticket.userId,
    ticketId: ticket._id,
    userName: ticket.userName || "Player",
    category: "Bottom Line",
    ticketNumbers: grid
  });

  winnerKeys.push(`${ticket._id}_Bottom Line`);
}

/* ================= FULL HOUSE ================= */
/* ================= FULL HOUSE ================= */

if (
  numbers.every(n => drawnNumbers.includes(n)) &&
  !winnerKeys.includes(`${ticket._id}_Full House`)
) {

  await givePrizeToWinner({
    userId: ticket.userId,
    ticketId: ticket._id,
    userName: ticket.userName || "Player",
    category: "Full House",
    ticketNumbers: grid
  });

  winnerKeys.push(`${ticket._id}_Full House`);
}
} // grid loop

} // ticket loop
/* ================= AUTO STOP GAME ================= */

// Get completed categories from DB
const completedCategories = await Winner.distinct("category");

// Check if all categories are completed
const allCompleted = REQUIRED_CATEGORIES.every(cat =>
  completedCategories.includes(cat)
);

if (allCompleted) {

  console.log("🎯 All categories completed. Game stopped!");

  await Game.updateMany({}, { isRunning: false });

  return res.json({
    success: true,
    number,
    drawnNumbers,
    gameEnded: true
  });
}

/* ================= NORMAL RESPONSE ================= */

res.json({
  success: true,
  number,
  drawnNumbers
});

} catch (err) {

  console.log(err);
  res.status(500).json({ message: "Draw Error" });

}
});

/* ================= DRAWN NUMBERS ================= */

app.get("/drawn-numbers",(req,res)=>{
res.json({numbers:drawnNumbers});
});

/* ================= GET WINNERS ================= */

app.get("/winners", async (req, res) => {
  try {

    const winners = await Winner.find()
      .populate("ticketId")
      .populate("userId", "name email");

    const formatted = winners.map(w => ({

      category: w.category,

      user: {
        name: w.userId?.name || w.userName || "Player",
        email: w.userId?.email || "N/A"
      },

      ticket: {
        ticketId: w.ticketId?._id,
        gridId: w.ticketId?.serialNumber || "N/A",
        numbers: Array.isArray(w.ticketNumbers)
          ? w.ticketNumbers
          : []
      }

    }));

    res.json(formatted);

  } catch (err) {

    console.log(err);
    res.status(500).json({ message: "Server Error" });

  }
});

/* ================= RESET GAME ================= */

app.post("/reset-game",async(req,res)=>{

drawnNumbers=[];

await Winner.deleteMany({});

res.json({
success:true,
message:"Game reset"
});

});


/* ================= DELETE OLD TICKETS (ADMIN) ================= */
app.delete("/admin/delete-old-tickets", authMiddleware, async (req, res) => {

  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Admin only" });
  }

  try {

    const now = new Date();

    const result = await Ticket.find();

    let deleteIds = [];

    result.forEach(ticket => {

      if (!ticket.date || !ticket.time) return;

      // combine date + time
      const [hour, minute] = ticket.time.split(":");

      const ticketDateTime = new Date(ticket.date);
      ticketDateTime.setHours(hour);
      ticketDateTime.setMinutes(minute);
      ticketDateTime.setSeconds(0);

      // add buffer (2 hours after game start)
      const expiryTime = new Date(ticketDateTime.getTime() + 2 * 60 * 60 * 1000);

      if (expiryTime < now) {
        deleteIds.push(ticket._id);
      }

    });

    const deleted = await Ticket.deleteMany({
      _id: { $in: deleteIds }
    });

    res.json({
      success: true,
      message: "Old tickets deleted correctly ✅",
      deletedCount: deleted.deletedCount
    });

  } catch (err) {

    console.log("DELETE OLD TICKETS ERROR:", err);

    res.status(500).json({
      message: "Server error"
    });

  }

});
/* ================= START SERVER ================= */

const PORT=process.env.PORT||5002;

app.listen(PORT,()=>{
console.log(`Server running on port ${PORT}`);
});
