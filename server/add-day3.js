const fs = require("fs");

const path = "./data/english-janala-words.json";
const data = JSON.parse(fs.readFileSync(path, "utf8"));

if (!Array.isArray(data)) throw new Error("JSON must be an array");

const newWords = [
  ["Build","নির্মাণ করা","To make or construct something.","/bɪld/","Verb","They want to build a new house.","তারা একটি নতুন বাড়ি নির্মাণ করতে চায়।","Build means to make something step by step.",["Construct","Create"],["Destroy","Demolish"]],
  ["Change","পরিবর্তন করা","To make or become different.","/tʃeɪndʒ/","Verb","You should change your daily routine.","তোমার দৈনন্দিন রুটিন পরিবর্তন করা উচিত।","Change means making something different.",["Alter","Modify"],["Keep","Maintain"]],
  ["Create","তৈরি করা","To make something new.","/kriˈeɪt/","Verb","She wants to create a useful website.","সে একটি উপকারী ওয়েবসাইট তৈরি করতে চায়।","Create means bringing something new into existence.",["Make","Produce"],["Destroy","Remove"]],
  ["Discover","আবিষ্কার করা","To find something for the first time.","/dɪˈskʌvər/","Verb","Scientists discover new things every year.","বিজ্ঞানীরা প্রতি বছর নতুন জিনিস আবিষ্কার করেন।","Discover means finding something previously unknown.",["Find","Uncover"],["Miss","Overlook"]],
  ["Explain","ব্যাখ্যা করা","To make something clear or easy to understand.","/ɪkˈspleɪn/","Verb","The teacher will explain the lesson.","শিক্ষক পাঠটি ব্যাখ্যা করবেন।","Explain means making an idea clear.",["Clarify","Describe"],["Confuse","Obscure"]],
  ["Follow","অনুসরণ করা","To go after someone or act according to instructions.","/ˈfɒləʊ/","Verb","Please follow the instructions carefully.","দয়া করে নির্দেশনাগুলো মনোযোগ দিয়ে অনুসরণ করো।","Follow means going after or obeying something.",["Obey","Pursue"],["Lead","Disobey"]],
  ["Improve","উন্নতি করা","To make something better.","/ɪmˈpruːv/","Verb","Reading books can improve your vocabulary.","বই পড়া তোমার শব্দভান্ডারের উন্নতি করতে পারে।","Improve means making something better.",["Enhance","Develop"],["Worsen","Damage"]],
  ["Prepare","প্রস্তুত করা","To make something or someone ready.","/prɪˈpeər/","Verb","I prepare my lessons every evening.","আমি প্রতি সন্ধ্যায় আমার পড়া প্রস্তুত করি।","Prepare means getting ready for something.",["Arrange","Organize"],["Neglect","Disregard"]],
  ["Protect","রক্ষা করা","To keep someone or something safe from harm.","/prəˈtekt/","Verb","We should protect the environment.","আমাদের পরিবেশ রক্ষা করা উচিত।","Protect means keeping something safe.",["Defend","Guard"],["Harm","Attack"]],
  ["Share","ভাগ করে নেওয়া","To give part of something to others or use it together.","/ʃeər/","Verb","She likes to share her knowledge with others.","সে অন্যদের সঙ্গে তার জ্ঞান ভাগ করে নিতে পছন্দ করে।","Share means giving others a part of what you have.",["Divide","Distribute"],["Keep","Withhold"]]
];

const existing = new Set(data.map(x => x.word.toLowerCase()));
const duplicates = newWords.filter(w => existing.has(w[0].toLowerCase()));

if (duplicates.length) {
  throw new Error("Duplicate words found: " + duplicates.map(w => w[0]).join(", "));
}

const additions = newWords.map((w, i) => ({
  wordNumber: 21 + i,
  lessonNumber: 1,
  dayNumber: 3,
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

console.log("Day 3 added successfully!");
console.log("Total words:", allWords.length);
console.log("Day 3 words:", additions.map(w => w.word).join(", "));