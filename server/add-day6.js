const fs = require("fs");
const path = "./data/english-janala-words.json";
const data = JSON.parse(fs.readFileSync(path, "utf8"));

const newWords = [
  ["Arrange","সাজানো","To put things in a particular order or position.","/əˈreɪndʒ/","Verb","Please arrange the books on the shelf.","দয়া করে বইগুলো তাকের ওপর সাজিয়ে রাখো।","Arrange means putting things in order.",["Organize","Set up"],["Disorder","Scatter"]],
  ["Careful","সতর্ক","Giving attention to avoid mistakes or danger.","/ˈkeərfəl/","Adjective","Be careful when crossing the road.","রাস্তা পার হওয়ার সময় সতর্ক থাকো।","Careful means paying attention to avoid danger.",["Cautious","Attentive"],["Careless","Reckless"]],
  ["Deliver","পৌঁছে দেওয়া","To take something to a person or place.","/dɪˈlɪvər/","Verb","The company will deliver the package tomorrow.","কোম্পানিটি আগামীকাল পার্সেলটি পৌঁছে দেবে।","Deliver means taking something to its destination.",["Transport","Bring"],["Collect","Receive"]],
  ["Encourage","উৎসাহিত করা","To give someone support or confidence to do something.","/ɪnˈkɜːrɪdʒ/","Verb","My teacher encourages me to speak English.","আমার শিক্ষক আমাকে ইংরেজিতে কথা বলতে উৎসাহিত করেন।","Encourage means giving someone confidence.",["Motivate","Inspire"],["Discourage","Dissuade"]],
  ["Foreign","বিদেশি","Belonging to or coming from another country.","/ˈfɒrən/","Adjective","She wants to learn a foreign language.","সে একটি বিদেশি ভাষা শিখতে চায়।","Foreign means coming from another country.",["Overseas","International"],["Domestic","Local"]],
  ["Guess","অনুমান করা","To give an answer without being certain.","/ɡes/","Verb","Can you guess the correct answer?","তুমি কি সঠিক উত্তরটি অনুমান করতে পারো?","Guess means answering without knowing for sure.",["Estimate","Suppose"],["Know","Determine"]],
  ["Hesitate","দ্বিধা করা","To pause before doing or saying something because of uncertainty.","/ˈhezɪteɪt/","Verb","Do not hesitate to ask questions.","প্রশ্ন করতে দ্বিধা কোরো না।","Hesitate means being unsure before acting.",["Pause","Waver"],["Proceed","Continue"]],
  ["Identify","শনাক্ত করা","To recognize or establish who or what someone or something is.","/aɪˈdentɪfaɪ/","Verb","Can you identify this plant?","তুমি কি এই গাছটি শনাক্ত করতে পারো?","Identify means recognizing what something is.",["Recognize","Detect"],["Misidentify","Confuse"]],
  ["Mention","উল্লেখ করা","To speak or write about something briefly.","/ˈmenʃən/","Verb","He did not mention the meeting.","সে সভাটির কথা উল্লেখ করেনি।","Mention means referring to something briefly.",["Refer to","Note"],["Omit","Conceal"]],
  ["Suggest","পরামর্শ দেওয়া","To offer an idea or plan for someone to consider.","/səˈdʒest/","Verb","I suggest taking a short break.","আমি অল্প সময়ের জন্য বিরতি নেওয়ার পরামর্শ দিচ্ছি।","Suggest means offering an idea.",["Recommend","Propose"],["Oppose","Reject"]]
];

const existing = new Set(data.map(x => x.word.toLowerCase()));
const duplicates = newWords.filter(w => existing.has(w[0].toLowerCase()));

if (duplicates.length) {
  throw new Error("Duplicate words found: " + duplicates.map(w => w[0]).join(", "));
}

const additions = newWords.map((w, i) => ({
  wordNumber: 51 + i,
  lessonNumber: 1,
  dayNumber: 6,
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

console.log("Day 6 added successfully!");
console.log("Total words:", allWords.length);
console.log("Day 6:", additions.map(w => w.word).join(", "));