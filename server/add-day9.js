const fs = require("fs");
const path = "./data/english-janala-words.json";
const data = JSON.parse(fs.readFileSync(path, "utf8"));

const newWords = [
  ["Accurate","নির্ভুল","Correct and free from mistakes.","/ˈækjərət/","Adjective","Please provide accurate information.","দয়া করে নির্ভুল তথ্য দাও।","Accurate means completely correct.",["Correct","Precise"],["Incorrect","Inaccurate"]],
  ["Challenge","চ্যালেঞ্জ","A difficult task or situation that requires effort.","/ˈtʃælɪndʒ/","Noun","Learning a new language is a challenge.","নতুন ভাষা শেখা একটি চ্যালেঞ্জ।","A challenge is something difficult that tests your ability.",["Difficulty","Test"],["Ease","Comfort"]],
  ["Describe","বর্ণনা করা","To say or write what someone or something is like.","/dɪˈskraɪb/","Verb","Can you describe your hometown?","তুমি কি তোমার নিজ শহরের বর্ণনা দিতে পারো?","Describe means explaining how something looks or feels.",["Explain","Portray"],["Conceal","Hide"]],
  ["Establish","প্রতিষ্ঠা করা","To create or set up something that will last.","/ɪˈstæblɪʃ/","Verb","They want to establish a new company.","তারা একটি নতুন কোম্পানি প্রতিষ্ঠা করতে চায়।","Establish means setting something up.",["Create","Found"],["Destroy","Close"]],
  ["Feature","বৈশিষ্ট্য","A particular quality or important part of something.","/ˈfiːtʃər/","Noun","This phone has an interesting feature.","এই ফোনে একটি আকর্ষণীয় বৈশিষ্ট্য রয়েছে।","A feature is a special or noticeable quality.",["Characteristic","Quality"],["Defect","Flaw"]],
  ["Goal","লক্ষ্য","Something that a person wants to achieve.","/ɡəʊl/","Noun","My goal is to become a skilled developer.","আমার লক্ষ্য একজন দক্ষ ডেভেলপার হওয়া।","A goal is something you work to achieve.",["Aim","Objective"],["Failure","Setback"]],
  ["Influence","প্রভাবিত করা","To affect the way someone or something develops or behaves.","/ˈɪnfluəns/","Verb","Friends can influence our decisions.","বন্ধুরা আমাদের সিদ্ধান্তকে প্রভাবিত করতে পারে।","Influence means having an effect on someone or something.",["Affect","Shape"],["Prevent","Resist"]],
  ["Limit","সীমাবদ্ধ করা","To control or reduce the size, amount, or extent of something.","/ˈlɪmɪt/","Verb","Try to limit your screen time.","তোমার স্ক্রিন টাইম সীমিত করার চেষ্টা করো।","Limit means keeping something within a boundary.",["Restrict","Control"],["Allow","Expand"]],
  ["Perform","সম্পাদন করা","To do an action, task, or activity.","/pərˈfɔːrm/","Verb","The students will perform a short play.","শিক্ষার্থীরা একটি ছোট নাটক পরিবেশন করবে।","Perform means carrying out an action.",["Execute","Carry out"],["Neglect","Avoid"]],
  ["Respond","সাড়া দেওয়া","To say or do something as a reaction to something.","/rɪˈspɒnd/","Verb","Please respond to my email.","দয়া করে আমার ইমেইলের উত্তর দাও।","Respond means reacting or replying.",["Reply","Answer"],["Ignore","Disregard"]]
];

const existing = new Set(data.map(x => x.word.toLowerCase()));
const duplicates = newWords.filter(w => existing.has(w[0].toLowerCase()));

if (duplicates.length) {
  throw new Error("Duplicate words found: " + duplicates.map(w => w[0]).join(", "));
}

const additions = newWords.map((w, i) => ({
  wordNumber: 81 + i,
  lessonNumber: 1,
  dayNumber: 9,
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

console.log("Day 9 added successfully!");
console.log("Total words:", allWords.length);
console.log("Day 9:", additions.map(w => w.word).join(", "));