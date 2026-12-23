
require("dotenv").config();
const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
const Word = require("./models/Word");

async function importLesson8() {
  try {
    const filePath = path.join(
      __dirname,
      "data",
      "lesson-8-words-final.json"
    );

    const words = JSON.parse(fs.readFileSync(filePath, "utf8"));

    // Validate lesson data
    if (!Array.isArray(words) || words.length !== 100) {
      throw new Error("Lesson 8 must contain exactly 100 words.");
    }

    const wordNumbers = new Set();
    const wordNames = new Set();
    const dayCounts = {};

    for (const word of words) {
      if (
        word.lessonNumber !== 8 ||
        word.wordNumber < 701 ||
        word.wordNumber > 800
      ) {
        throw new Error(`Invalid lesson or word number: ${word.word}`);
      }

      if (
        !word.word ||
        !word.pronunciation ||
        !word.banglaMeaning ||
        !word.englishMeaning ||
        !word.partOfSpeech ||
        !word.exampleSentence ||
        !word.exampleTranslation ||
        !word.mnemonic ||
        !Array.isArray(word.synonyms) ||
        !Array.isArray(word.antonyms)
      ) {
        throw new Error(`Missing required field: ${word.word || "Unknown"}`);
      }

      const normalizedWord = word.word.trim().toLowerCase();

      if (wordNumbers.has(word.wordNumber)) {
        throw new Error(`Duplicate wordNumber: ${word.wordNumber}`);
      }

      if (wordNames.has(normalizedWord)) {
        throw new Error(`Duplicate word: ${word.word}`);
      }

      wordNumbers.add(word.wordNumber);
      wordNames.add(normalizedWord);

      dayCounts[word.dayNumber] = (dayCounts[word.dayNumber] || 0) + 1;
    }

    for (let day = 1; day <= 10; day++) {
      if (dayCounts[day] !== 10) {
        throw new Error(`Day ${day} must contain exactly 10 words.`);
      }
    }

    await mongoose.connect(process.env.MONGODB_URI);
    console.log("MongoDB connected.");

    // Check existing database records before insertion
    const existingWords = await Word.find({})
      .select("word wordNumber -_id")
      .lean();

    const existingNumbers = new Set(
      existingWords.map((item) => item.wordNumber)
    );

    const existingNames = new Set(
      existingWords.map((item) => item.word.trim().toLowerCase())
    );

    const conflicts = words.filter(
      (item) =>
        existingNumbers.has(item.wordNumber) ||
        existingNames.has(item.word.trim().toLowerCase())
    );

    if (conflicts.length > 0) {
      console.log("Duplicate conflicts found:", conflicts);
      throw new Error("Import cancelled. Duplicate records detected.");
    }

    // Insert only; never update or delete existing records
    const result = await Word.insertMany(words, { ordered: true });

    console.log(
      `SUCCESS: Lesson 8 imported. Inserted words: ${result.length}`
    );
  } catch (error) {
    console.error("IMPORT FAILED:", error.message);
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
}

importLesson8();
