const ai = require("../config/gemini");
const Word = require("../models/Word");
const DailyContent = require("../models/DailyContent");
const Progress = require("../models/Progress");

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

// Validate lesson and day numbers (1–10)
const isValidLessonAndDay = (lessonNumber, dayNumber) => {
  return (
    Number.isInteger(lessonNumber) &&
    Number.isInteger(dayNumber) &&
    lessonNumber >= 1 &&
    lessonNumber <= 10 &&
    dayNumber >= 1 &&
    dayNumber <= 10
  );
};

// Strip optional markdown code fences and parse JSON safely
const parseGeminiJSON = (rawText) => {
  if (typeof rawText !== "string" || !rawText.trim()) {
    throw new Error("Empty response from Gemini API");
  }

  let cleaned = rawText.trim();

  if (cleaned.startsWith("```")) {
    cleaned = cleaned
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");

    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }

    throw new Error("Gemini returned invalid JSON");
  }
};

// Call Gemini API with retry/backoff for transient errors and JSON parse failures
const callGeminiJSON = async (prompt) => {
  const maxAttempts = 3;
  let lastError = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        },
      });

      return parseGeminiJSON(response.text);
    } catch (error) {
      lastError = error;
      const status = Number(error.status || error.code);
      const isTemporaryError = [429, 500, 502, 503, 504].includes(status);
      const isJsonError =
        error instanceof SyntaxError ||
        /JSON|Empty response/i.test(error.message || "");

      if ((!isTemporaryError && !isJsonError) || attempt === maxAttempts) {
        throw error;
      }

      const delay = 1000 * Math.pow(2, attempt - 1);
      console.log(
        `Gemini retry ${attempt}/${maxAttempts} after ${delay}ms (${error.message})`
      );
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw lastError;
};

// Map Gemini/SDK errors to clear HTTP status and user-friendly messages
const mapGeminiError = (error, fallbackMessage) => {
  const status = Number(error?.status || error?.code);
  const rawMessage = error?.message || "";

  if (status === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(rawMessage)) {
    return {
      statusCode: 429,
      message:
        "AI rate limit reached. Please wait a moment and try again.",
      error: rawMessage,
    };
  }

  if (status === 503 || /overloaded|unavailable/i.test(rawMessage)) {
    return {
      statusCode: 503,
      message:
        "AI service is temporarily busy. Please try again in a few seconds.",
      error: rawMessage,
    };
  }

  if (status === 401 || status === 403 || /API key|PERMISSION_DENIED/i.test(rawMessage)) {
    return {
      statusCode: 502,
      message:
        "AI API authentication failed. Please check GEMINI_API_KEY in server/.env.",
      error: rawMessage,
    };
  }

  return {
    statusCode: 500,
    message: fallbackMessage,
    error: rawMessage,
  };
};

// Ensure all 10 vocabulary words have clean explanations (fallback to DB data if Gemini omits one)
const normalizeVocabularyExplanation = (rawList, words) => {
  const byWord = new Map();

  if (Array.isArray(rawList)) {
    for (const item of rawList) {
      if (!item || typeof item !== "object") continue;
      const key = String(item.word || "").trim().toLowerCase();
      if (!key || byWord.has(key)) continue;

      byWord.set(key, {
        word: String(item.word || "").trim(),
        meaning: String(item.meaning || "").trim(),
        example: String(item.example || "").trim(),
      });
    }
  }

  return words.map((wordDoc) => {
    const key = wordDoc.word.trim().toLowerCase();
    const matched = byWord.get(key);

    return {
      word: wordDoc.word,
      meaning: matched?.meaning || wordDoc.banglaMeaning,
      example: matched?.example || wordDoc.exampleSentence,
    };
  });
};

// Convert any array of strings or feedback objects into a clean string[]
const normalizeStringArray = (value) => {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => {
      if (typeof item === "string") return item.trim();
      if (item && typeof item === "object") {
        const parts = Object.entries(item)
          .filter(([, v]) => v !== null && v !== undefined && String(v).trim())
          .map(([k, v]) => {
            const label = k.replace(/([A-Z])/g, " $1").trim();
            return `${label.charAt(0).toUpperCase() + label.slice(1)}: ${String(v).trim()}`;
          });
        return parts.join(" — ");
      }
      return String(item ?? "").trim();
    })
    .filter(Boolean);
};

