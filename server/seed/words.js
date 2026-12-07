const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

require("dotenv").config();

const connectDB = require("../config/db");
const Word = require("../models/Word");

const words = [
  {
    word: "Abandon",
    banglaMeaning: "পরিত্যাগ করা",
    englishMeaning: "To leave someone or something behind.",
    partOfSpeech: "Verb",
    pronunciation: "/əˈbændən/",
    exampleSentence: "He had to abandon his plan.",
    exampleTranslation: "তাকে তার পরিকল্পনা ছেড়ে দিতে হয়েছিল।",
    synonyms: ["Leave", "Desert"],
    antonyms: ["Keep", "Retain"],
    mnemonic: "Abandon means to leave something behind.",
    lessonNumber: 1,
    dayNumber: 1,
  },
  {
    word: "Ability",
    banglaMeaning: "সক্ষমতা",
    englishMeaning: "The power or skill to do something.",
    partOfSpeech: "Noun",
    pronunciation: "/əˈbɪləti/",
    exampleSentence: "She has the ability to solve problems.",
    exampleTranslation: "তার সমস্যা সমাধানের সক্ষমতা আছে।",
    synonyms: ["Skill", "Capability"],
    antonyms: ["Inability", "Weakness"],
    mnemonic: "Ability means having the skill to do something.",
    lessonNumber: 1,
    dayNumber: 1,
  },
  {
    word: "Accept",
    banglaMeaning: "গ্রহণ করা",
    englishMeaning: "To agree to receive something.",
    partOfSpeech: "Verb",
    pronunciation: "/əkˈsept/",
    exampleSentence: "She accepted the invitation.",
    exampleTranslation: "সে আমন্ত্রণটি গ্রহণ করেছিল।",
    synonyms: ["Receive", "Approve"],
    antonyms: ["Reject", "Refuse"],
    mnemonic: "Accept means to say yes to something.",
    lessonNumber: 1,
    dayNumber: 1,
  },
  {
    word: "Achieve",
    banglaMeaning: "অর্জন করা",
    englishMeaning: "To successfully reach a goal.",
    partOfSpeech: "Verb",
    pronunciation: "/əˈtʃiːv/",
    exampleSentence: "You can achieve your goals through hard work.",
    exampleTranslation: "কঠোর পরিশ্রমের মাধ্যমে তুমি তোমার লক্ষ্য অর্জন করতে পারো।",
    synonyms: ["Accomplish", "Attain"],
    antonyms: ["Fail", "Lose"],
    mnemonic: "Achieve means to reach a goal.",
    lessonNumber: 1,
    dayNumber: 1,
  },
  {
    word: "Active",
    banglaMeaning: "সক্রিয়",
    englishMeaning: "Doing things regularly or being energetic.",
    partOfSpeech: "Adjective",
    pronunciation: "/ˈæktɪv/",
    exampleSentence: "He is an active member of the club.",
    exampleTranslation: "সে ক্লাবের একজন সক্রিয় সদস্য।",
    synonyms: ["Energetic", "Dynamic"],
    antonyms: ["Inactive", "Passive"],
    mnemonic: "Active means doing something, not sitting idle.",
    lessonNumber: 1,
    dayNumber: 1,
  },
  {
    word: "Advice",
    banglaMeaning: "পরামর্শ",
    englishMeaning: "A suggestion about what someone should do.",
    partOfSpeech: "Noun",
    pronunciation: "/ədˈvaɪs/",
    exampleSentence: "My teacher gave me useful advice.",
    exampleTranslation: "আমার শিক্ষক আমাকে উপকারী পরামর্শ দিয়েছেন।",
    synonyms: ["Guidance", "Suggestion"],
    antonyms: [],
    mnemonic: "Advice is a helpful suggestion.",
    lessonNumber: 1,
    dayNumber: 1,
  },
  {
    word: "Afraid",
    banglaMeaning: "ভীত",
    englishMeaning: "Feeling fear or worry.",
    partOfSpeech: "Adjective",
    pronunciation: "/əˈfreɪd/",
    exampleSentence: "The child is afraid of the dark.",
    exampleTranslation: "শিশুটি অন্ধকারকে ভয় পায়।",
    synonyms: ["Scared", "Frightened"],
    antonyms: ["Brave", "Fearless"],
    mnemonic: "Afraid means feeling scared.",
    lessonNumber: 1,
    dayNumber: 1,
  },
  {
    word: "Agree",
    banglaMeaning: "একমত হওয়া",
    englishMeaning: "To have the same opinion as someone.",
    partOfSpeech: "Verb",
    pronunciation: "/əˈɡriː/",
    exampleSentence: "I agree with your opinion.",
    exampleTranslation: "আমি তোমার মতামতের সঙ্গে একমত।",
    synonyms: ["Accept", "Consent"],
    antonyms: ["Disagree", "Object"],
    mnemonic: "Agree means to share the same opinion.",
    lessonNumber: 1,
    dayNumber: 1,
  },
  {
    word: "Allow",
    banglaMeaning: "অনুমতি দেওয়া",
    englishMeaning: "To let someone do something.",
    partOfSpeech: "Verb",
    pronunciation: "/əˈlaʊ/",
    exampleSentence: "My parents allow me to travel.",
    exampleTranslation: "আমার বাবা-মা আমাকে ভ্রমণের অনুমতি দেন।",
    synonyms: ["Permit", "Let"],
    antonyms: ["Forbid", "Prohibit"],
    mnemonic: "Allow means to give permission.",
    lessonNumber: 1,
    dayNumber: 1,
  },
  {
    word: "Amazing",
    banglaMeaning: "বিস্ময়কর",
    englishMeaning: "Causing great surprise or admiration.",
    partOfSpeech: "Adjective",
    pronunciation: "/əˈmeɪzɪŋ/",
    exampleSentence: "She gave an amazing performance.",
    exampleTranslation: "সে একটি অসাধারণ পরিবেশনা উপহার দিয়েছে।",
    synonyms: ["Wonderful", "Incredible"],
    antonyms: ["Ordinary", "Unimpressive"],
    mnemonic: "Amazing means extremely impressive.",
    lessonNumber: 1,
    dayNumber: 1,
  },
];

const seedWords = async () => {
  try {
    await connectDB();

    const operations = words.map((word) => ({
      updateOne: {
        filter: {
          word: word.word,
          lessonNumber: word.lessonNumber,
          dayNumber: word.dayNumber,
        },
        update: {
          $setOnInsert: word,
        },
        upsert: true,
      },
    }));

    const result = await Word.bulkWrite(operations);

    console.log("Vocabulary seeding completed!");
    console.log("New words added:", result.upsertedCount);
    console.log("Total words in this dataset:", words.length);

    process.exit(0);
  } catch (error) {
    console.error("Vocabulary seeding failed:", error);
    process.exit(1);
  }
};

seedWords();