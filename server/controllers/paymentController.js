const crypto = require("crypto");
const Payment = require("../models/Payment");
const Progress = require("../models/Progress");

const COURSE_PRICE_BDT = Number(process.env.COURSE_PRICE_BDT) || 499;
const CURRENCY = "BDT";
const VALID_METHODS = ["bkash", "nagad", "card"];

const generateTransactionId = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randomPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `EJ-${datePart}-${randomPart}`;
};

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

const hasCompletedLesson5Quiz = (progress) => {
  return Boolean(
    progress?.finalQuizzes?.some(
      (quiz) => quiz.lessonNumber === 5 && quiz.isCompleted
    )
  );
};

// GET /api/payment/status
const getPaymentStatus = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const progress = await getOrCreateProgress(userId);

    const payment = progress.hasPaid
      ? await Payment.findOne({ user: userId, status: "completed" }).sort({
          paidAt: -1,
        })
      : null;

    const lesson5Completed = hasCompletedLesson5Quiz(progress);

    return res.status(200).json({
      success: true,
      hasPaid: Boolean(progress.hasPaid),
      price: COURSE_PRICE_BDT,
      currency: CURRENCY,
      lesson5Completed,
      lesson6Unlocked: progress.unlockedLessons.includes(6),
      unlockedLessons: progress.unlockedLessons,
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
    console.error("Get payment status error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch payment status.",
      error: error.message,
    });
  }
};

// POST /api/payment/checkout (Demo / Simulated Payment Gateway)
const processDemoPayment = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const method = String(req.body.method || "").toLowerCase().trim();
    const accountNumber = String(req.body.accountNumber || "").replace(/\s|-/g, "");
    const pinOrCvc = String(req.body.pinOrCvc || "").trim();
    const expiry = String(req.body.expiry || "").trim();
    const cardHolder = String(req.body.cardHolder || "").trim();

    if (!VALID_METHODS.includes(method)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid payment method (bKash, Nagad, or Card).",
      });
    }

    // Validate simulated input fields (never store full card numbers or PINs)
    if (method === "bkash" || method === "nagad") {
      if (!/^01[3-9]\d{8}$/.test(accountNumber)) {
        return res.status(400).json({
          success: false,
          message: `Please enter a valid 11-digit ${
            method === "bkash" ? "bKash" : "Nagad"
          } number (e.g. 017XXXXXXXX).`,
        });
      }

      if (!/^\d{4,6}$/.test(pinOrCvc)) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid 4–6 digit demo PIN.",
        });
      }
    }

    if (method === "card") {
      if (!cardHolder || cardHolder.length < 2) {
        return res.status(400).json({
          success: false,
          message: "Please enter the cardholder name.",
        });
      }

      if (!/^\d{16}$/.test(accountNumber)) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid 16-digit card number.",
        });
      }

      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) {
        return res.status(400).json({
          success: false,
          message: "Please enter expiry date in MM/YY format.",
        });
      }

      if (!/^\d{3,4}$/.test(pinOrCvc)) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid 3–4 digit CVC.",
        });
      }
    }

    const progress = await getOrCreateProgress(userId);

    if (progress.hasPaid) {
      const existingPayment = await Payment.findOne({
        user: userId,
        status: "completed",
      }).sort({ paidAt: -1 });

      return res.status(409).json({
        success: false,
        message: "You have already completed the course payment.",
        hasPaid: true,
        payment: existingPayment,
      });
    }

    const accountLast4 = accountNumber.slice(-4);
    const transactionId = generateTransactionId();
    const paidAt = new Date();

    const payment = await Payment.create({
      user: userId,
      transactionId,
      amount: COURSE_PRICE_BDT,
      currency: CURRENCY,
      method,
      accountLast4,
      purpose: "premium_lessons_6_to_10",
      status: "completed",
      paidAt,
    });

    progress.hasPaid = true;
    progress.paymentId = payment._id;
    progress.paidAt = paidAt;

    const lesson5Completed = hasCompletedLesson5Quiz(progress);
    let lesson6UnlockedNow = false;

    // Unlock Lesson 6 immediately if Lesson 5 final quiz is already completed
    if (lesson5Completed && !progress.unlockedLessons.includes(6)) {
      progress.unlockedLessons.push(6);
      progress.unlockedLessons.sort((a, b) => a - b);
      progress.currentLesson = Math.max(progress.currentLesson, 6);
      progress.currentDay = 1;
      lesson6UnlockedNow = true;
    }

    await progress.save();

    return res.status(201).json({
      success: true,
      message: lesson6UnlockedNow
        ? "Payment successful! Lesson 6 is now unlocked."
        : "Payment successful! Complete Lesson 5 (all 10 days and final quiz) to unlock Lesson 6.",
      hasPaid: true,
      lesson5Completed,
      lesson6Unlocked: progress.unlockedLessons.includes(6),
      lesson6UnlockedNow,
      unlockedLessons: progress.unlockedLessons,
      payment: {
        transactionId: payment.transactionId,
        amount: payment.amount,
        currency: payment.currency,
        method: payment.method,
        accountLast4: payment.accountLast4,
        status: payment.status,
        paidAt: payment.paidAt,
      },
    });
  } catch (error) {
    console.error("Demo payment error:", error);
    return res.status(500).json({
      success: false,
      message: "Payment processing failed. Please try again.",
      error: error.message,
    });
  }
};

module.exports = {
  getPaymentStatus,
  processDemoPayment,
};

