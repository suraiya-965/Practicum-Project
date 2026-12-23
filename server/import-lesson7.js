require("dotenv").config();

const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
const Word = require("./models/Word");

async function importLesson7() {
  try {
    const filePath = path.join(
      __dirname,
      "data",
      "lesson-7-words-final.json"
    );

    const words = JSON.parse(fs.readFileSync(filePath, "utf8"));

    if (words.length !== 100) {
      throw new Error("Expected exactly 100 words.");
    }

    if (words.some(w =>
      w.lessonNumber !== 7 ||
      w.wordNumber < 601 ||
      w.wordNumber > 700
    )) {
      throw new Error("Invalid lesson or word number.");
    }

    const days = Array.from(
      { length: 10 },
      (_, i) => words.filter(w => w.dayNumber === i + 1).length
    );

    if (days.some(count => count !== 10)) {
      throw new Error("Each day must contain exactly 10 words.");
    }

    const uniqueWords = new Set(
      words.map(w => w.word.trim().toLowerCase())
    );

    const uniqueNumbers = new Set(
      words.map(w => w.wordNumber)
    );

    if (uniqueWords.size !== 100 || uniqueNumbers.size !== 100) {
      throw new Error("Duplicate word or wordNumber found.");
    }

    await mongoose.connect(process.env.MONGODB_URI);

    // Final database duplicate check
    const conflicts = await Word.find()
      .where("wordNumber").gte(601).lte(700)
      .select("word wordNumber -_id");

    const existingWords = await Word.find({
      word: { $in: words.map(w => w.word) }
    }).select("word -_id");

    if (conflicts.length || existingWords.length) {
      throw new Error("Database duplicate found. Nothing inserted.");
    }

    // Insert only; no update or delete
    const inserted = await Word.insertMany(words, {
      ordered: true
    });

    console.log("SUCCESS: Lesson 7 imported.");
    console.log("Inserted words:", inserted.length);

  } catch (error) {
    console.error("IMPORT FAILED:", error.message);
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
}

importLesson7();