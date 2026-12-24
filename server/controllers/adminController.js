const crypto = require("crypto");
const mongoose = require("mongoose");
const User = require("../models/User");
const Progress = require("../models/Progress");
const Word = require("../models/Word");
const UserWord = require("../models/UserWord");
const Payment = require("../models/Payment");
const DailyContent = require("../models/DailyContent");
const QuizQuestion = require("../models/QuizQuestion");

const LESSON_CATALOG = [
  { lessonNumber: 1, level: "Beginner", title: "Basic Vocabulary", range: "1–100" },
  { lessonNumber: 2, level: "Beginner", title: "Everyday Vocabulary", range: "101–200" },
  { lessonNumber: 3, level: "Elementary", title: "Essential English", range: "201–300" },
  { lessonNumber: 4, level: "Elementary", title: "Daily Communication", range: "301–400" },
  { lessonNumber: 5, level: "Intermediate", title: "Practical Vocabulary", range: "401–500" },
  { lessonNumber: 6, level: "Intermediate", title: "Growing Vocabulary", range: "501–600" },
  { lessonNumber: 7, level: "Upper-Intermediate", title: "Advanced Communication", range: "601–700" },
  { lessonNumber: 8, level: "Upper-Intermediate", title: "Fluent Expression", range: "701–800" },
  { lessonNumber: 9, level: "Advanced", title: "Academic Vocabulary", range: "801–900" },
  { lessonNumber: 10, level: "Advanced", title: "Master Vocabulary", range: "901–1000" },
];

const generateCertificateId = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randomPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `EJ-CERT-${datePart}-${randomPart}`;
};

const summarizeProgress = (progress) => {
  const completedDaysList = progress?.completedDays || [];
  const finalQuizzes = progress?.finalQuizzes || [];

  const completedDaysCount = completedDaysList.filter(
    (day) =>
      day.isCompleted ||
      (day.activities?.wordsCompleted &&
        day.activities?.storyCompleted &&
        day.activities?.writingCompleted)
  ).length;

  // Lesson counts as completed when all 10 days are completed
  const completedLessonsCount = Array.from({ length: 10 }, (_, idx) => {
    const lessonNum = idx + 1;
    const daysInLesson = new Set(
      completedDaysList
        .filter(
          (d) =>
            d.lessonNumber === lessonNum &&
            (d.isCompleted ||
              (d.activities?.wordsCompleted &&
                d.activities?.storyCompleted &&
                d.activities?.writingCompleted))
        )
        .map((d) => d.dayNumber)
    );
    return daysInLesson.size === 10;
  }).filter(Boolean).length;

  const completedQuizzes = finalQuizzes.filter((q) => q.isCompleted);
  const totalObtainedMarks = completedQuizzes.reduce((s, q) => s + q.score, 0);
  const totalFullMarks = completedQuizzes.reduce(
    (s, q) => s + q.totalQuestions,
    0
  );
  const overallScore =
    totalFullMarks > 0
      ? Number(((totalObtainedMarks / totalFullMarks) * 100).toFixed(2))
      : 0;

  const courseCompleted =
    completedQuizzes.length === 10 &&
    finalQuizzes.some((q) => q.lessonNumber === 10 && q.isCompleted);

  const hasPaid = Boolean(progress?.hasPaid);
  const isScoreEligible = courseCompleted && overallScore >= 70;
  const certificateStatus = progress?.certificateStatus || "pending";
  const certificateEligible =
    isScoreEligible && hasPaid && certificateStatus !== "revoked";

  return {
    completedDaysCount,
    completedLessonsCount,
    completedQuizzes,
    completedQuizCount: completedQuizzes.length,
    totalObtainedMarks,
    totalFullMarks,
    overallScore,
    courseCompleted,
    isScoreEligible,
    hasPaid,
    certificateStatus,
    certificateEligible,
    certificateId: progress?.certificateId || null,
    certificateIssuedAt: progress?.certificateIssuedAt || null,
    streak: progress?.streak || 0,
    currentLesson: progress?.currentLesson || 1,
    currentDay: progress?.currentDay || 1,
    unlockedLessons: progress?.unlockedLessons || [1],
    lastActivityDate: progress?.lastActivityDate || null,
  };
};

