require("dotenv").config();
const mongoose = require("mongoose");
const Word = require("./models/Word");

async function verify() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);

    console.log("Total words:", await Word.countDocuments());

    for (let lesson = 1; lesson <= 10; lesson++) {
      const count = await Word.countDocuments({ lessonNumber: lesson });
      if (count > 0) {
        console.log(`Lesson ${lesson}:`, count);
      }
    }
  } catch (error) {
    console.log("Error:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}

verify();
