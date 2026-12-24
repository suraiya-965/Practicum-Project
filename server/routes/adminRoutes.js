const express = require("express");
const router = express.Router();

const {
  adminLogin,
  getAdminProfile,
  adminLogout,
} = require("../controllers/adminAuthController");

const {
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
} = require("../controllers/adminController");

const { protect, adminOnly } = require("../middleware/auth");

// Public Admin Login endpoint
router.post("/login", adminLogin);

// All routes below require valid JWT + admin role
router.use(protect, adminOnly);

// Admin Auth & Session
router.get("/me", getAdminProfile);
router.post("/logout", adminLogout);

// Admin Dashboard Overview & Activity Monitor
router.get("/overview", getAdminOverview);

// Open Curriculum Explorer (All 10 Lessons & All Words)
router.get("/curriculum", getAdminCurriculum);

// Student Management
router.get("/students", getStudents);
router.get("/students/:id", getStudentDetails);
router.patch("/students/:id/status", updateStudentStatus);

// Payment Management
router.get("/payments", getPayments);
router.patch("/payments/:id/verify", verifyPayment);

// Certificate Management
router.get("/certificates", getCertificates);
router.patch("/certificates/:userId", manageCertificateStatus);

// Reports & Analytics
router.get("/reports", getAdminReports);

// Quiz Management (CRUD)
router.get("/quiz-questions", getQuizQuestions);
router.post("/quiz-questions", createQuizQuestion);
router.put("/quiz-questions/:id", updateQuizQuestion);
router.delete("/quiz-questions/:id", deleteQuizQuestion);

module.exports = router;