// GET /api/admin/overview — Platform totals + live student activity monitor
const getAdminOverview = async (_req, res) => {
  try {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const [
      students,
      totalWords,
      progressDocs,
      learnedCounts,
      payments,
      recentDailyContent,
    ] = await Promise.all([
      User.find({ role: "student" })
        .sort({ createdAt: -1 })
        .select("name email isSuspended createdAt")
        .lean(),
      Word.countDocuments(),
      Progress.find().populate("user", "name email role").lean(),
      UserWord.aggregate([
        { $match: { status: "learned" } },
        { $group: { _id: "$user", count: { $sum: 1 } } },
      ]),
      Payment.find()
        .sort({ paidAt: -1 })
        .populate("user", "name email")
        .lean(),
      DailyContent.find()
        .sort({ updatedAt: -1 })
        .limit(15)
        .populate("user", "name email")
        .lean(),
    ]);

    const totalStudents = students.length;
    const suspendedStudents = students.filter((s) => s.isSuspended).length;
    const activeStudents = totalStudents - suspendedStudents;

    const studentIds = new Set(students.map((s) => String(s._id)));
    const studentProgress = progressDocs.filter(
      (p) => p.user && studentIds.has(String(p.user._id || p.user))
    );

    const paidStudents = studentProgress.filter((p) => p.hasPaid).length;
    const totalWordsLearned = learnedCounts.reduce((s, r) => s + r.count, 0);

    let courseCompletedCount = 0;
    let certificatesIssuedCount = 0;
    let activeLast7Days = 0;
    let totalCompletedQuizzes = 0;

    const activityEvents = [];

    // Registration events
    for (const s of students.slice(0, 12)) {
      activityEvents.push({
        type: "registration",
        studentId: s._id,
        studentName: s.name,
        studentEmail: s.email,
        title: "New student registered",
        detail: s.isSuspended ? "Currently suspended" : "Joined English Janala",
        timestamp: s.createdAt,
      });
    }

    for (const p of studentProgress) {
      const summary = summarizeProgress(p);
      totalCompletedQuizzes += summary.completedQuizCount;
      if (summary.courseCompleted) courseCompletedCount++;
      if (summary.certificateEligible && summary.certificateId) {
        certificatesIssuedCount++;
      }

      if (p.lastActivityDate && new Date(p.lastActivityDate) >= sevenDaysAgo) {
        activeLast7Days++;
      }

      const studentName = p.user?.name || "Student";
      const studentEmail = p.user?.email || "";
      const studentId = p.user?._id || p.user;

      for (const d of p.completedDays || []) {
        if (d.isCompleted && d.completedAt) {
          activityEvents.push({
            type: "day_completed",
            studentId,
            studentName,
            studentEmail,
            title: `Completed Lesson ${d.lessonNumber} · Day ${d.dayNumber}`,
            detail: "Words, AI Story & AI Writing finished",
            timestamp: d.completedAt,
          });
        }
      }

      for (const q of p.finalQuizzes || []) {
        if (q.isCompleted && q.completedAt) {
          activityEvents.push({
            type: "quiz_completed",
            studentId,
            studentName,
            studentEmail,
            title: `Submitted Lesson ${q.lessonNumber} Quiz`,
            detail: `Score: ${q.score}/${q.totalQuestions} (${q.percentage}%)`,
            timestamp: q.completedAt,
          });
        }
      }
    }

    for (const pay of payments.slice(0, 15)) {
      if (!pay.user) continue;
      activityEvents.push({
        type: "payment",
        studentId: pay.user._id,
        studentName: pay.user.name,
        studentEmail: pay.user.email,
        title: `Payment (${pay.method.toUpperCase()}) — ৳${pay.amount}`,
        detail: `TX: ${pay.transactionId} • ${pay.verificationStatus}`,
        timestamp: pay.paidAt || pay.createdAt,
      });
    }

    for (const dc of recentDailyContent) {
      if (!dc.user) continue;
      if (dc.writing?.evaluatedAt) {
        activityEvents.push({
          type: "ai_writing",
          studentId: dc.user._id,
          studentName: dc.user.name,
          studentEmail: dc.user.email,
          title: `AI Writing evaluated (L${dc.lessonNumber} · D${dc.dayNumber})`,
          detail: `Score: ${dc.writing.score ?? "—"}/100`,
          timestamp: dc.writing.evaluatedAt,
        });
      }
      if (dc.story?.generatedAt) {
        activityEvents.push({
          type: "ai_story",
          studentId: dc.user._id,
          studentName: dc.user.name,
          studentEmail: dc.user.email,
          title: `AI Story ${dc.story.isRead ? "read" : "generated"} (L${dc.lessonNumber} · D${dc.dayNumber})`,
          detail: dc.story.title || "Daily vocabulary story",
          timestamp: dc.story.generatedAt,
        });
      }
    }

    activityEvents.sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

    const verifiedPayments = payments.filter(
      (p) => p.status === "completed" && p.verificationStatus === "verified"
    );
    const totalRevenue = verifiedPayments.reduce((s, p) => s + p.amount, 0);

    return res.status(200).json({
      success: true,
      totals: {
        totalStudents,
        activeStudents,
        suspendedStudents,
        paidStudents,
        activeLast7Days,
        totalLessons: 10,
        totalDays: 100,
        totalWords,
        totalWordsLearned,
        totalCompletedQuizzes,
        totalRevenue,
        verifiedPaymentsCount: verifiedPayments.length,
        courseCompletedCount,
        certificatesIssuedCount,
      },
      recentActivity: activityEvents.slice(0, 25),
    });
  } catch (error) {
    console.error("Admin overview error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load admin overview.",
      error: error.message,
    });
  }
};