// Normalize AI score to integer 0–100
const normalizeScore = (value) => {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) return 0;
  return Math.max(0, Math.min(100, Math.round(parsed)));
};

// Get or Create User Progress
const getOrCreateProgress = async (userId) => {
  return await Progress.findOneAndUpdate(
    { user: userId },
    {
      $setOnInsert: {
        user: userId,
        unlockedLessons: [1],
        currentLesson: 1,
        currentDay: 1,
      },
    },
    {
      new: true,
      upsert: true,
      setDefaultsOnInsert: true,
    }
  );
};

// Find or create daily progress
const getOrCreateDayProgress = (progress, lessonNumber, dayNumber) => {
  let dayProgress = progress.completedDays.find(
    (day) =>
      day.lessonNumber === lessonNumber &&
      day.dayNumber === dayNumber
  );

  if (!dayProgress) {
    progress.completedDays.push({
      lessonNumber,
      dayNumber,
      activities: {
        wordsCompleted: false,
        storyCompleted: false,
        writingCompleted: false,
      },
      quizScore: 0,
      isCompleted: false,
      completedAt: null,
    });

    dayProgress =
      progress.completedDays[progress.completedDays.length - 1];
  }

  return dayProgress;
};

// Check day completion and increase streak only once
const updateDayCompletionAndStreak = (dayProgress, progress) => {
  const wasCompleted = dayProgress.isCompleted === true;
  const activities = dayProgress.activities || {};

  const allCompleted =
    activities.wordsCompleted === true &&
    activities.storyCompleted === true &&
    activities.writingCompleted === true;

  dayProgress.isCompleted = allCompleted;

  if (allCompleted && !wasCompleted) {
    dayProgress.completedAt = new Date();
    progress.streak = (progress.streak || 0) + 1;
    progress.lastActivityDate = new Date();
  } else if (!allCompleted) {
    dayProgress.completedAt = null;
  }

  return allCompleted;
};

// Test Gemini API
const testGemini = async (req, res) => {
  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: "Say hello to English Janala in one short sentence.",
    });

    return res.status(200).json({
      success: true,
      model: GEMINI_MODEL,
      message: response.text,
    });
  } catch (error) {
    console.error("Gemini API Error:", error.message);
    const mapped = mapGeminiError(error, "Gemini API connection failed");

    return res.status(mapped.statusCode).json({
      success: false,
      message: mapped.message,
      error: mapped.error,
    });
  }
};

// Get saved AI Story, Writing Evaluation, and today's 10 vocabulary words
const getDailyContent = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const lessonNumber = Number(req.params.lessonNumber);
    const dayNumber = Number(req.params.dayNumber);

    if (!isValidLessonAndDay(lessonNumber, dayNumber)) {
      return res.status(400).json({
        success: false,
        message: "Invalid lesson or day number",
      });
    }

    const progress = await getOrCreateProgress(userId);

    if (!progress.unlockedLessons.includes(lessonNumber)) {
      return res.status(403).json({
        success: false,
        message: "This lesson is locked",
      });
    }

    const [words, dailyContent] = await Promise.all([
      Word.find({ lessonNumber, dayNumber })
        .sort({ wordNumber: 1 })
        .select(
          "wordNumber word banglaMeaning englishMeaning partOfSpeech exampleSentence"
        ),
      DailyContent.findOne({ user: userId, lessonNumber, dayNumber }),
    ]);

    const dayProgress = progress.completedDays.find(
      (day) =>
        day.lessonNumber === lessonNumber &&
        day.dayNumber === dayNumber
    );

    const hasStory = Boolean(dailyContent?.story?.content);
    const hasWriting = Boolean(dailyContent?.writing?.submission);

    return res.status(200).json({
      success: true,
      lessonNumber,
      dayNumber,
      words,
      story: hasStory ? dailyContent.story : null,
      writing: hasWriting ? dailyContent.writing : null,
      activities: dayProgress?.activities || {
        wordsCompleted: false,
        storyCompleted: false,
        writingCompleted: false,
      },
      isDayCompleted: Boolean(dayProgress?.isCompleted),
    });
  } catch (error) {
    console.error("Get Daily Content Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load daily AI content",
      error: error.message,
    });
  }
};

