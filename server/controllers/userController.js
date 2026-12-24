const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Progress = require("../models/Progress");
const UserWord = require("../models/UserWord");
const Payment = require("../models/Payment");

const generateCertificateId = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randomPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `EJ-CERT-${datePart}-${randomPart}`;
};

// Get Logged-in User Profile + real learning/payment summary stats
const getUserProfile = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;

    const [user, progress, wordsLearned, weakWordDocs, weakWordsCount, payment] =
      await Promise.all([
        User.findById(userId).select("-password"),
        Progress.findOne({ user: userId }),
        UserWord.countDocuments({ user: userId, status: "learned" }),
        UserWord.find({ user: userId, status: "weak" })
          .sort({ lastReviewedAt: -1, updatedAt: -1 })
          .limit(12)
          .populate("word", "word banglaMeaning lessonNumber dayNumber"),
        UserWord.countDocuments({ user: userId, status: "weak" }),
        Payment.findOne({ user: userId, status: "completed" }).sort({
          paidAt: -1,
        }),
      ]);

    if (!user) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    const completedDays = progress?.completedDays || [];
    const finalQuizzes = progress?.finalQuizzes || [];

    const completedDaysCount = completedDays.filter(
      (day) =>
        day.isCompleted ||
        (day.activities?.wordsCompleted &&
          day.activities?.storyCompleted &&
          day.activities?.writingCompleted)
    ).length;

    const completedQuizzes = finalQuizzes.filter((quiz) => quiz.isCompleted);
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
        ? Number(((totalObtainedMarks / totalFullMarks) * 100).toFixed(2))
        : 0;

    const courseCompleted =
      completedQuizzes.length === 10 &&
      finalQuizzes.some((quiz) => quiz.lessonNumber === 10 && quiz.isCompleted);

    const hasPaid = Boolean(progress?.hasPaid);
    const isRevoked = progress?.certificateStatus === "revoked";
    const certificateEligible =
      courseCompleted && overallScore >= 70 && hasPaid && !isRevoked;

    const weakWords = weakWordDocs
      .filter((item) => item.word && typeof item.word === "object")
      .map((item) => ({
        wordId: item.word._id,
        word: item.word.word,
        banglaMeaning: item.word.banglaMeaning,
        lessonNumber: item.word.lessonNumber,
        dayNumber: item.word.dayNumber,
      }));

    return res.status(200).json({
      message: "User profile fetched successfully!",
      user,
      stats: {
        streak: progress?.streak || 0,
        wordsLearned,
        totalWords: 1000,
        weakWordsCount,
        completedDaysCount,
        totalDays: 100,
        completedQuizCount: completedQuizzes.length,
        totalObtainedMarks,
        totalFullMarks,
        overallScore,
        currentLesson: progress?.currentLesson || 1,
        currentDay: progress?.currentDay || 1,
        courseCompleted,
        certificateEligible,
        certificateId: progress?.certificateId || null,
        certificateIssuedAt: progress?.certificateIssuedAt || null,
        hasPaid,
        paidAt: progress?.paidAt || null,
      },
      weakWords,
      payment: payment
        ? {
            transactionId: payment.transactionId,
            amount: payment.amount,
            currency: payment.currency,
            method: payment.method,
            accountLast4: payment.accountLast4,
            status: payment.status,
            paidAt: payment.paidAt,
          }
        : null,
    });
  } catch (error) {
    console.error("Get profile error:", error);

    return res.status(500).json({
      message: "Failed to fetch user profile.",
    });
  }
};

// Update Logged-in User Profile (name)
const updateUserProfile = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";

    if (!name || name.length < 2 || name.length > 80) {
      return res.status(400).json({
        message: "Name must be between 2 and 80 characters.",
      });
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { $set: { name } },
      { new: true, runValidators: true }
    ).select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    return res.status(200).json({
      message: "Profile updated successfully!",
      user,
    });
  } catch (error) {
    console.error("Update profile error:", error);

    return res.status(500).json({
      message: "Failed to update profile.",
    });
  }
};

// Change Logged-in User Password
const changePassword = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: "Please provide both current and new password.",
      });
    }

    if (typeof newPassword !== "string" || newPassword.length < 6) {
      return res.status(400).json({
        message: "New password must be at least 6 characters long.",
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        message: "New password must be different from your current password.",
      });
    }

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);

    if (!isMatch) {
      return res.status(401).json({
        message: "Current password is incorrect.",
      });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    return res.status(200).json({
      message: "Password changed successfully!",
    });
  } catch (error) {
    console.error("Change password error:", error);

    return res.status(500).json({
      message: "Failed to change password.",
    });
  }
};

