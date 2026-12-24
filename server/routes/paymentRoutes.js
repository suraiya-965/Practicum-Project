const express = require("express");
const router = express.Router();

const {
  getPaymentStatus,
  processDemoPayment,
} = require("../controllers/paymentController");

const { protect } = require("../middleware/auth");

// Get current user's payment status & receipt
router.get("/status", protect, getPaymentStatus);

// Process simulated/demo payment (bKash, Nagad, Card)
router.post("/checkout", protect, processDemoPayment);

module.exports = router;

