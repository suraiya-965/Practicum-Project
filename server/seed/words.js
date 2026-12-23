
const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

const Word = require("../models/Word");

// MongoDB connection
const MONGODB_URI =
  process.env.MONGODB_URI ||
  "mongodb://127.0.0.1:27017/english_janala";

// JSON file path
const JSON_FILE_PATH = path.join(
  __dirname,
  "../data/english-janala-words.json"
);

const importWords = async () => {
  try {
    console.log("Connecting to MongoDB...");

    await mongoose.connect(MONGODB_URI);

    console.log("MongoDB connected successfully!");

    // Check JSON file
    if (!fs.existsSync(JSON_FILE_PATH)) {
      throw new Error("Vocabulary JSON file not found!");
    }

    const words = JSON.parse(
      fs.readFileSync(JSON_FILE_PATH, "utf-8")
    );

    // Validate total words
    if (!Array.isArray(words) || words.length !== 200) {
      throw new Error(
        `Expected 200 words, found ${words.length}`
      );
    }

    // Validate lesson distribution
    for (let lesson = 1; lesson <= 2; lesson++) {
      const lessonWords = words.filter(
        (item) => item.lessonNumber === lesson
      );

      if (lessonWords.length !== 100) {
        throw new Error(
          `Lesson ${lesson} must contain exactly 100 words.`
        );
      }

      for (let day = 1; day <= 10; day++) {
        const dayWords = lessonWords.filter(
          (item) => item.dayNumber === day
        );

        if (dayWords.length !== 10) {
          throw new Error(
            `Lesson ${lesson}, Day ${day} must contain 10 words.`
          );
        }
      }
    }

    // Check duplicate words in JSON
    const wordNames = words.map((item) =>
      item.word.trim().toLowerCase()
    );

    if (new Set(wordNames).size !== words.length) {
      throw new Error("Duplicate vocabulary words found!");
    }

    // Check duplicate word numbers
    const wordNumbers = words.map(
      (item) => item.wordNumber
    );

    if (new Set(wordNumbers).size !== words.length) {
      throw new Error("Duplicate wordNumber values found!");
    }

    // Check existing wordNumber conflicts in MongoDB
    const existingNumbers = await Word.find({
      wordNumber: { $in: wordNumbers },
    }).select("wordNumber word");

    const existingByNumber = new Map(
      existingNumbers.map((item) => [
        item.wordNumber,
        item.word,
      ])
    );

    for (const item of words) {
      const existingWord = existingByNumber.get(
        item.wordNumber
      );

      if (
        existingWord &&
        existingWord.toLowerCase() !== item.word.toLowerCase()
      ) {
        throw new Error(
          `wordNumber ${item.wordNumber} is already assigned to "${existingWord}", not "${item.word}".`
        );
      }
    }

    console.log("JSON validation successful!");
    console.log("Total words:", words.length);

    // Prepare bulk operations
    const operations = words.map((item) => ({
      updateOne: {
        filter: {
          word: item.word,
        },
        update: {
          $set: {
            wordNumber: item.wordNumber,
            lessonNumber: item.lessonNumber,
            dayNumber: item.dayNumber,
            word: item.word,
            banglaMeaning: item.banglaMeaning,
            englishMeaning: item.englishMeaning,
            partOfSpeech: item.partOfSpeech,
            pronunciation: item.pronunciation,
            exampleSentence: item.exampleSentence,
            exampleTranslation: item.exampleTranslation,
            synonyms: item.synonyms || [],
            antonyms: item.antonyms || [],
            mnemonic: item.mnemonic || "",
          },
        },
        upsert: true,
      },
    }));

    // Insert new words and update existing words
    const result = await Word.bulkWrite(
      operations,
      { ordered: true }
    );

    console.log("\nVocabulary import completed!");
    console.log("Inserted:", result.upsertedCount);
    console.log("Updated:", result.modifiedCount);
    console.log("Matched:", result.matchedCount);

    // Verify database totals
    const totalWords = await Word.countDocuments();

    const lesson1Count = await Word.countDocuments({
      lessonNumber: 1,
    });

    const lesson2Count = await Word.countDocuments({
      lessonNumber: 2,
    });

    console.log("\nDatabase verification:");
    console.log("Total words:", totalWords);
    console.log("Lesson 1:", lesson1Count);
    console.log("Lesson 2:", lesson2Count);

    if (
      totalWords !== 200 ||
      lesson1Count !== 100 ||
      lesson2Count !== 100
    ) {
      throw new Error(
        "Database count verification failed!"
      );
    }

    console.log("\nSUCCESS: All 200 words are saved!");

  } catch (error) {
    console.error("\nImport failed:", error.message);
    process.exitCode = 1;

  } finally {
    await mongoose.disconnect();
    console.log("MongoDB connection closed.");
  }
};

importWords();
