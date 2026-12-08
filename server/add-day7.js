const fs = require("fs");
const path = "./data/english-janala-words.json";
const data = JSON.parse(fs.readFileSync(path, "utf8"));

const newWords = [
  ["Acceptable","গ্রহণযোগ্য","Good enough or satisfactory.","/əkˈseptəbəl/","Adjective","Your answer is acceptable.","তোমার উত্তরটি গ্রহণযোগ্য।","Acceptable means good enough.",["Satisfactory","Suitable"],["Unacceptable","Unsuitable"]],
  ["Benefit","উপকার","An advantage or helpful result.","/ˈbenɪfɪt/","Noun","Regular exercise has many benefits.","নিয়মিত ব্যায়ামের অনেক উপকারিতা রয়েছে।","Benefit means something helpful or useful.",["Advantage","Gain"],["Disadvantage","Harm"]],
  ["Concern","উদ্বেগ","A feeling of worry about something.","/kənˈsɜːrn/","Noun","Her health is a major concern for her family.","তার স্বাস্থ্য তার পরিবারের জন্য একটি বড় উদ্বেগের বিষয়।","Concern means worry about something important.",["Worry","Anxiety"],["Confidence","Calm"]],
  ["Determine","নির্ধারণ করা","To decide or discover something exactly.","/dɪˈtɜːrmɪn/","Verb","We need to determine the cause of the problem.","আমাদের সমস্যার কারণ নির্ধারণ করতে হবে।","Determine means finding or deciding something.",["Decide","Establish"],["Hesitate","Waver"]],
  ["Essential","অপরিহার্য","Completely necessary or very important.","/ɪˈsenʃəl/","Adjective","Water is essential for life.","জীবনের জন্য পানি অপরিহার্য।","Essential means absolutely necessary.",["Necessary","Vital"],["Unnecessary","Optional"]],
  ["Familiar","পরিচিত","Known or recognized from previous experience.","/fəˈmɪliər/","Adjective","This place looks familiar to me.","এই জায়গাটি আমার পরিচিত মনে হচ্ছে।","Familiar means something you already know.",["Known","Recognizable"],["Unfamiliar","Unknown"]],
  ["Generous","উদার","Willing to give or share more than expected.","/ˈdʒenərəs/","Adjective","He is generous to everyone.","সে সবার প্রতি উদার।","Generous means willing to give freely.",["Kind","Giving"],["Selfish","Stingy"]],
  ["Handle","সামলানো","To deal with or control a situation or task.","/ˈhændəl/","Verb","She can handle difficult situations calmly.","সে কঠিন পরিস্থিতি শান্তভাবে সামলাতে পারে।","Handle means dealing with something successfully.",["Manage","Deal with"],["Mismanage","Neglect"]],
  ["Increase","বৃদ্ধি করা","To become or make something greater in amount or size.","/ɪnˈkriːs/","Verb","We need to increase our knowledge.","আমাদের জ্ঞান বৃদ্ধি করতে হবে।","Increase means making something bigger or greater.",["Grow","Expand"],["Decrease","Reduce"]],
  ["Maintain","বজায় রাখা","To keep something in good condition or at the same level.","/meɪnˈteɪn/","Verb","It is important to maintain good health.","সুস্বাস্থ্য বজায় রাখা গুরুত্বপূর্ণ।","Maintain means keeping something as it is.",["Preserve","Sustain"],["Neglect","Abandon"]]
];

const existing = new Set(data.map(x => x.word.toLowerCase()));
const duplicates = newWords.filter(w => existing.has(w[0].toLowerCase()));

if (duplicates.length) {
  throw new Error("Duplicate words found: " + duplicates.map(w => w[0]).join(", "));
}

const additions = newWords.map((w, i) => ({
  wordNumber: 61 + i,
  lessonNumber: 1,
  dayNumber: 7,
  word: w[0],
  banglaMeaning: w[1],
  englishMeaning: w[2],
  pronunciation: w[3],
  partOfSpeech: w[4],
  exampleSentence: w[5],
  exampleTranslation: w[6],
  mnemonic: w[7],
  synonyms: w[8],
  antonyms: w[9]
}));

const allWords = [...data, ...additions];
fs.writeFileSync(path, JSON.stringify(allWords, null, 2), "utf8");

console.log("Day 7 added successfully!");
console.log("Total words:", allWords.length);
console.log("Day 7:", additions.map(w => w.word).join(", "));