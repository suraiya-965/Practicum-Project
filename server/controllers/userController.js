
const User = require("../models/User");
const Progress = require("../models/Progress");

// Get Logged-in User Profile
const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    return res.status(200).json({
      message: "User profile fetched successfully!",
      user,
    });
  } catch (error) {
    console.error("Get profile error:", error);

    return res.status(500).json({
      message: "Failed to fetch user profile.",
    });
  }
};

// Get Logged-in User Learning Progress
const getUserProgress = async (req, res) => {
  try {
    const progress = await Progress.findOne({
      user: req.user.id,
    });

    const unlockedLessons = progress?.unlockedLessons || [1];
    const completedDays = progress?.completedDays || [];
    const finalQuizzes = progress?.finalQuizzes || [];

    const currentLesson = progress?.currentLesson || 1;
    const currentDay = progress?.currentDay || 1;

    // Prepare all 10 lessons and their daily activities
    const lessons = Array.from({ length: 10 }, (_, index) => {
      const lessonNumber = index + 1;

      const lessonDays = Array.from(
        { length: 10 },
        (_, dayIndex) => {
          const dayNumber = dayIndex + 1;

          const dayProgress = completedDays.find(
            (day) =>
              day.lessonNumber === lessonNumber &&
              day.dayNumber === dayNumber
          );

          const activities = {
            wordsCompleted:
              dayProgress?.activities?.wordsCompleted || false,

            storyCompleted:
              dayProgress?.activities?.storyCompleted || false,

            writingCompleted:
              dayProgress?.activities?.writingCompleted || false,
          };

          const completedActivities = [
            activities.wordsCompleted,
            activities.storyCompleted,
            activities.writingCompleted,
          ].filter(Boolean).length;

          return {
            dayNumber,
            activities,
            completedActivities,
            totalActivities: 3,
            progressPercentage: Math.round(
              (completedActivities / 3) * 100
            ),
            isCompleted:
              activities.wordsCompleted &&
              activities.storyCompleted &&
              activities.writingCompleted,
            completedAt: dayProgress?.completedAt || null,
          };
        }
      );

      const completedDayNumbers = lessonDays
        .filter((day) => day.isCompleted)
        .map((day) => day.dayNumber);

      const completedQuiz = finalQuizzes.find(
        (quiz) =>
          quiz.lessonNumber === lessonNumber &&
          quiz.isCompleted
      );

      return {
        lessonNumber,
        isUnlocked: unlockedLessons.includes(lessonNumber),
        completedDays: completedDayNumbers.length,
        completedDayNumbers,
        days: lessonDays,

        isQuizUnlocked:
          unlockedLessons.includes(lessonNumber) &&
          completedDayNumbers.length === 10,

        isQuizCompleted: Boolean(completedQuiz),
        quizScore: completedQuiz?.score ?? null,
        quizPercentage: completedQuiz?.percentage ?? null,
      };
    });

    // Get current day's learning activities
    const currentLessonData = lessons.find(
      (lesson) => lesson.lessonNumber === currentLesson
    );

    const todayLearningPlan =
      currentLessonData?.days.find(
        (day) => day.dayNumber === currentDay
      ) || {
        dayNumber: currentDay,
        activities: {
          wordsCompleted: false,
          storyCompleted: false,
          writingCompleted: false,
        },
        completedActivities: 0,
        totalActivities: 3,
        progressPercentage: 0,
        isCompleted: false,
        completedAt: null,
      };

    // Calculate final quiz aggregate score
    const completedQuizzes = finalQuizzes.filter(
      (quiz) => quiz.isCompleted
    );

    const totalObtainedMarks = completedQuizzes.reduce(
      (total, quiz) => total + quiz.score,
      0
    );

    const totalFullMarks = completedQuizzes.reduce(
      (total, quiz) => total + quiz.totalQuestions,
      0
    );

    const overallScore =
      totalFullMarks > 0
        ? (totalObtainedMarks / totalFullMarks) * 100
        : 0;

    const courseCompleted = finalQuizzes.some(
      (quiz) =>
        quiz.lessonNumber === 10 &&
        quiz.isCompleted
    );

    const certificateEligible =
      courseCompleted &&
      completedQuizzes.length === 10 &&
      overallScore >= 70;

    return res.status(200).json({
      message: "Learning progress fetched successfully.",

      // Lesson progress
      lessons,
      unlockedLessons,

      // Current learning plan
      currentLesson,
      currentDay,
      todayLearningPlan,

      // Daily progress
      dailyProgressPercentage:
        todayLearningPlan.progressPercentage,

      completedActivities:
        todayLearningPlan.completedActivities,

      totalActivities: 3,

      // Quiz aggregate progress
      totalObtainedMarks,
      totalFullMarks,
      overallScore: Number(overallScore.toFixed(2)),
      completedQuizCount: completedQuizzes.length,

      // Course completion and certificate
      courseCompleted,
      certificateEligible,
    });
  } catch (error) {
    console.error("Get progress error:", error);

    return res.status(500).json({
      message: "Failed to fetch learning progress.",
    });
  }
};

module.exports = {
  getUserProfile,
  getUserProgress,
};
