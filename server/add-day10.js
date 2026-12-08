const fs = require("fs");
const path = "./data/english-janala-words.json";
const data = JSON.parse(fs.readFileSync(path, "utf8"));

const newWords = [
  ["Adapt","মানিয়ে নেওয়া","To change your behavior or ideas to suit a new situation.","/əˈdæpt/","Verb","Students must adapt to new learning methods.","শিক্ষার্থীদের নতুন শেখার পদ্ধতির সঙ্গে মানিয়ে নিতে হবে।","Adapt means changing to fit a new situation.",["Adjust","Accommodate"],["Resist","Maintain"]],
  ["Confirm","নিশ্চিত করা","To show or state that something is true or correct.","/kənˈfɜːrm/","Verb","Please confirm your appointment by email.","দয়া করে ইমেইলের মাধ্যমে তোমার অ্যাপয়েন্টমেন্ট নিশ্চিত করো।","Confirm means making something certain.",["Verify","Validate"],["Deny","Disprove"]],
  ["Expand","প্রসারিত করা","To become larger or make something larger.","/ɪkˈspænd/","Verb","The company plans to expand its business.","কোম্পানিটি তার ব্যবসা সম্প্রসারণের পরিকল্পনা করছে।","Expand means making something bigger.",["Enlarge","Extend"],["Reduce","Shrink"]],
  ["Observe","পর্যবেক্ষণ করা","To watch something carefully, especially to learn about it.","/əbˈzɜːrv/","Verb","Scientists observe the behavior of animals.","বিজ্ঞানীরা প্রাণীদের আচরণ পর্যবেক্ষণ করেন।","Observe means watching carefully.",["Watch","Monitor"],["Ignore","Overlook"]],
  ["Reduce","কমানো","To make something smaller or less in amount, size, or number.","/rɪˈduːs/","Verb","We should reduce plastic waste.","আমাদের প্লাস্টিক বর্জ্য কমানো উচিত।","Reduce means making something less.",["Decrease","Lower"],["Increase","Expand"]],
  ["Select","বাছাই করা","To choose someone or something from a group.","/sɪˈlekt/","Verb","You can select your favorite topic.","তুমি তোমার পছন্দের বিষয়টি বেছে নিতে পারো।","Select means choosing from several options.",["Choose","Pick"],["Reject","Exclude"]],
  ["Travel","ভ্রমণ করা","To go from one place to another, especially over a long distance.","/ˈtrævəl/","Verb","They love to travel during holidays.","তারা ছুটির সময় ভ্রমণ করতে ভালোবাসে।","Travel means going to different places.",["Journey","Tour"],["Stay","Remain"]],
  ["Value","মূল্য","The importance, usefulness, or worth of something.","/ˈvæljuː/","Noun","Education has great value in our lives.","আমাদের জীবনে শিক্ষার অনেক মূল্য রয়েছে।","Value means the worth or importance of something.",["Worth","Importance"],["Worthlessness","Insignificance"]],
  ["Warn","সতর্ক করা","To tell someone about a possible danger or problem.","/wɔːrn/","Verb","The teacher warned us about the difficult exam.","শিক্ষক আমাদের কঠিন পরীক্ষার বিষয়ে সতর্ক করেছিলেন।","Warn means telling someone about possible danger.",["Alert","Caution"],["Reassure","Encourage"]],
  ["Wonder","ভাবা; বিস্মিত হওয়া","To think about something with curiosity or surprise.","/ˈwʌndər/","Verb","I wonder why the sky looks so beautiful.","আমি ভাবছি আকাশ এত সুন্দর দেখাচ্ছে কেন।","Wonder means feeling curious about something.",["Question","Ponder"],["Know","Understand"]]
];

const existing = new Set(data.map(x => x.word.toLowerCase()));
const duplicates = newWords.filter(w => existing.has(w[0].toLowerCase()));

if (duplicates.length) {
  throw new Error("Duplicate words found: " + duplicates.map(w => w[0]).join(", "));
}

const additions = newWords.map((w, i) => ({
  wordNumber: 91 + i,
  lessonNumber: 1,
  dayNumber: 10,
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

console.log("Day 10 added successfully!");
console.log("Total words:", allWords.length);
console.log("Day 10:", additions.map(w => w.word).join(", "));