// GET /api/admin/curriculum — Open explorer for all 10 lessons, 100 days, and 1,000 words
const getAdminCurriculum = async (req, res) => {
  try {
    const lessonParam = req.query.lesson ? Number(req.query.lesson) : null;
    const dayParam = req.query.day ? Number(req.query.day) : null;
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";

    const countsAgg = await Word.aggregate([
      {
        $group: {
          _id: { lesson: "$lessonNumber", day: "$dayNumber" },
          count: { $sum: 1 },
        },
      },
      { $sort: { "_id.lesson": 1, "_id.day": 1 } },
    ]);

    const lessons = LESSON_CATALOG.map((meta) => {
      const days = Array.from({ length: 10 }, (_, idx) => {
        const dayNumber = idx + 1;
        const found = countsAgg.find(
          (c) =>
            c._id.lesson === meta.lessonNumber && c._id.day === dayNumber
        );
        return {
          dayNumber,
          wordCount: found ? found.count : 0,
        };
      });

      const wordCount = days.reduce((s, d) => s + d.wordCount, 0);

      return {
        ...meta,
        wordCount,
        isOpenForAdmin: true,
        days,
      };
    });

    const filter = {};
    if (lessonParam && Number.isInteger(lessonParam)) {
      filter.lessonNumber = lessonParam;
    }
    if (dayParam && Number.isInteger(dayParam)) {
      filter.dayNumber = dayParam;
    }
    if (q) {
      const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escaped, "i");
      filter.$or = [
        { word: regex },
        { banglaMeaning: regex },
        { englishMeaning: regex },
      ];
    }

    // Default to Lesson 1 when no search query & no lesson selected to keep payload crisp
    if (!q && !filter.lessonNumber) {
      filter.lessonNumber = 1;
    }

    const words = await Word.find(filter)
      .sort({ lessonNumber: 1, dayNumber: 1, wordNumber: 1 })
      .limit(120)
      .lean();

    const totalWords = lessons.reduce((s, l) => s + l.wordCount, 0);

    return res.status(200).json({
      success: true,
      totalLessons: lessons.length,
      totalWords,
      lessons,
      words,
    });
  } catch (error) {
    console.error("Admin curriculum error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load curriculum.",
      error: error.message,
    });
  }
};

// GET /api/admin/students — List all registered students with progress & quiz summary
const getStudents = async (req, res) => {
  try {
    const q = typeof req.query.q === "string" ? req.query.q.trim().toLowerCase() : "";
    const statusFilter = String(req.query.status || "all").toLowerCase();
    const planFilter = String(req.query.plan || "all").toLowerCase();

    const [users, progressDocs, learnedAgg, weakAgg, paymentDocs] =
      await Promise.all([
        User.find({ role: "student" })
          .sort({ createdAt: -1 })
          .select("-password")
          .lean(),
        Progress.find().lean(),
        UserWord.aggregate([
          { $match: { status: "learned" } },
          { $group: { _id: "$user", count: { $sum: 1 } } },
        ]),
        UserWord.aggregate([
          { $match: { status: "weak" } },
          { $group: { _id: "$user", count: { $sum: 1 } } },
        ]),
        Payment.find({ status: "completed" }).sort({ paidAt: -1 }).lean(),
      ]);

    const progressMap = new Map(progressDocs.map((p) => [String(p.user), p]));
    const learnedMap = new Map(learnedAgg.map((r) => [String(r._id), r.count]));
    const weakMap = new Map(weakAgg.map((r) => [String(r._id), r.count]));
    const paymentMap = new Map();
    for (const pay of paymentDocs) {
      const uid = String(pay.user);
      if (!paymentMap.has(uid)) paymentMap.set(uid, pay);
    }

    let students = users.map((u) => {
      const uid = String(u._id);
      const progress = progressMap.get(uid);
      const summary = summarizeProgress(progress);
      const wordsLearned = learnedMap.get(uid) || 0;
      const weakWordsCount = weakMap.get(uid) || 0;
      const latestPayment = paymentMap.get(uid) || null;

      return {
        id: u._id,
        name: u.name,
        email: u.email,
        isSuspended: Boolean(u.isSuspended),
        suspendedAt: u.suspendedAt || null,
        suspendedReason: u.suspendedReason || "",
        createdAt: u.createdAt,
        wordsLearned,
        weakWordsCount,
        completedDaysCount: summary.completedDaysCount,
        completedLessonsCount: summary.completedLessonsCount,
        completedQuizCount: summary.completedQuizCount,
        overallScore: summary.overallScore,
        streak: summary.streak,
        hasPaid: summary.hasPaid,
        courseCompleted: summary.courseCompleted,
        certificateEligible: summary.certificateEligible,
        certificateStatus: summary.certificateStatus,
        certificateId: summary.certificateId,
        latestPayment: latestPayment
          ? {
              transactionId: latestPayment.transactionId,
              amount: latestPayment.amount,
              method: latestPayment.method,
              verificationStatus: latestPayment.verificationStatus,
            }
          : null,
      };
    });

    if (q) {
      students = students.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q)
      );
    }

    if (statusFilter === "active") {
      students = students.filter((s) => !s.isSuspended);
    } else if (statusFilter === "suspended") {
      students = students.filter((s) => s.isSuspended);
    }

    if (planFilter === "paid") {
      students = students.filter((s) => s.hasPaid);
    } else if (planFilter === "free") {
      students = students.filter((s) => !s.hasPaid);
    }

    return res.status(200).json({
      success: true,
      total: students.length,
      students,
    });
  } catch (error) {
    console.error("Admin getStudents error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load students.",
      error: error.message,
    });
  }
};

