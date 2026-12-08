const fs = require("fs");
const path = "./data/english-janala-words.json";
const data = JSON.parse(fs.readFileSync(path, "utf8"));

const newWords = [
  ["Answer","উত্তর দেওয়া","To say or write something in response to a question.","/ˈɑːnsər/","Verb","Please answer my question.","দয়া করে আমার প্রশ্নের উত্তর দাও।","Answer means responding to a question.",["Reply","Respond"],["Ask","Question"]],
  ["Balance","ভারসাম্য","A state in which different things are equal or properly arranged.","/ˈbæləns/","Noun","She tries to maintain a balance between work and study.","সে কাজ ও পড়াশোনার মধ্যে ভারসাম্য বজায় রাখার চেষ্টা করে।","Balance means keeping things in the right proportion.",["Stability","Equilibrium"],["Imbalance","Instability"]],
  ["Compare","তুলনা করা","To examine two or more things to find similarities and differences.","/kəmˈpeər/","Verb","We compare the prices before buying anything.","কিছু কেনার আগে আমরা দাম তুলনা করি।","Compare means looking at similarities and differences.",["Contrast","Evaluate"],["Ignore","Separate"]],
  ["Develop","বিকাশ করা","To grow or make something better or more advanced.","/dɪˈveləp/","Verb","She wants to develop her communication skills.","সে তার যোগাযোগের দক্ষতা বিকাশ করতে চায়।","Develop means to grow or improve.",["Improve","Expand"],["Decline","Reduce"]],
  ["Effort","প্রচেষ্টা","The physical or mental energy used to do something.","/ˈefərt/","Noun","Success requires time and effort.","সাফল্যের জন্য সময় ও প্রচেষ্টা প্রয়োজন।","Effort means trying hard to achieve something.",["Attempt","Endeavor"],["Laziness","Inaction"]],
  ["Gather","জড়ো করা","To bring people or things together.","/ˈɡæðər/","Verb","We gather information before starting the project.","প্রকল্প শুরু করার আগে আমরা তথ্য সংগ্রহ করি।","Gather means bringing things together.",["Collect","Assemble"],["Scatter","Disperse"]],
  ["Manage","পরিচালনা করা","To control or organize something successfully.","/ˈmænɪdʒ/","Verb","She can manage her time effectively.","সে কার্যকরভাবে তার সময় পরিচালনা করতে পারে।","Manage means handling something successfully.",["Handle","Control"],["Mismanage","Neglect"]],
  ["Notice","লক্ষ্য করা","To become aware of something by seeing or hearing it.","/ˈnəʊtɪs/","Verb","Did you notice the small mistake?","তুমি কি ছোট ভুলটি লক্ষ্য করেছ?","Notice means becoming aware of something.",["Observe","Detect"],["Overlook","Miss"]],
  ["Require","প্রয়োজন হওয়া","To need something or make something necessary.","/rɪˈkwaɪər/","Verb","This job requires good communication skills.","এই কাজের জন্য ভালো যোগাযোগ দক্ষতা প্রয়োজন।","Require means to need something.",["Need","Demand"],["Offer","Provide"]],
  ["Support","সহায়তা করা","To help or encourage someone or something.","/səˈpɔːrt/","Verb","My family always supports my decisions.","আমার পরিবার সবসময় আমার সিদ্ধান্তগুলোতে সহায়তা করে।","Support means helping someone.",["Assist","Help"],["Oppose","Hinder"]]
];

const existing = new Set(data.map(x => x.word.toLowerCase()));
const duplicates = newWords.filter(w => existing.has(w[0].toLowerCase()));

if (duplicates.length) {
  throw new Error("Duplicate words found: " + duplicates.map(w => w[0]).join(", "));
}

const additions = newWords.map((w, i) => ({
  wordNumber: 31 + i,
  lessonNumber: 1,
  dayNumber: 4,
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

console.log("Day 4 added successfully!");
console.log("Total words:", allWords.length);
console.log("Day 4:", additions.map(w => w.word).join(", "));