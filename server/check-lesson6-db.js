require("dotenv").config();

const mongoose = require("mongoose");
const Word = require("./models/Word");

async function checkLesson6() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);

    const count = await Word.countDocuments({
      lessonNumber: 6,
    });

    const conflicts = await Word.find({
      wordNumber: {
        $gte: 501,
        $lte: 600,
      },
    }).select("word wordNumber -_id");

    console.log("Existing Lesson 6 records:", count);
    console.log("Word number conflicts:", conflicts);

    console.log(
      "RESULT:",
      count === 0 && conflicts.length === 0
        ? "SAFE TO IMPORT"
        : "CONFLICT FOUND"
    );
  } catch (error) {
    console.error("Error:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}

checkLesson6();