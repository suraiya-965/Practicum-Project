const fs = require("fs");
const path = "./data/english-janala-words.json";
const data = JSON.parse(fs.readFileSync(path, "utf8"));

const newWords = [
  ["Avoid","এড়িয়ে চলা","To keep away from something or someone.","/əˈvɔɪd/","Verb","You should avoid eating too much junk food.","তোমার অতিরিক্ত জাঙ্ক ফুড খাওয়া এড়িয়ে চলা উচিত।","Avoid means staying away from something.",["Prevent","Escape"],["Face","Confront"]],
  ["Believe","বিশ্বাস করা","To accept that something is true.","/bɪˈliːv/","Verb","I believe in your abilities.","আমি তোমার সক্ষমতায় বিশ্বাস করি।","Believe means accepting something as true.",["Trust","Accept"],["Doubt","Disbelieve"]],
  ["Choose","নির্বাচন করা","To decide which person or thing you want.","/tʃuːz/","Verb","You can choose any book from the shelf.","তুমি তাক থেকে যেকোনো একটি বই বেছে নিতে পারো।","Choose means selecting one option.",["Select","Pick"],["Reject","Refuse"]],
  ["Depend","নির্ভর করা","To need or rely on someone or something.","/dɪˈpend/","Verb","Children often depend on their parents.","শিশুরা প্রায়ই তাদের বাবা-মায়ের ওপর নির্ভর করে।","Depend means relying on someone or something.",["Rely","Count on"],["Manage alone","Be independent"]],
  ["Expect","আশা করা","To think that something will happen.","/ɪkˈspekt/","Verb","We expect good results from our hard work.","আমরা আমাদের কঠোর পরিশ্রমের ভালো ফল আশা করি।","Expect means thinking something is likely to happen.",["Anticipate","Await"],["Doubt","Disbelieve"]],
  ["Finish","শেষ করা","To complete something.","/ˈfɪnɪʃ/","Verb","I need to finish my assignment today.","আমাকে আজ আমার অ্যাসাইনমেন্ট শেষ করতে হবে।","Finish means completing a task.",["Complete","End"],["Begin","Start"]],
  ["Grow","বেড়ে ওঠা","To increase in size or develop.","/ɡrəʊ/","Verb","Plants grow well in sunlight.","গাছপালা সূর্যের আলোতে ভালোভাবে বেড়ে ওঠে।","Grow means to become bigger or develop.",["Develop","Increase"],["Shrink","Decrease"]],
  ["Hope","আশা করা","To want something to happen and believe it may happen.","/həʊp/","Verb","I hope you achieve your goals.","আমি আশা করি তুমি তোমার লক্ষ্য অর্জন করবে।","Hope means expecting something good to happen.",["Wish","Expect"],["Despair","Doubt"]],
  ["Include","অন্তর্ভুক্ত করা","To contain something as part of a whole.","/ɪnˈkluːd/","Verb","The price includes breakfast.","দামের মধ্যে সকালের নাশতা অন্তর্ভুক্ত রয়েছে।","Include means making something part of a group or whole.",["Contain","Involve"],["Exclude","Omit"]],
  ["Learn","শেখা","To gain knowledge or skill through study or experience.","/lɜːrn/","Verb","We learn new things every day.","আমরা প্রতিদিন নতুন কিছু শিখি।","Learn means gaining knowledge or a skill.",["Study","Understand"],["Forget","Ignore"]]
];

const existing = new Set(data.map(x => x.word.toLowerCase()));
const duplicates = newWords.filter(w => existing.has(w[0].toLowerCase()));

if (duplicates.length) {
  throw new Error("Duplicate words found: " + duplicates.map(w => w[0]).join(", "));
}

const additions = newWords.map((w, i) => ({
  wordNumber: 41 + i,
  lessonNumber: 1,
  dayNumber: 5,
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

console.log("Day 5 added successfully!");
console.log("Total words:", allWords.length);
console.log("Day 5:", additions.map(w => w.word).join(", "));