// GET /api/admin/students/:id — Detailed student profile, completed lessons, quiz scores & progress
const getStudentDetails = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID.",
      });
    }

    const user = await User.findById(id).select("-password").lean();
    if (!user || user.role !== "student") {
      return res.status(404).json({
        success: false,
        message: "Student not found.",
      });
    }

    const [progress, wordsLearned, weakWordDocs, payments, dailyContents] =
      await Promise.all([
        Progress.findOne({ user: id }).lean(),
        UserWord.countDocuments({ user: id, status: "learned" }),
        UserWord.find({ user: id, status: "weak" })
          .limit(20)
          .populate("word", "word banglaMeaning lessonNumber dayNumber")
          .lean(),
        Payment.find({ user: id }).sort({ paidAt: -1 }).lean(),
        DailyContent.find({ user: id }).lean(),
      ]);

    const summary = summarizeProgress(progress);

    const lessons = LESSON_CATALOG.map((meta) => {
      const daysCompleted = new Set(
        (progress?.completedDays || [])
          .filter(
            (d) =>
              d.lessonNumber === meta.lessonNumber &&
              (d.isCompleted ||
                (d.activities?.wordsCompleted &&
                  d.activities?.storyCompleted &&
                  d.activities?.writingCompleted))
          )
          .map((d) => d.dayNumber)
      ).size;

      const quiz = (progress?.finalQuizzes || []).find(
        (q) => q.lessonNumber === meta.lessonNumber && q.isCompleted
      );

      return {
        lessonNumber: meta.lessonNumber,
        title: meta.title,
        isUnlocked: summary.unlockedLessons.includes(meta.lessonNumber),
        completedDays: daysCompleted,
        isLessonCompleted: daysCompleted === 10,
        quizCompleted: Boolean(quiz),
        quizScore: quiz?.score ?? null,
        quizTotal: quiz?.totalQuestions ?? 20,
        quizPercentage: quiz?.percentage ?? null,
        quizCompletedAt: quiz?.completedAt || null,
      };
    });

    const storiesReadCount = dailyContents.filter(
      (d) => d.story?.isRead
    ).length;
    const writingsEvaluatedCount = dailyContents.filter((d) =>
      Boolean(d.writing?.evaluatedAt)
    ).length;

    return res.status(200).json({
      success: true,
      student: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isSuspended: Boolean(user.isSuspended),
        suspendedAt: user.suspendedAt || null,
        suspendedReason: user.suspendedReason || "",
        createdAt: user.createdAt,
      },
      progress: {
        wordsLearned,
        totalWords: 1000,
        overallWordPercent: Math.round((wordsLearned / 1000) * 100),
        completedDaysCount: summary.completedDaysCount,
        totalDays: 100,
        completedLessonsCount: summary.completedLessonsCount,
        completedQuizCount: summary.completedQuizCount,
        totalObtainedMarks: summary.totalObtainedMarks,
        totalFullMarks: summary.totalFullMarks,
        overallScore: summary.overallScore,
        streak: summary.streak,
        currentLesson: summary.currentLesson,
        currentDay: summary.currentDay,
        storiesReadCount,
        writingsEvaluatedCount,
        hasPaid: summary.hasPaid,
        courseCompleted: summary.courseCompleted,
        certificateEligible: summary.certificateEligible,
        certificateStatus: summary.certificateStatus,
        certificateId: summary.certificateId,
        certificateIssuedAt: summary.certificateIssuedAt,
      },
      lessons,
      weakWords: weakWordDocs
        .filter((w) => w.word)
        .map((w) => ({
          word: w.word.word,
          banglaMeaning: w.word.banglaMeaning,
          lessonNumber: w.word.lessonNumber,
          dayNumber: w.word.dayNumber,
        })),
      payments,
    });
  } catch (error) {
    console.error("Admin getStudentDetails error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load student details.",
      error: error.message,
    });
  }
};