// Generate AI Story
const generateStory = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const lessonNumber = Number(req.body.lessonNumber);
    const dayNumber = Number(req.body.dayNumber);

    if (!isValidLessonAndDay(lessonNumber, dayNumber)) {
      return res.status(400).json({
        success: false,
        message: "Invalid lesson or day number",
      });
    }

    const progress = await getOrCreateProgress(userId);

    if (!progress.unlockedLessons.includes(lessonNumber)) {
      return res.status(403).json({
        success: false,
        message: "This lesson is locked",
      });
    }

    const words = await Word.find({
      lessonNumber,
      dayNumber,
    })
      .sort({ wordNumber: 1 })
      .select(
        "word banglaMeaning englishMeaning partOfSpeech exampleSentence"
      );

    if (words.length !== 10) {
      return res.status(404).json({
        success: false,
        message: `Exactly 10 vocabulary words are required for Lesson ${lessonNumber} Day ${dayNumber} (found ${words.length}).`,
      });
    }

    const vocabulary = words
      .map(
        (item) =>
          `${item.word}: ${item.englishMeaning} (Bangla: ${item.banglaMeaning})`
      )
      .join("\n");

    const prompt = `
You are an English language teacher.

Create a short and interesting English story for English learners.

Use ALL these 10 vocabulary words naturally in the story:

${vocabulary}

Requirements:
1. Give the story a suitable title.
2. Write the story in simple English (around 150-220 words).
3. Use all 10 vocabulary words naturally.
4. Provide the complete Bangla translation.
5. Explain each of the 10 vocabulary words in Bangla (must have all 10 entries in vocabularyExplanation).
6. Give one simple English example sentence for each word.

Return only valid JSON in this exact format:
{
  "title": "Story title",
  "content": "English story",
  "banglaMeaning": "Bangla translation",
  "vocabularyExplanation": [
    {
      "word": "word",
      "meaning": "Bangla meaning",
      "example": "English example sentence"
    }
  ]
}
`;

    const storyData = await callGeminiJSON(prompt);

    const title = String(storyData?.title || "").trim();
    const content = String(storyData?.content || "").trim();
    const banglaMeaning = String(storyData?.banglaMeaning || "").trim();

    if (!title || !content || !banglaMeaning) {
      throw new Error("Incomplete story response from Gemini");
    }

    const vocabularyExplanation = normalizeVocabularyExplanation(
      storyData.vocabularyExplanation,
      words
    );

    const dailyContent = await DailyContent.findOneAndUpdate(
      {
        user: userId,
        lessonNumber,
        dayNumber,
      },
      {
        $set: {
          story: {
            title,
            content,
            banglaMeaning,
            vocabularyExplanation,
            isRead: false,
            generatedAt: new Date(),
          },
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
      }
    );

    return res.status(200).json({
      success: true,
      message: "AI Story generated successfully",
      story: dailyContent.story,
    });
  } catch (error) {
    console.error("Generate Story Error:", error);
    const mapped = mapGeminiError(error, "Failed to generate AI story");

    return res.status(mapped.statusCode).json({
      success: false,
      message: mapped.message,
      error: mapped.error,
    });
  }
};

// Mark Story as Read
const markStoryAsRead = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const lessonNumber = Number(req.body.lessonNumber);
    const dayNumber = Number(req.body.dayNumber);

    if (!isValidLessonAndDay(lessonNumber, dayNumber)) {
      return res.status(400).json({
        success: false,
        message: "Invalid lesson or day number",
      });
    }

    const dailyContent = await DailyContent.findOne({
      user: userId,
      lessonNumber,
      dayNumber,
    });

    if (!dailyContent || !dailyContent.story?.content) {
      return res.status(404).json({
        success: false,
        message: "Please generate the story first",
      });
    }

    const progress = await getOrCreateProgress(userId);

    if (!progress.unlockedLessons.includes(lessonNumber)) {
      return res.status(403).json({
        success: false,
        message: "This lesson is locked",
      });
    }

    dailyContent.story.isRead = true;
    await dailyContent.save();

    const dayProgress = getOrCreateDayProgress(
      progress,
      lessonNumber,
      dayNumber
    );

    dayProgress.activities.storyCompleted = true;

    const isDayCompleted = updateDayCompletionAndStreak(
      dayProgress,
      progress
    );

    await progress.save();

    return res.status(200).json({
      success: true,
      message: "Story marked as read successfully",
      activities: dayProgress.activities,
      isDayCompleted,
      streak: progress.streak || 0,
    });
  } catch (error) {
    console.error("Mark Story Read Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update story progress",
      error: error.message,
    });
  }
};

