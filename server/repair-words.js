const fs = require("fs");

const path = "./data/english-janala-words.json";
const backup = "./data/english-janala-words-backup.json";

const raw = JSON.parse(fs.readFileSync(backup, "utf8"));
const day2 = raw.slice(1);

const day1 = [
  ["Abandon","পরিত্যাগ করা","To leave someone or something behind.","/əˈbændən/","Verb","He had to abandon his plan.","তাকে তার পরিকল্পনা ছেড়ে দিতে হয়েছিল।","Abandon means to leave something behind.",["Leave","Desert"],["Keep","Retain"]],
  ["Ability","সক্ষমতা","The power or skill to do something.","/əˈbɪləti/","Noun","She has the ability to solve problems.","তার সমস্যা সমাধানের সক্ষমতা আছে।","Ability means having the skill to do something.",["Skill","Capability"],["Inability","Weakness"]],
  ["Accept","গ্রহণ করা","To agree to receive something.","/əkˈsept/","Verb","She accepted the invitation.","সে আমন্ত্রণটি গ্রহণ করেছিল।","Accept means to say yes to something.",["Receive","Approve"],["Reject","Refuse"]],
  ["Achieve","অর্জন করা","To successfully reach a goal.","/əˈtʃiːv/","Verb","You can achieve your goals through hard work.","কঠোর পরিশ্রমের মাধ্যমে তুমি তোমার লক্ষ্য অর্জন করতে পারো।","Achieve means to reach a goal.",["Accomplish","Attain"],["Fail","Lose"]],
  ["Active","সক্রিয়","Doing things regularly or being energetic.","/ˈæktɪv/","Adjective","He is an active member of the club.","সে ক্লাবের একজন সক্রিয় সদস্য।","Active means doing something, not sitting idle.",["Energetic","Dynamic"],["Inactive","Passive"]],
  ["Advice","পরামর্শ","A suggestion about what someone should do.","/ədˈvaɪs/","Noun","My teacher gave me useful advice.","আমার শিক্ষক আমাকে উপকারী পরামর্শ দিয়েছেন।","Advice is a helpful suggestion.",["Guidance","Suggestion"],[]],
  ["Afraid","ভীত","Feeling fear or worry.","/əˈfreɪd/","Adjective","The child is afraid of the dark.","শিশুটি অন্ধকারকে ভয় পায়।","Afraid means feeling scared.",["Scared","Frightened"],["Brave","Fearless"]],
  ["Agree","একমত হওয়া","To have the same opinion as someone.","/əˈɡriː/","Verb","I agree with your opinion.","আমি তোমার মতামতের সঙ্গে একমত।","Agree means to share the same opinion.",["Accept","Consent"],["Disagree","Object"]],
  ["Allow","অনুমতি দেওয়া","To let someone do something.","/əˈlaʊ/","Verb","My parents allow me to travel.","আমার বাবা-মা আমাকে ভ্রমণের অনুমতি দেন।","Allow means to give permission.",["Permit","Let"],["Forbid","Prohibit"]],
  ["Amazing","বিস্ময়কর","Causing great surprise or admiration.","/əˈmeɪzɪŋ/","Adjective","She gave an amazing performance.","সে একটি অসাধারণ পরিবেশনা উপহার দিয়েছে।","Amazing means extremely impressive.",["Wonderful","Incredible"],["Ordinary","Unimpressive"]]
].map((w, i) => ({
  wordNumber: i + 1,
  lessonNumber: 1,
  dayNumber: 1,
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

const repairedDay2 = day2.map((w, i) => ({
  ...w,
  wordNumber: i + 11,
  lessonNumber: 1,
  dayNumber: 2
}));

const allWords = [...day1, ...repairedDay2];

fs.writeFileSync(path, JSON.stringify(allWords, null, 2), "utf8");

console.log("Repair completed.");
console.log("Total words:", allWords.length);
console.log("Day 1:", day1.length);
console.log("Day 2:", repairedDay2.length);