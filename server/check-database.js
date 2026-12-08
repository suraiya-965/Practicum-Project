const mongoose = require("mongoose");
const Word = require("./models/Word");

async function checkDatabase() {
  try {
    await mongoose.connect("mongodb://127.0.0.1:27017/english_janala");

    const total = await Word.countDocuments();
    console.log("Total words in database:", total);

    const summary = await Word.aggregate([
      {
        $group: {
          _id: { lesson: "$lessonNumber", day: "$dayNumber" },
          count: { $sum: 1 }
        }
      },
      { $sort: { "_id.lesson": 1, "_id.day": 1 } }
    ]);

    console.log("\nLesson-wise day counts:");
    console.table(summary.map(item => ({
      lesson: item._id.lesson,
      day: item._id.day,
      words: item.count
    })));

    const sample = await Word.findOne().lean();
    console.log("\nSample wordNumber:", sample?.wordNumber);
    console.log("Sample word:", sample?.word);

  } catch (error) {
    console.error(error);
  } finally {
    await mongoose.disconnect();
  }
}

checkDatabase();