// Evaluate Student Writing with Gemini AI
const evaluateWriting = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const lessonNumber = Number(req.body.lessonNumber);
    const dayNumber = Number(req.body.dayNumber);
    const submission =
      typeof req.body.submission === "string"
        ? req.body.submission.trim()
        : "";

    if (!isValidLessonAndDay(lessonNumber, dayNumber)) {
      return res.status(400).json({
        success: false,
        message: "Invalid lesson or day number",
      });
    }

    if (submission.length < 20 || submission.length > 3000) {
      return res.status(400).json({
        success: false,
        message: "Writing must be between 20 and 3000 characters",
      });
    }

    const progress = await getOrCreateProgress(userId);

    if (!progress.unlockedLessons.includes(lessonNumber)) {
      return res.status(403).json({
        success: false,
        message: "This lesson is locked",
      });
    }

    const words = await Word.find({
      lessonNumber,
      dayNumber,
    })
      .sort({ wordNumber: 1 })
      .select("word banglaMeaning englishMeaning");

    if (words.length !== 10) {
      return res.status(404).json({
        success: false,
        message: `Exactly 10 vocabulary words are required for Lesson ${lessonNumber} Day ${dayNumber} (found ${words.length}).`,
      });
    }

    const vocabulary = words.map((word) => word.word).join(", ");

    const prompt = `
You are a friendly English writing teacher.

Evaluate this student's English paragraph.

Lesson: ${lessonNumber}
Day: ${dayNumber}

Today's vocabulary words:
${vocabulary}

Student's paragraph:
${submission}

Evaluate:
1. Grammar mistakes and corrections.
2. Spelling mistakes and corrections.
3. Vocabulary usage, especially today's vocabulary words.
4. Suggestions for improvement.
5. Corrected version of the paragraph.
6. Give a fair integer score from 0 to 100.

Be encouraging and educational.
Do not invent mistakes if the sentence is already correct.
Return only valid JSON in this exact format:

{
  "correctedText": "Corrected paragraph",
  "grammarFeedback": ["Clear explanation string"],
  "spellingFeedback": ["Clear explanation string"],
  "vocabularyFeedback": ["Clear feedback string about vocabulary usage"],
  "suggestions": ["Clear suggestion string for improvement"],
  "score": 85
}

Every item inside grammarFeedback, spellingFeedback, vocabularyFeedback, and suggestions MUST be a plain string (not an object).
If there are no mistakes in a category, return an empty array.
`;

    const evaluation = await callGeminiJSON(prompt);

    const correctedText = String(evaluation?.correctedText || "").trim();
    if (!correctedText) {
      throw new Error("Incomplete writing evaluation response from Gemini");
    }

    const grammarFeedback = normalizeStringArray(evaluation.grammarFeedback);
    const spellingFeedback = normalizeStringArray(evaluation.spellingFeedback);
    const vocabularyFeedback = normalizeStringArray(evaluation.vocabularyFeedback);
    const suggestions = normalizeStringArray(evaluation.suggestions);
    const score = normalizeScore(evaluation.score);

    const dailyContent = await DailyContent.findOneAndUpdate(
      {
        user: userId,
        lessonNumber,
        dayNumber,
      },
      {
        $set: {
          writing: {
            submission,
            correctedText,
            grammarFeedback,
            spellingFeedback,
            vocabularyFeedback,
            suggestions,
            score,
            evaluatedAt: new Date(),
          },
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
      }
    );

    const dayProgress = getOrCreateDayProgress(
      progress,
      lessonNumber,
      dayNumber
    );

    dayProgress.activities.writingCompleted = true;

    const isDayCompleted = updateDayCompletionAndStreak(
      dayProgress,
      progress
    );

    await progress.save();

    return res.status(200).json({
      success: true,
      message: "Writing evaluated successfully",
      writing: dailyContent.writing,
      activities: dayProgress.activities,
      isDayCompleted,
      streak: progress.streak || 0,
    });
  } catch (error) {
    console.error("Evaluate Writing Error:", error);
    const mapped = mapGeminiError(error, "Failed to evaluate writing");

    return res.status(mapped.statusCode).json({
      success: false,
      message: mapped.message,
      error: mapped.error,
    });
  }
};

module.exports = {
  testGemini,
  getDailyContent,
  generateStory,
  markStoryAsRead,
  evaluateWriting,
};