// Get Logged-in User Learning Progress (complete dynamic stats for Dashboard & Lessons)
const getUserProgress = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const sevenDaysAgo = new Date(startOfToday);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

    const [
      user,
      progress,
      wordsLearned,
      wordsLearnedToday,
      weakWordsCount,
      weakWordDocs,
      recentUserWords,
    ] = await Promise.all([
      User.findById(userId).select("name email role"),
      Progress.findOne({ user: userId }),
      UserWord.countDocuments({ user: userId, status: "learned" }),
      UserWord.countDocuments({
        user: userId,
        status: "learned",
        lastReviewedAt: { $gte: startOfToday },
      }),
      UserWord.countDocuments({ user: userId, status: "weak" }),
      UserWord.find({ user: userId, status: "weak" })
        .sort({ lastReviewedAt: -1, updatedAt: -1 })
        .limit(12)
        .populate("word", "word banglaMeaning lessonNumber dayNumber"),
      UserWord.find({
        user: userId,
        lastReviewedAt: { $gte: sevenDaysAgo },
      }).select("lastReviewedAt status"),
    ]);

    const unlockedLessons = progress?.unlockedLessons || [1];
    const completedDays = progress?.completedDays || [];
    const finalQuizzes = progress?.finalQuizzes || [];
    const hasPaid = Boolean(progress?.hasPaid);

    // Prepare all 10 lessons and their daily activities
    const lessons = Array.from({ length: 10 }, (_, index) => {
      const lessonNumber = index + 1;

      const lessonDays = Array.from({ length: 10 }, (_, dayIndex) => {
        const dayNumber = dayIndex + 1;

        const dayProgress = completedDays.find(
          (day) =>
            day.lessonNumber === lessonNumber && day.dayNumber === dayNumber
        );

        const activities = {
          wordsCompleted: dayProgress?.activities?.wordsCompleted || false,
          storyCompleted: dayProgress?.activities?.storyCompleted || false,
          writingCompleted: dayProgress?.activities?.writingCompleted || false,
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
          progressPercentage: Math.round((completedActivities / 3) * 100),
          isCompleted:
            activities.wordsCompleted &&
            activities.storyCompleted &&
            activities.writingCompleted,
          completedAt: dayProgress?.completedAt || null,
        };
      });

      const completedDayNumbers = lessonDays
        .filter((day) => day.isCompleted)
        .map((day) => day.dayNumber);

      const completedQuiz = finalQuizzes.find(
        (quiz) => quiz.lessonNumber === lessonNumber && quiz.isCompleted
      );

      const isUnlocked =
        unlockedLessons.includes(lessonNumber) &&
        (lessonNumber <= 5 || hasPaid);

      return {
        lessonNumber,
        isUnlocked,
        requiresPayment: lessonNumber >= 6 && !hasPaid,
        completedDays: completedDayNumbers.length,
        completedDayNumbers,
        days: lessonDays,

        isQuizUnlocked: isUnlocked && completedDayNumbers.length === 10,

        isQuizCompleted: Boolean(completedQuiz),
        quizScore: completedQuiz?.score ?? null,
        quizPercentage: completedQuiz?.percentage ?? null,
      };
    });

    // Determine active lesson & next incomplete day dynamically
    const effectiveUnlocked = unlockedLessons
      .filter((num) => num <= 5 || hasPaid)
      .sort((a, b) => a - b);

    let currentLesson = progress?.currentLesson || effectiveUnlocked[0] || 1;
    let currentDay = progress?.currentDay || 1;

    const firstActiveLesson =
      lessons.find(
        (lesson) => lesson.isUnlocked && !lesson.isQuizCompleted
      ) ||
      lessons.find((lesson) => lesson.lessonNumber === currentLesson) ||
      lessons[0];

    if (firstActiveLesson) {
      currentLesson = firstActiveLesson.lessonNumber;
      const firstIncompleteDay = firstActiveLesson.days.find(
        (day) => !day.isCompleted
      );
      currentDay = firstIncompleteDay ? firstIncompleteDay.dayNumber : 10;
    }

    // Get current day's learning activities
    const currentLessonData = lessons.find(
      (lesson) => lesson.lessonNumber === currentLesson
    );

    const todayLearningPlan = currentLessonData?.days.find(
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

    const completedDaysCount = lessons.reduce(
      (sum, lesson) => sum + lesson.completedDays,
      0
    );

    const completedLessonsCount = lessons.filter(
      (lesson) => lesson.completedDays === 10
    ).length;

    // Build 7-day activity history (real counts from UserWord & Progress)
    const dayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const toDateKey = (date) => {
      const d = new Date(date);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
        d.getDate()
      ).padStart(2, "0")}`;
    };

    const weeklyMap = new Map();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(startOfToday);
      d.setDate(d.getDate() - i);
      const key = toDateKey(d);
      weeklyMap.set(key, {
        date: key,
        label: dayLabels[d.getDay()],
        wordsReviewed: 0,
        daysCompleted: 0,
        isToday: i === 0,
      });
    }

    for (const item of recentUserWords) {
      if (!item.lastReviewedAt) continue;
      const bucket = weeklyMap.get(toDateKey(item.lastReviewedAt));
      if (bucket) bucket.wordsReviewed += 1;
    }

    for (const day of completedDays) {
      if (!day.isCompleted || !day.completedAt) continue;
      const bucket = weeklyMap.get(toDateKey(day.completedAt));
      if (bucket) bucket.daysCompleted += 1;
    }

    const weeklyActivity = Array.from(weeklyMap.values());

    // Weak words list for Dashboard review chips
    const weakWords = weakWordDocs
      .filter((item) => item.word && typeof item.word === "object")
      .map((item) => ({
        wordId: item.word._id,
        word: item.word.word,
        banglaMeaning: item.word.banglaMeaning,
        lessonNumber: item.word.lessonNumber,
        dayNumber: item.word.dayNumber,
      }));

    // Calculate final quiz aggregate score
    const completedQuizzes = finalQuizzes.filter((quiz) => quiz.isCompleted);

    const totalObtainedMarks = completedQuizzes.reduce(
      (total, quiz) => total + quiz.score,
      0
    );

    const totalFullMarks = completedQuizzes.reduce(
      (total, quiz) => total + quiz.totalQuestions,
      0
    );

    const overallScore =
      totalFullMarks > 0 ? (totalObtainedMarks / totalFullMarks) * 100 : 0;

    const courseCompleted =
      completedQuizzes.length === 10 &&
      finalQuizzes.some(
        (quiz) => quiz.lessonNumber === 10 && quiz.isCompleted
      );

    const isRevoked = progress?.certificateStatus === "revoked";
    const certificateEligible =
      courseCompleted && overallScore >= 70 && hasPaid && !isRevoked;

    // Persist a unique certificate ID once eligible
    let certificateId = progress?.certificateId || null;
    let certificateIssuedAt = progress?.certificateIssuedAt || null;

    if (certificateEligible && progress && !certificateId) {
      certificateId = generateCertificateId();
      certificateIssuedAt = new Date();
      progress.certificateId = certificateId;
      progress.certificateIssuedAt = certificateIssuedAt;
      progress.certificateStatus = "issued";
      await progress.save();
    } else if (certificateEligible && progress && progress.certificateStatus === "pending") {
      progress.certificateStatus = "issued";
      await progress.save();
    }

    const lesson5QuizCompleted = finalQuizzes.some(
      (quiz) => quiz.lessonNumber === 5 && quiz.isCompleted
    );

    const paymentRequiredForLesson6 = lesson5QuizCompleted && !hasPaid;

    return res.status(200).json({
      message: "Learning progress fetched successfully.",

      // User summary
      userName: user?.name || "",

      // Real learning metrics
      streak: progress?.streak || 0,
      wordsLearned,
      wordsLearnedToday,
      totalWords: 1000,
      weakWordsCount,
      weakWords,
      completedDaysCount,
      totalDays: 100,
      completedLessonsCount,
      weeklyActivity,

      // Payment status
      hasPaid,
      paidAt: progress?.paidAt || null,
      lesson5QuizCompleted,
      paymentRequiredForLesson6,

      // Lesson progress
      lessons,
      unlockedLessons: effectiveUnlocked,

      // Current learning plan
      currentLesson,
      currentDay,
      todayLearningPlan,

      // Daily progress
      dailyProgressPercentage: todayLearningPlan.progressPercentage,
      completedActivities: todayLearningPlan.completedActivities,
      totalActivities: 3,

      // Quiz aggregate progress
      totalObtainedMarks,
      totalFullMarks,
      overallScore: Number(overallScore.toFixed(2)),
      completedQuizCount: completedQuizzes.length,

      // Course completion and certificate
      courseCompleted,
      certificateEligible,
      certificateId,
      certificateIssuedAt,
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
  updateUserProfile,
  changePassword,
  getUserProgress,
};
