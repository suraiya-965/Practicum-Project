require("dotenv").config();
const mongoose = require("mongoose");
const Word = require("./models/Word");

async function check() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    const conflicts = await Word.find(
      { wordNumber: { $gte: 201, $lte: 300 } },
      { word: 1, wordNumber: 1, _id: 0 }
    ).lean();

    console.log("Conflicts:", conflicts.length);
    console.table(conflicts);
  } catch (error) {
    console.log("Error:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}

check();