// PATCH /api/admin/students/:id/status — Suspend or Reactivate student account
const updateStudentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID.",
      });
    }

    const { isSuspended, reason } = req.body;
    if (typeof isSuspended !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isSuspended must be a boolean.",
      });
    }

    const user = await User.findById(id).select("-password");
    if (!user || user.role !== "student") {
      return res.status(404).json({
        success: false,
        message: "Student account not found.",
      });
    }

    user.isSuspended = isSuspended;
    user.suspendedAt = isSuspended ? new Date() : null;
    user.suspendedReason = isSuspended
      ? String(reason || "Suspended by Administrator").trim()
      : "";

    await user.save();

    return res.status(200).json({
      success: true,
      message: isSuspended
        ? `${user.name}'s account has been suspended.`
        : `${user.name}'s account has been reactivated.`,
      student: {
        id: user._id,
        name: user.name,
        email: user.email,
        isSuspended: user.isSuspended,
        suspendedAt: user.suspendedAt,
        suspendedReason: user.suspendedReason,
      },
    });
  } catch (error) {
    console.error("Admin updateStudentStatus error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update student account status.",
      error: error.message,
    });
  }
};

// GET /api/admin/payments — List all payments and revenue metrics
const getPayments = async (_req, res) => {
  try {
    const payments = await Payment.find()
      .sort({ paidAt: -1, createdAt: -1 })
      .populate("user", "name email isSuspended")
      .populate("verifiedBy", "name email")
      .lean();

    const verified = payments.filter(
      (p) => p.verificationStatus === "verified" && p.status === "completed"
    );
    const pending = payments.filter((p) => p.verificationStatus === "pending");
    const rejected = payments.filter(
      (p) => p.verificationStatus === "rejected" || p.status === "failed"
    );

    const totalRevenue = verified.reduce((s, p) => s + p.amount, 0);

    return res.status(200).json({
      success: true,
      summary: {
        totalCount: payments.length,
        verifiedCount: verified.length,
        pendingCount: pending.length,
        rejectedCount: rejected.length,
        totalRevenue,
        currency: "BDT",
      },
      payments,
    });
  } catch (error) {
    console.error("Admin getPayments error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load payments.",
      error: error.message,
    });
  }
};

// PATCH /api/admin/payments/:id/verify — Verify, mark pending, or reject a payment
const verifyPayment = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment ID.",
      });
    }

    const verificationStatus = String(
      req.body.verificationStatus || ""
    ).toLowerCase();
    const adminNote = String(req.body.adminNote || "").trim();

    if (!["verified", "pending", "rejected"].includes(verificationStatus)) {
      return res.status(400).json({
        success: false,
        message: "verificationStatus must be verified, pending, or rejected.",
      });
    }

    const payment = await Payment.findById(id);
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment record not found.",
      });
    }

    payment.verificationStatus = verificationStatus;
    payment.verifiedBy = req.user.id;
    payment.verifiedAt = new Date();
    payment.adminNote = adminNote;
    payment.status =
      verificationStatus === "rejected"
        ? "failed"
        : verificationStatus === "pending"
          ? "pending"
          : "completed";

    await payment.save();

    // Synchronize student Progress.hasPaid & Lesson 6 unlock
    const otherVerified = await Payment.findOne({
      user: payment.user,
      _id: { $ne: payment._id },
      status: "completed",
      verificationStatus: "verified",
    });

    const shouldHavePaid =
      verificationStatus === "verified" || Boolean(otherVerified);

    const progress = await Progress.findOne({ user: payment.user });
    if (progress) {
      progress.hasPaid = shouldHavePaid;

      if (shouldHavePaid) {
        progress.paymentId = payment._id;
        progress.paidAt = payment.paidAt || new Date();

        const l5Done = (progress.finalQuizzes || []).some(
          (q) => q.lessonNumber === 5 && q.isCompleted
        );
        if (l5Done && !progress.unlockedLessons.includes(6)) {
          progress.unlockedLessons.push(6);
          progress.unlockedLessons.sort((a, b) => a - b);
        }
      }

      await progress.save();
    }

    return res.status(200).json({
      success: true,
      message: `Payment ${payment.transactionId} marked as ${verificationStatus}.`,
      payment,
      studentHasPaid: shouldHavePaid,
    });
  } catch (error) {
    console.error("Admin verifyPayment error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to verify payment.",
      error: error.message,
    });
  }
};

