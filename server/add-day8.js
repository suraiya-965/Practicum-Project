const fs = require("fs");
const path = "./data/english-janala-words.json";
const data = JSON.parse(fs.readFileSync(path, "utf8"));

const newWords = [
  ["Acquire","অর্জন করা; অর্জন করে পাওয়া","To get or obtain something.","/əˈkwaɪər/","Verb","She wants to acquire new skills.","সে নতুন দক্ষতা অর্জন করতে চায়।","Acquire means to get or gain something.",["Obtain","Gain"],["Lose","Surrender"]],
  ["Bright","à¦‰à¦œà§à¦œà§à¦¬à¦²","Giving out or reflecting a lot of light; intelligent.","/braÉªt/","Adjective","The room looks bright in the morning.","à¦¸à¦•à¦¾à¦²à§‡ à¦˜à¦°à¦Ÿà¦¿ à¦‰à¦œà§à¦œà§à¦¬à¦² à¦¦à§‡à¦–à¦¾à¦¯à¦¼à¥¤","Bright can describe strong light or a clever person.",["Shining","Clever"],["Dark","Dull"]],
  ["Communicate","à¦¯à§‹à¦—à¦¾à¦¯à§‹à¦— à¦•à¦°à¦¾","To share information, thoughts, or feelings with others.","/kÉ™ËˆmjuËnÉªkeÉªt/","Verb","We communicate through messages and calls.","à¦†à¦®à¦°à¦¾ à¦¬à¦¾à¦°à§à¦¤à¦¾ à¦“ à¦«à§‹à¦¨ à¦•à¦²à§‡à¦° à¦®à¦¾à¦§à§à¦¯à¦®à§‡ à¦¯à§‹à¦—à¦¾à¦¯à§‹à¦— à¦•à¦°à¦¿à¥¤","Communicate means sharing information with someone.",["Connect","Express"],["Conceal","Hide"]],
  ["Demand","à¦¦à¦¾à¦¬à¦¿ à¦•à¦°à¦¾","To ask for something firmly or forcefully.","/dÉªËˆmÃ¦nd/","Verb","Customers demand better service.","à¦—à§à¦°à¦¾à¦¹à¦•à§‡à¦°à¦¾ à¦†à¦°à¦“ à¦­à¦¾à¦²à§‹ à¦¸à§‡à¦¬à¦¾ à¦¦à¦¾à¦¬à¦¿ à¦•à¦°à§‡à¦¨à¥¤","Demand means asking strongly for something.",["Request","Require"],["Offer","Supply"]],
  ["Effective","à¦•à¦¾à¦°à§à¦¯à¦•à¦°","Producing the result that is wanted or intended.","/ÉªËˆfektÉªv/","Adjective","This is an effective way to learn new words.","à¦¨à¦¤à§à¦¨ à¦¶à¦¬à§à¦¦ à¦¶à§‡à¦–à¦¾à¦° à¦à¦Ÿà¦¿ à¦à¦•à¦Ÿà¦¿ à¦•à¦¾à¦°à§à¦¯à¦•à¦° à¦‰à¦ªà¦¾à¦¯à¦¼à¥¤","Effective means producing the desired result.",["Useful","Successful"],["Ineffective","Useless"]],
  ["Flexible","à¦¨à¦®à¦¨à§€à¦¯à¦¼","Able to change or adapt easily.","/ËˆfleksÉ™bÉ™l/","Adjective","A flexible schedule helps busy students.","à¦à¦•à¦Ÿà¦¿ à¦¨à¦®à¦¨à§€à¦¯à¦¼ à¦¸à¦®à¦¯à¦¼à¦¸à§‚à¦šà¦¿ à¦¬à§à¦¯à¦¸à§à¦¤ à¦¶à¦¿à¦•à§à¦·à¦¾à¦°à§à¦¥à§€à¦¦à§‡à¦° à¦¸à¦¾à¦¹à¦¾à¦¯à§à¦¯ à¦•à¦°à§‡à¥¤","Flexible means able to adjust to changes.",["Adaptable","Adjustable"],["Rigid","Inflexible"]],
  ["Generate","à¦‰à§Žà¦ªà¦¨à§à¦¨ à¦•à¦°à¦¾","To produce or create something.","/ËˆdÊ’enÉ™reÉªt/","Verb","Solar panels generate electricity.","à¦¸à§Œà¦° à¦ªà§à¦¯à¦¾à¦¨à§‡à¦² à¦¬à¦¿à¦¦à§à¦¯à§à§Ž à¦‰à§Žà¦ªà¦¨à§à¦¨ à¦•à¦°à§‡à¥¤","Generate means producing something.",["Produce","Create"],["Destroy","Consume"]],
  ["Independent","à¦¸à§à¦¬à¦¾à¦§à§€à¦¨","Not controlled or supported by another person or thing.","/ËŒÉªndÉªËˆpendÉ™nt/","Adjective","She wants to become financially independent.","à¦¸à§‡ à¦†à¦°à§à¦¥à¦¿à¦•à¦­à¦¾à¦¬à§‡ à¦¸à§à¦¬à¦¾à¦§à§€à¦¨ à¦¹à¦¤à§‡ à¦šà¦¾à¦¯à¦¼à¥¤","Independent means able to act or decide on your own.",["Self-reliant","Autonomous"],["Dependent","Controlled"]],
  ["Knowledge","à¦œà§à¦žà¦¾à¦¨","Information and understanding gained through learning or experience.","/ËˆnÉ’lÉªdÊ’/","Noun","Reading increases our knowledge.","à¦¬à¦‡ à¦ªà¦¡à¦¼à¦¾ à¦†à¦®à¦¾à¦¦à§‡à¦° à¦œà§à¦žà¦¾à¦¨ à¦¬à§ƒà¦¦à§à¦§à¦¿ à¦•à¦°à§‡à¥¤","Knowledge means what you know and understand.",["Understanding","Wisdom"],["Ignorance","Unawareness"]],
  ["Opportunity","à¦¸à§à¦¯à§‹à¦—","A situation in which it is possible to do something.","/ËŒÉ’pÉ™ËˆtjuËnÉ™ti/","Noun","This internship is a great opportunity to learn.","à¦à¦‡ à¦‡à¦¨à§à¦Ÿà¦¾à¦°à§à¦¨à¦¶à¦¿à¦ªà¦Ÿà¦¿ à¦¶à§‡à¦–à¦¾à¦° à¦à¦•à¦Ÿà¦¿ à¦¦à¦¾à¦°à§à¦£ à¦¸à§à¦¯à§‹à¦—à¥¤","Opportunity means a chance to do something.",["Chance","Possibility"],["Obstacle","Disadvantage"]]
];

const existing = new Set(data.map(x => x.word.toLowerCase()));
const duplicates = newWords.filter(w => existing.has(w[0].toLowerCase()));

if (duplicates.length) {
  throw new Error("Duplicate words found: " + duplicates.map(w => w[0]).join(", "));
}

const additions = newWords.map((w, i) => ({
  wordNumber: 71 + i,
  lessonNumber: 1,
  dayNumber: 8,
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

console.log("Day 8 added successfully!");
console.log("Total words:", allWords.length);
console.log("Day 8:", additions.map(w => w.word).join(", "));
