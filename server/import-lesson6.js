require("dotenv").config();

const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
const Word = require("./models/Word");

async function importLesson6() {
  try {
    const filePath = path.join(
      __dirname,
      "data",
      "lesson-6-words-final.json"
    );

    const words = JSON.parse(fs.readFileSync(filePath, "utf8"));

    // File validation
    if (words.length !== 100) {
      throw new Error("Expected exactly 100 words.");
    }

    if (words.some(word => word.lessonNumber !== 6)) {
      throw new Error("Invalid lesson number.");
    }

    if (words.some(word => word.wordNumber < 501 || word.wordNumber > 600)) {
      throw new Error("Invalid word number range.");
    }

    const dayCounts = Array.from(
      { length: 10 },
      (_, i) => words.filter(word => word.dayNumber === i + 1).length
    );

    if (dayCounts.some(count => count !== 10)) {
      throw new Error("Each day must contain exactly 10 words.");
    }

    const uniqueNumbers = new Set(words.map(word => word.wordNumber));
    const uniqueWords = new Set(
      words.map(word => word.word.trim().toLowerCase())
    );

    if (uniqueNumbers.size !== 100 || uniqueWords.size !== 100) {
      throw new Error("Duplicate word or wordNumber found.");
    }

    await mongoose.connect(process.env.MONGODB_URI);

    // Final conflict check
    const conflicts = await Word.find({
      $or: [
        { wordNumber: { $gte: 501, $lte: 600 } },
        { word: { $in: words.map(word => word.word) } }
      ]
    }).select("word wordNumber -_id");

    if (conflicts.length > 0) {
      throw new Error(
        "Database conflicts found. Nothing was inserted: " +
        JSON.stringify(conflicts)
      );
    }

    // Insert only; never update or delete existing records
    const result = await Word.insertMany(words, {
      ordered: true
    });

    console.log("SUCCESS: Lesson 6 imported.");
    console.log("Inserted words:", result.length);

  } catch (error) {
    console.error("IMPORT FAILED:", error.message);
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
}

importLesson6();