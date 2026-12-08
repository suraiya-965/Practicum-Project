const mongoose = require("mongoose");
const fs = require("fs");
const Word = require("./models/Word");

async function dryRun() {
  try {
    const filePath = "./data/english-janala-words.json";
    const words = JSON.parse(fs.readFileSync(filePath, "utf8"));

    await mongoose.connect("mongodb://127.0.0.1:27017/english_janala");

    const existing = await Word.find().lean();
    const existingNames = new Set(existing.map(item => item.word));

    const matched = words.filter(item => existingNames.has(item.word));
    const newWords = words.filter(item => !existingNames.has(item.word));

    console.log("JSON total:", words.length);
    console.log("Existing database words:", existing.length);
    console.log("Words to update:", matched.length);
    console.log("Words to insert:", newWords.length);

    console.log("\nExisting words matched:");
    console.log(matched.map(item => item.word).join(", "));

    console.log("\nFirst 10 new words:");
    console.log(newWords.slice(0, 10).map(item => item.word).join(", "));

    console.log("\nDry run completed. Database was not changed.");
  } catch (error) {
    console.error(error);
  } finally {
    await mongoose.disconnect();
  }
}

dryRun();