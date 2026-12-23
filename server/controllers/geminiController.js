
const ai = require("../config/gemini");
const Word = require("../models/Word");
const DailyContent = require("../models/DailyContent");
const Progress = require("../models/Progress");

// Test Gemini API
const testGemini = async (req, res) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: "Say hello to English Janala in one short sentence.",
    });

    return res.status(200).json({
      success: true,
      message: response.text,
    });
  } catch (error) {
    console.error("Gemini API Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Gemini API connection failed",
    });
  }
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

    // Increase streak once for each newly completed day
    progress.streak = (progress.streak || 0) + 1;
    progress.lastActivityDate = new Date();
  }

  return allCompleted;
};

// Generate AI Story
const generateStory = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const lessonNumber = Number(req.body.lessonNumber);
    const dayNumber = Number(req.body.dayNumber);

    if (
      !Number.isInteger(lessonNumber) ||
      !Number.isInteger(dayNumber) ||
      lessonNumber < 1 ||
      lessonNumber > 10 ||
      dayNumber < 1 ||
      dayNumber > 10
    ) {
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
    }).select(
      "word banglaMeaning englishMeaning partOfSpeech exampleSentence"
    );

    if (words.length !== 10) {
      return res.status(404).json({
        success: false,
        message: "Exactly 10 vocabulary words are required",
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
2. Write the story in simple English.
3. Use all 10 vocabulary words naturally.
4. Provide the complete Bangla translation.
5. Explain each vocabulary word in Bangla.
6. Give one simple English example sentence for each word.

Return only valid JSON in this format:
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

   let response;
const maxAttempts = 3;

for (let attempt = 1; attempt <= maxAttempts; attempt++) {
  try {
    response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    break;
  } catch (error) {
    const status = error.status || error.code;

    const isTemporaryError = [
      429, 500, 502, 503, 504,
    ].includes(Number(status));

    if (!isTemporaryError || attempt === maxAttempts) {
      throw error;
    }

    const delay = 1000 * Math.pow(2, attempt - 1);

    console.log(
      `Gemini retry ${attempt}/${maxAttempts} after ${delay}ms`
    );

    await new Promise((resolve) =>
      setTimeout(resolve, delay)
    );
  }
}

    const storyData = JSON.parse(response.text);

    if (
      !storyData.title ||
      !storyData.content ||
      !storyData.banglaMeaning ||
      !Array.isArray(storyData.vocabularyExplanation) ||
      storyData.vocabularyExplanation.length !== 10
    ) {
      throw new Error("Invalid story response from Gemini");
    }

    const dailyContent = await DailyContent.findOneAndUpdate(
      {
        user: userId,
        lessonNumber,
        dayNumber,
      },
      {
        $set: {
          story: {
            title: storyData.title,
            content: storyData.content,
            banglaMeaning: storyData.banglaMeaning,
            vocabularyExplanation: storyData.vocabularyExplanation,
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

    return res.status(500).json({
      success: false,
      message: "Failed to generate AI story",
      error: error.message,
    });
  }
};

// Mark Story as Read
const markStoryAsRead = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const lessonNumber = Number(req.body.lessonNumber);
    const dayNumber = Number(req.body.dayNumber);

    if (
      !Number.isInteger(lessonNumber) ||
      !Number.isInteger(dayNumber) ||
      lessonNumber < 1 ||
      lessonNumber > 10 ||
      dayNumber < 1 ||
      dayNumber > 10
    ) {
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

    if (!dailyContent || !dailyContent.story.content) {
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
    const submission = req.body.submission?.trim();

    // Validate lesson and day
    if (
      !Number.isInteger(lessonNumber) ||
      !Number.isInteger(dayNumber) ||
      lessonNumber < 1 ||
      lessonNumber > 10 ||
      dayNumber < 1 ||
      dayNumber > 10
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid lesson or day number",
      });
    }

    if (
      typeof submission !== "string" ||
      submission.length < 20 ||
      submission.length > 3000
    ) {
      return res.status(400).json({
        success: false,
        message: "Writing must be between 20 and 3000 characters",
      });
    }

    // Check lesson access
    const progress = await getOrCreateProgress(userId);

    if (!progress.unlockedLessons.includes(lessonNumber)) {
      return res.status(403).json({
        success: false,
        message: "This lesson is locked",
      });
    }

    // Get the day's vocabulary
    const words = await Word.find({
      lessonNumber,
      dayNumber,
    }).select("word banglaMeaning englishMeaning");

    if (words.length !== 10) {
      return res.status(404).json({
        success: false,
        message: "Exactly 10 vocabulary words are required",
      });
    }

    const vocabulary = words
      .map((word) => word.word)
      .join(", ");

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
6. Give a fair score from 0 to 100.

Be encouraging and educational.
Do not invent mistakes if the sentence is already correct.
Return only valid JSON in this exact format:

{
  "correctedText": "Corrected paragraph",
  "grammarFeedback": ["Explanation of grammar issue"],
  "spellingFeedback": ["Explanation of spelling issue"],
  "vocabularyFeedback": ["Feedback about vocabulary usage"],
  "suggestions": ["Suggestion for improvement"],
  "score": 85
}

If there are no mistakes in a category, return an empty array.
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const evaluation = JSON.parse(response.text);

    if (
      typeof evaluation.correctedText !== "string" ||
      !Array.isArray(evaluation.grammarFeedback) ||
      !Array.isArray(evaluation.spellingFeedback) ||
      !Array.isArray(evaluation.vocabularyFeedback) ||
      !Array.isArray(evaluation.suggestions) ||
      typeof evaluation.score !== "number" ||
      evaluation.score < 0 ||
      evaluation.score > 100
    ) {
      throw new Error("Invalid writing evaluation response from Gemini");
    }

    // Save writing submission and feedback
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
            correctedText: evaluation.correctedText,
            grammarFeedback: evaluation.grammarFeedback,
            spellingFeedback: evaluation.spellingFeedback,
            vocabularyFeedback: evaluation.vocabularyFeedback,
            suggestions: evaluation.suggestions,
            score: evaluation.score,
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

    // Mark writing activity completed after successful evaluation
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

    return res.status(500).json({
      success: false,
      message: "Failed to evaluate writing",
      error: error.message,
    });
  }
};

module.exports = {
  testGemini,
  generateStory,
  markStoryAsRead,
  evaluateWriting,
};