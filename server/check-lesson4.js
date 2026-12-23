const fs = require("fs");

const oldWords = JSON.parse(
  fs.readFileSync("./data/english-janala-words.json", "utf8")
);

const newWords = JSON.parse(
  fs.readFileSync("./data/lesson-4-words-corrected.json", "utf8")
);

const oldSet = new Set(oldWords.map(w => w.word.toLowerCase().trim()));

const duplicates = newWords.filter(w =>
  oldSet.has(w.word.toLowerCase().trim())
);

console.log("Existing words:", oldWords.length);
console.log("Lesson 4 words:", newWords.length);
console.log("Duplicate words:", duplicates.length);
console.log("Word numbers:", newWords[0].wordNumber, "-", newWords.at(-1).wordNumber);

for (let day = 1; day <= 10; day++) {
  console.log(`Day ${day}:`, newWords.filter(w => w.dayNumber === day).length);
}

console.table(duplicates.map(w => ({ word: w.word })));