// GET /api/admin/certificates — Students who finished all 10 lessons & quizzes + eligibility & payment status
const getCertificates = async (_req, res) => {
  try {
    const [progressDocs, payments] = await Promise.all([
      Progress.find()
        .populate("user", "name email role isSuspended createdAt")
        .lean(),
      Payment.find().sort({ paidAt: -1 }).lean(),
    ]);

    const paymentMap = new Map();
    for (const pay of payments) {
      const uid = String(pay.user);
      if (!paymentMap.has(uid)) paymentMap.set(uid, pay);
    }

    const candidates = [];

    for (const p of progressDocs) {
      if (!p.user || p.user.role !== "student") continue;
      const summary = summarizeProgress(p);

      // Include students who completed all 10 lessons & all 10 quizzes
      if (!summary.courseCompleted) continue;

      const latestPayment = paymentMap.get(String(p.user._id)) || null;

      candidates.push({
        userId: p.user._id,
        name: p.user.name,
        email: p.user.email,
        isSuspended: Boolean(p.user.isSuspended),
        completedLessonsCount: summary.completedLessonsCount,
        completedQuizCount: summary.completedQuizCount,
        totalObtainedMarks: summary.totalObtainedMarks,
        totalFullMarks: summary.totalFullMarks,
        overallScore: summary.overallScore,
        isScoreEligible: summary.isScoreEligible,
        hasPaid: summary.hasPaid,
        paymentVerificationStatus:
          latestPayment?.verificationStatus || (summary.hasPaid ? "verified" : "unpaid"),
        transactionId: latestPayment?.transactionId || null,
        certificateEligible: summary.certificateEligible,
        certificateStatus: summary.certificateStatus,
        certificateId: summary.certificateId,
        certificateIssuedAt: summary.certificateIssuedAt,
      });
    }

    candidates.sort((a, b) => b.overallScore - a.overallScore);

    return res.status(200).json({
      success: true,
      summary: {
        completedCourseCount: candidates.length,
        scoreEligibleCount: candidates.filter((c) => c.isScoreEligible).length,
        below70Count: candidates.filter((c) => !c.isScoreEligible).length,
        issuedCount: candidates.filter(
          (c) => c.certificateEligible && c.certificateStatus === "issued"
        ).length,
        revokedCount: candidates.filter(
          (c) => c.certificateStatus === "revoked"
        ).length,
      },
      certificates: candidates,
    });
  } catch (error) {
    console.error("Admin getCertificates error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load certificate records.",
      error: error.message,
    });
  }
};

// PATCH /api/admin/certificates/:userId — Issue or revoke a student's certificate
const manageCertificateStatus = async (req, res) => {
  try {
    const { userId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    const action = String(req.body.status || "").toLowerCase();
    if (!["issued", "revoked", "pending"].includes(action)) {
      return res.status(400).json({
        success: false,
        message: "Status must be issued, revoked, or pending.",
      });
    }

    const progress = await Progress.findOne({ user: userId });
    if (!progress) {
      return res.status(404).json({
        success: false,
        message: "Student progress record not found.",
      });
    }

    const summary = summarizeProgress(progress);

    if (action === "issued") {
      if (!summary.courseCompleted || summary.overallScore < 70 || !summary.hasPaid) {
        return res.status(400).json({
          success: false,
          message:
            "Student must complete all 10 quizzes, score >=70%, and have verified payment before issuing a certificate.",
        });
      }

      if (!progress.certificateId) {
        progress.certificateId = generateCertificateId();
      }
      if (!progress.certificateIssuedAt) {
        progress.certificateIssuedAt = new Date();
      }
    }

    progress.certificateStatus = action;
    await progress.save();

    return res.status(200).json({
      success: true,
      message: `Certificate status updated to ${action}.`,
      certificateId: progress.certificateId,
      certificateStatus: progress.certificateStatus,
      certificateIssuedAt: progress.certificateIssuedAt,
    });
  } catch (error) {
    console.error("Admin manageCertificateStatus error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update certificate status.",
      error: error.message,
    });
  }
};

