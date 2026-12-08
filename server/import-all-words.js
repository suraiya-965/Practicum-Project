const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
const Word = require("./models/Word");

async function importWords() {
  try {
    await mongoose.connect("mongodb://127.0.0.1:27017/english_janala");

    const filePath = path.join(__dirname, "data", "english-janala-words.json");
    const words = JSON.parse(fs.readFileSync(filePath, "utf8"));

    if (words.length !== 100) {
      throw new Error("Expected exactly 100 words. Import cancelled.");
    }

    // Backup existing database records
    const existing = await Word.find().lean();
    const backupPath = path.join(
      __dirname,
      "data",
      "words-db-backup-before-import.json"
    );

    fs.writeFileSync(backupPath, JSON.stringify(existing, null, 2), "utf8");
    console.log("Database backup created:", backupPath);

    // Update existing words and insert missing words
    const operations = words.map(item => ({
      updateOne: {
        filter: { word: item.word },
        update: {
          $set: {
            wordNumber: item.wordNumber,
            lessonNumber: item.lessonNumber,
            dayNumber: item.dayNumber,
            word: item.word,
            banglaMeaning: item.banglaMeaning,
            englishMeaning: item.englishMeaning,
            pronunciation: item.pronunciation,
            partOfSpeech: item.partOfSpeech,
            exampleSentence: item.exampleSentence,
            exampleTranslation: item.exampleTranslation,
            mnemonic: item.mnemonic,
            synonyms: item.synonyms || [],
            antonyms: item.antonyms || []
          }
        },
        upsert: true
      }
    }));

    const result = await Word.bulkWrite(operations, { ordered: true });

    console.log("\nImport completed!");
    console.log("Matched:", result.matchedCount);
    console.log("Modified:", result.modifiedCount);
    console.log("Inserted:", result.upsertedCount);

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

    console.log("\nDay-wise word count:");
    console.table(summary.map(item => ({
      lesson: item._id.lesson,
      day: item._id.day,
      words: item.count
    })));

  } catch (error) {
    console.error("Import failed:", error);
  } finally {
    await mongoose.disconnect();
  }
}

importWords();