// GET /api/admin/reports — Lesson stats, quiz-wise averages, student performance, certificates & date-wise registrations
const getAdminReports = async (req, res) => {
  try {
    const fromParam = req.query.from ? new Date(String(req.query.from)) : null;
    const toParam = req.query.to ? new Date(String(req.query.to)) : null;

    const [students, progressDocs, learnedAgg] = await Promise.all([
      User.find({ role: "student" })
        .sort({ createdAt: 1 })
        .select("-password")
        .lean(),
      Progress.find().lean(),
      UserWord.aggregate([
        { $match: { status: "learned" } },
        { $group: { _id: "$user", count: { $sum: 1 } } },
      ]),
    ]);

    const progressMap = new Map(progressDocs.map((p) => [String(p.user), p]));
    const learnedMap = new Map(learnedAgg.map((r) => [String(r._id), r.count]));

    // 1. Lesson completion & 2. Quiz-wise average score
    const lessonCompletionStats = LESSON_CATALOG.map((meta) => {
      let unlockedCount = 0;
      let allDaysCompletedCount = 0;
      let quizCompletedCount = 0;
      const quizScores = [];

      for (const s of students) {
        const p = progressMap.get(String(s._id));
        if (!p) continue;

        if ((p.unlockedLessons || [1]).includes(meta.lessonNumber)) {
          unlockedCount++;
        }

        const completedDaysInLesson = new Set(
          (p.completedDays || [])
            .filter(
              (d) =>
                d.lessonNumber === meta.lessonNumber &&
                (d.isCompleted ||
                  (d.activities?.wordsCompleted &&
                    d.activities?.storyCompleted &&
                    d.activities?.writingCompleted))
            )
            .map((d) => d.dayNumber)
        ).size;

        if (completedDaysInLesson === 10) {
          allDaysCompletedCount++;
        }

        const quiz = (p.finalQuizzes || []).find(
          (q) => q.lessonNumber === meta.lessonNumber && q.isCompleted
        );
        if (quiz) {
          quizCompletedCount++;
          quizScores.push(quiz);
        }
      }

      const avgScore =
        quizScores.length > 0
          ? Number(
              (
                quizScores.reduce((sum, q) => sum + q.score, 0) /
                quizScores.length
              ).toFixed(2)
            )
          : 0;

      const avgPercentage =
        quizScores.length > 0
          ? Number(
              (
                quizScores.reduce((sum, q) => sum + q.percentage, 0) /
                quizScores.length
              ).toFixed(2)
            )
          : 0;

      const highestScore =
        quizScores.length > 0
          ? Math.max(...quizScores.map((q) => q.score))
          : 0;
      const lowestScore =
        quizScores.length > 0
          ? Math.min(...quizScores.map((q) => q.score))
          : 0;
      const pass70Count = quizScores.filter((q) => q.percentage >= 70).length;

      return {
        lessonNumber: meta.lessonNumber,
        title: meta.title,
        unlockedCount,
        allDaysCompletedCount,
        quizCompletedCount,
        averageScore: avgScore,
        averagePercentage: avgPercentage,
        highestScore,
        lowestScore,
        pass70Count,
      };
    });

    // 3. Student performance report + 4. Certificate statistics
    let courseCompletedCount = 0;
    let eligibleCount = 0;
    let issuedCount = 0;
    let revokedCount = 0;
    let below70Count = 0;

    const studentPerformanceReport = students.map((s) => {
      const uid = String(s._id);
      const p = progressMap.get(uid);
      const summary = summarizeProgress(p);
      const wordsLearned = learnedMap.get(uid) || 0;

      if (summary.courseCompleted) {
        courseCompletedCount++;
        if (summary.isScoreEligible) {
          eligibleCount++;
        } else {
          below70Count++;
        }
        if (summary.certificateStatus === "revoked") {
          revokedCount++;
        } else if (summary.certificateEligible) {
          issuedCount++;
        }
      }

      return {
        id: s._id,
        name: s.name,
        email: s.email,
        createdAt: s.createdAt,
        isSuspended: Boolean(s.isSuspended),
        wordsLearned,
        completedDaysCount: summary.completedDaysCount,
        completedLessonsCount: summary.completedLessonsCount,
        completedQuizCount: summary.completedQuizCount,
        overallScore: summary.overallScore,
        hasPaid: summary.hasPaid,
        courseCompleted: summary.courseCompleted,
        certificateStatus: summary.courseCompleted
          ? summary.certificateStatus === "revoked"
            ? "revoked"
            : summary.certificateEligible
              ? "issued"
              : summary.isScoreEligible
                ? "pending_payment"
                : "below_70"
          : "locked",
      };
    });

    // 5. Date-wise student registration report
    const regByDateMap = new Map();
    for (const s of students) {
      if (!s.createdAt) continue;
      const d = new Date(s.createdAt);
      if (fromParam && !isNaN(fromParam.getTime()) && d < fromParam) continue;
      if (toParam && !isNaN(toParam.getTime())) {
        const endOfDay = new Date(toParam);
        endOfDay.setHours(23, 59, 59, 999);
        if (d > endOfDay) continue;
      }

      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
        d.getDate()
      ).padStart(2, "0")}`;

      regByDateMap.set(key, (regByDateMap.get(key) || 0) + 1);
    }

    let runningTotal = 0;
    const registrationReport = Array.from(regByDateMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, count]) => {
        runningTotal += count;
        return {
          date,
          count,
          cumulative: runningTotal,
        };
      });

    return res.status(200).json({
      success: true,
      totals: {
        totalRegisteredStudents: students.length,
        activeStudents: students.filter((s) => !s.isSuspended).length,
        suspendedStudents: students.filter((s) => s.isSuspended).length,
        paidStudents: studentPerformanceReport.filter((s) => s.hasPaid).length,
      },
      lessonCompletionStats,
      certificateStats: {
        courseCompletedCount,
        eligibleCount,
        issuedCount,
        revokedCount,
        below70Count,
      },
      studentPerformanceReport,
      registrationReport,
    });
  } catch (error) {
    console.error("Admin reports error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to generate admin reports.",
      error: error.message,
    });
  }
};

// Normalize and validate MCQ payload for Admin Quiz Management
const parseQuizQuestionPayload = (body) => {
  const lessonNumber = Number(body.lessonNumber);
  const question =
    typeof body.question === "string" ? body.question.trim() : "";
  const explanation =
    typeof body.explanation === "string" ? body.explanation.trim() : "";
  const isActive =
    typeof body.isActive === "boolean" ? body.isActive : true;
  const correctOptionIndex = Number(body.correctOptionIndex);

  if (!Number.isInteger(lessonNumber) || lessonNumber < 1 || lessonNumber > 10) {
    return { error: "Lesson number must be between 1 and 10." };
  }

  if (!question || question.length < 2) {
    return { error: "Question text must be at least 2 characters." };
  }

  if (!Array.isArray(body.options) || body.options.length !== 4) {
    return { error: "Exactly 4 MCQ options are required." };
  }

  const cleanedOptions = body.options.map((opt) =>
    typeof opt === "string"
      ? opt.trim()
      : typeof opt?.text === "string"
        ? opt.text.trim()
        : ""
  );

  if (cleanedOptions.some((text) => !text)) {
    return { error: "All 4 MCQ options must be non-empty." };
  }

  const uniqueCount = new Set(cleanedOptions.map((t) => t.toLowerCase())).size;
  if (uniqueCount !== 4) {
    return { error: "All 4 MCQ options must be unique." };
  }

  if (
    !Number.isInteger(correctOptionIndex) ||
    correctOptionIndex < 0 ||
    correctOptionIndex > 3
  ) {
    return { error: "Correct answer index must be between 0 and 3 (Option A–D)." };
  }

  return {
    data: {
      lessonNumber,
      question,
      options: cleanedOptions.map((text) => ({
        _id: new mongoose.Types.ObjectId(),
        text,
      })),
      correctOptionIndex,
      explanation,
      isActive,
    },
  };
};

// GET /api/admin/quiz-questions — List custom MCQ questions + lesson counts
const getQuizQuestions = async (req, res) => {
  try {
    const lessonParam = req.query.lesson ? Number(req.query.lesson) : null;
    const statusParam = String(req.query.status || "all").toLowerCase();
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";

    const countsAgg = await QuizQuestion.aggregate([
      {
        $group: {
          _id: "$lessonNumber",
          total: { $sum: 1 },
          active: { $sum: { $cond: ["$isActive", 1, 0] } },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const lessonCounts = LESSON_CATALOG.map((meta) => {
      const found = countsAgg.find((c) => c._id === meta.lessonNumber);
      return {
        lessonNumber: meta.lessonNumber,
        title: meta.title,
        total: found ? found.total : 0,
        active: found ? found.active : 0,
      };
    });

    const filter = {};
    if (lessonParam && Number.isInteger(lessonParam)) {
      filter.lessonNumber = lessonParam;
    }
    if (statusParam === "active") {
      filter.isActive = true;
    } else if (statusParam === "inactive") {
      filter.isActive = false;
    }
    if (q) {
      const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escaped, "i");
      filter.$or = [{ question: regex }, { "options.text": regex }];
    }

    const questions = await QuizQuestion.find(filter)
      .sort({ lessonNumber: 1, createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      total: questions.length,
      lessonCounts,
      questions,
    });
  } catch (error) {
    console.error("Admin getQuizQuestions error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load quiz questions.",
      error: error.message,
    });
  }
};

// POST /api/admin/quiz-questions — Add a new MCQ question
const createQuizQuestion = async (req, res) => {
  try {
    const parsed = parseQuizQuestionPayload(req.body);
    if (parsed.error) {
      return res.status(400).json({
        success: false,
        message: parsed.error,
      });
    }

    const created = await QuizQuestion.create({
      ...parsed.data,
      createdBy: req.user?.id || null,
    });

    return res.status(201).json({
      success: true,
      message: "Quiz question added successfully!",
      question: created,
    });
  } catch (error) {
    console.error("Admin createQuizQuestion error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create quiz question.",
      error: error.message,
    });
  }
};

// PUT /api/admin/quiz-questions/:id — Edit an existing MCQ question
const updateQuizQuestion = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid question ID.",
      });
    }

    const existing = await QuizQuestion.findById(id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Quiz question not found.",
      });
    }

    const parsed = parseQuizQuestionPayload(req.body);
    if (parsed.error) {
      return res.status(400).json({
        success: false,
        message: parsed.error,
      });
    }

    // Preserve option _id values by index when editing so existing labels stay stable
    const updatedOptions = parsed.data.options.map((opt, idx) => ({
      _id: existing.options?.[idx]?._id || opt._id,
      text: opt.text,
    }));

    existing.lessonNumber = parsed.data.lessonNumber;
    existing.question = parsed.data.question;
    existing.options = updatedOptions;
    existing.correctOptionIndex = parsed.data.correctOptionIndex;
    existing.explanation = parsed.data.explanation;
    existing.isActive = parsed.data.isActive;

    await existing.save();

    return res.status(200).json({
      success: true,
      message: "Quiz question updated successfully!",
      question: existing,
    });
  } catch (error) {
    console.error("Admin updateQuizQuestion error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update quiz question.",
      error: error.message,
    });
  }
};

// DELETE /api/admin/quiz-questions/:id — Delete a quiz question
const deleteQuizQuestion = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid question ID.",
      });
    }

    const deleted = await QuizQuestion.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Quiz question not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Quiz question deleted successfully!",
    });
  } catch (error) {
    console.error("Admin deleteQuizQuestion error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete quiz question.",
      error: error.message,
    });
  }
};

module.exports = {
  getAdminOverview,
  getAdminCurriculum,
  getStudents,
  getStudentDetails,
  updateStudentStatus,
  getPayments,
  verifyPayment,
  getCertificates,
  manageCertificateStatus,
  getAdminReports,
  getQuizQuestions,
  createQuizQuestion,
  updateQuizQuestion,
  deleteQuizQuestion,
};
