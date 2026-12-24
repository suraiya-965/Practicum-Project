"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import ThemeToggle from "@/components/theme-toggle";
import WordSearchModal from "@/components/word-search-modal";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

const lessonMeta = [
  { id: 1, level: "Beginner", title: "Basic Vocabulary", range: "1–100" },
  { id: 2, level: "Beginner", title: "Everyday Vocabulary", range: "101–200" },
  { id: 3, level: "Elementary", title: "Essential English", range: "201–300" },
  { id: 4, level: "Elementary", title: "Daily Communication", range: "301–400" },
  { id: 5, level: "Intermediate", title: "Practical Vocabulary", range: "401–500" },
  { id: 6, level: "Intermediate", title: "Growing Vocabulary", range: "501–600" },
  { id: 7, level: "Upper-Intermediate", title: "Advanced Communication", range: "601–700" },
  { id: 8, level: "Upper-Intermediate", title: "Fluent Expression", range: "701–800" },
  { id: 9, level: "Advanced", title: "Academic Vocabulary", range: "801–900" },
  { id: 10, level: "Advanced", title: "Master Vocabulary", range: "901–1000" },
];

type QuizFilter = "all" | "ready" | "completed" | "locked";

interface LessonProgress {
  lessonNumber: number;
  isUnlocked: boolean;
  requiresPayment?: boolean;
  completedDays: number;
  completedDayNumbers: number[];
  isQuizUnlocked: boolean;
  isQuizCompleted: boolean;
  quizScore: number | null;
  quizPercentage: number | null;
}

interface UserProgress {
  lessons: LessonProgress[];
  unlockedLessons: number[];
  hasPaid?: boolean;
  paymentRequiredForLesson6?: boolean;
  totalObtainedMarks: number;
  totalFullMarks: number;
  overallScore: number;
  completedQuizCount: number;
  courseCompleted: boolean;
  certificateEligible: boolean;
}

export default function QuizzesPage() {
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [filter, setFilter] = useState<QuizFilter>("all");
  const [userProgress, setUserProgress] = useState<UserProgress | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchProgress = async () => {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          window.location.href = "/login";
          return;
        }

        const response = await fetch(`${API_URL}/users/progress`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data.message || "Failed to load quiz progress.");
        }

        setUserProgress(data);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProgress();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/";
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-white dark:bg-slate-950">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
          <p className="mt-4 font-semibold text-slate-600 dark:text-slate-300">
            Loading your quizzes...
          </p>
        </div>
      </main>
    );
  }

  if (error || !userProgress) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-white px-5 dark:bg-slate-950">
        <div className="max-w-md rounded-2xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-900 dark:bg-red-950/30">
          <p className="text-lg font-bold text-red-600 dark:text-red-400">
            Unable to load your quizzes
          </p>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            {error || "Please log in and try again."}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 rounded-full bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
          >
            Try Again
          </button>
        </div>
      </main>
    );
  }

  // Classify each lesson quiz state
  const quizItems = lessonMeta.map((meta) => {
    const progress = userProgress.lessons.find(
      (item) => item.lessonNumber === meta.id
    );

    const status: Exclude<QuizFilter, "all"> = progress?.isQuizCompleted
      ? "completed"
      : progress?.isQuizUnlocked
        ? "ready"
        : "locked";

    return {
      meta,
      progress,
      status,
    };
  });

  const readyCount = quizItems.filter((i) => i.status === "ready").length;
  const completedCount = quizItems.filter((i) => i.status === "completed").length;
  const lockedCount = quizItems.filter((i) => i.status === "locked").length;
  const remainingQuizzes = 10 - completedCount;

  const filteredItems =
    filter === "all"
      ? quizItems
      : quizItems.filter((item) => item.status === filter);

  const filterTabs: { key: QuizFilter; label: string; count: number }[] = [
    { key: "all", label: "All", count: quizItems.length },
    { key: "ready", label: "Ready", count: readyCount },
    { key: "completed", label: "Completed", count: completedCount },
    { key: "locked", label: "Locked", count: lockedCount },
  ];

  const certificateLabel = userProgress.certificateEligible
    ? "Eligible ✓"
    : userProgress.courseCompleted
      ? "Below 70%"
      : "70% Goal";

  return (
    <main className="min-h-screen bg-white text-slate-900 transition-colors duration-300 dark:bg-slate-950 dark:text-white">
      {/* NAVBAR */}
      <header className="border-b border-slate-100 bg-white transition-colors duration-300 dark:border-slate-800 dark:bg-slate-900">
        <nav className="mx-auto flex max-w-[1500px] items-center justify-between gap-4 px-5 py-3 md:px-10 lg:px-14">
          <Link href="/dashboard" className="shrink-0">
            <Image
              src="/images/logo.png"
              alt="English Janala"
              width={550}
              height={183}
              priority
              className="h-auto w-[210px] sm:w-[280px] lg:w-[390px]"
            />
          </Link>

          <div className="flex items-center gap-2 sm:gap-4 lg:gap-6">
            <Link
              href="/dashboard"
              className="rounded-xl border-2 border-blue-600 px-4 py-2.5 text-sm font-bold text-blue-600 transition hover:bg-blue-50 dark:border-blue-400 dark:text-blue-400 dark:hover:bg-slate-800 sm:px-6 sm:text-base"
            >
              Dashboard
            </Link>

            <Link
              href="/lessons"
              className="rounded-xl border-2 border-blue-600 px-4 py-2.5 text-sm font-bold text-blue-600 transition hover:bg-blue-50 dark:border-blue-400 dark:text-blue-400 dark:hover:bg-slate-800 sm:px-6 sm:text-base"
            >
              Lessons
            </Link>

            <Link
              href="/quizzes"
              className="rounded-full border-2 border-blue-600 bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-blue-700 dark:border-blue-500 dark:bg-blue-500 dark:hover:bg-blue-600 sm:px-6 sm:text-base"
            >
              Quizzes
            </Link>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-xl text-blue-600 transition hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-slate-800"
            >
              🔍
            </button>

            <ThemeToggle />

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen(!profileOpen)}
                aria-label="Profile menu"
                className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-blue-100 text-xl transition hover:bg-blue-50 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                👤
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-14 z-50 w-48 rounded-xl border border-slate-100 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                  <Link
                    href="/profile"
                    onClick={() => setProfileOpen(false)}
                    className="block rounded-lg px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-blue-50 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    My Profile
                  </Link>

                  <div className="my-1 border-t border-slate-100 dark:border-slate-700" />

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full rounded-lg px-4 py-3 text-left text-sm font-bold text-red-600 transition hover:bg-red-50 dark:hover:bg-slate-800"
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </nav>
      </header>

      {/* MAIN CONTENT */}
      <WordSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
      />
      <section className="mx-auto max-w-[1500px] px-5 py-8 md:px-10 lg:px-14">
        {/* PAGE TITLE */}
        <div className="mb-8 flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-50 text-3xl dark:bg-slate-800">
            📝
          </div>

          <div>
            <h1 className="text-3xl font-extrabold text-[#10234d] dark:text-white">
              Quizzes
            </h1>

            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 sm:text-base">
              Track your lesson review quizzes, aggregate score, and certificate eligibility.
            </p>
          </div>
        </div>

        {/* 4 SUMMARY CARDS */}
        <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="flex items-center gap-4 rounded-2xl border border-blue-100 bg-blue-50/80 p-5 dark:border-blue-900/60 dark:bg-slate-900">
            <span className="text-3xl">📋</span>
            <div>
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                Completed Quizzes
              </p>
              <h2 className="text-2xl font-extrabold text-[#10234d] dark:text-white">
                {userProgress.completedQuizCount}/10
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-purple-100 bg-purple-50/80 p-5 dark:border-purple-900/60 dark:bg-slate-900">
            <span className="text-3xl">🏆</span>
            <div>
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                Aggregate Score
              </p>
              <h2 className="text-2xl font-extrabold text-purple-700 dark:text-purple-400">
                {userProgress.overallScore}%
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-emerald-100 bg-emerald-50/80 p-5 dark:border-emerald-900/60 dark:bg-slate-900">
            <span className="text-3xl">✅</span>
            <div>
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                Total Marks
              </p>
              <h2 className="text-2xl font-extrabold text-[#10234d] dark:text-white">
                {userProgress.totalObtainedMarks}/{userProgress.totalFullMarks}
              </h2>
            </div>
          </div>

          <div
            className={`flex items-center gap-4 rounded-2xl border p-5 dark:bg-slate-900 ${
              userProgress.certificateEligible
                ? "border-emerald-200 bg-emerald-50/90 dark:border-emerald-800"
                : "border-orange-100 bg-orange-50/80 dark:border-orange-900/60"
            }`}
          >
            <span className="text-3xl">
              {userProgress.certificateEligible ? "🎓" : "🎯"}
            </span>
            <div>
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                Certificate Status
              </p>
              <h2
                className={`text-xl font-extrabold sm:text-2xl ${
                  userProgress.certificateEligible
                    ? "text-emerald-700 dark:text-emerald-400"
                    : "text-orange-700 dark:text-orange-400"
                }`}
              >
                {certificateLabel}
              </h2>
            </div>
          </div>
        </div>

        {/* AGGREGATE PERFORMANCE & 70% THRESHOLD BANNER */}
        <div className="mb-8 rounded-2xl border border-purple-100 bg-purple-50/90 p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-extrabold text-[#10234d] dark:text-white">
                🏆 Course Quiz Performance &amp; Certificate Goal
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {userProgress.certificateEligible
                  ? "Congratulations! You completed all 10 quizzes with ≥70% and qualify for the certificate."
                  : userProgress.courseCompleted
                    ? "Course completed. A minimum aggregate score of 70% is required for certificate eligibility."
                    : `Complete ${remainingQuizzes} more ${remainingQuizzes === 1 ? "quiz" : "quizzes"} and maintain an overall average of 70% or higher to qualify for your certificate.`}
              </p>
            </div>

            <div className="shrink-0 text-left sm:text-right">
              <p className="text-3xl font-extrabold text-purple-700 dark:text-purple-400">
                {userProgress.overallScore}%
              </p>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Target: 70% Minimum
              </p>
            </div>
          </div>

          {/* Progress bar with 70% threshold marker */}
          <div className="relative mt-5">
            <div className="h-3.5 overflow-hidden rounded-full bg-purple-100 dark:bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  userProgress.overallScore >= 70
                    ? "bg-gradient-to-r from-purple-600 to-emerald-500"
                    : "bg-gradient-to-r from-blue-600 to-purple-600"
                }`}
                style={{
                  width: `${Math.min(userProgress.overallScore, 100)}%`,
                }}
              />
            </div>

            {/* 70% marker */}
            <div
              className="pointer-events-none absolute -top-1 flex flex-col items-center"
              style={{ left: "70%", transform: "translateX(-50%)" }}
            >
              <div className="h-5 w-0.5 rounded bg-[#10234d]/70 dark:bg-white/80" />
              <span className="mt-1 rounded bg-white px-1.5 py-0.5 text-[10px] font-bold text-[#10234d] shadow-xs dark:bg-slate-800 dark:text-white">
                70%
              </span>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 sm:text-sm">
            <span>
              Total Marks: {userProgress.totalObtainedMarks}/
              {userProgress.totalFullMarks}
            </span>
            <span>
              Ready now: {readyCount} • Completed: {completedCount} • Locked:{" "}
              {lockedCount}
            </span>
          </div>
        </div>

        {/* FILTER TABS */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-xl font-extrabold text-[#10234d] dark:text-white">
            Lesson Quizzes
          </h2>

          <div className="flex flex-wrap gap-2">
            {filterTabs.map((tab) => {
              const active = filter === tab.key;
              return (
                <button
                  type="button"
                  key={tab.key}
                  onClick={() => setFilter(tab.key)}
                  className={`rounded-full px-4 py-2 text-xs font-bold transition sm:text-sm ${
                    active
                      ? "bg-blue-600 text-white shadow-sm dark:bg-blue-500"
                      : "border border-slate-200 bg-slate-50 text-slate-600 hover:border-blue-300 hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              );
            })}
          </div>
        </div>

        {/* 10 LESSON QUIZ CARDS */}
        {filteredItems.length === 0 ? (
          <div className="mb-8 rounded-2xl border border-slate-200 bg-slate-50 p-10 text-center dark:border-slate-800 dark:bg-slate-900">
            <p className="text-base font-bold text-slate-700 dark:text-slate-200">
              No quizzes in the &ldquo;{filter}&rdquo; category right now.
            </p>
            <button
              type="button"
              onClick={() => setFilter("all")}
              className="mt-4 rounded-full bg-blue-600 px-5 py-2 text-sm font-bold text-white hover:bg-blue-700"
            >
              Show All Quizzes
            </button>
          </div>
        ) : (
          <div className="mb-10 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredItems.map(({ meta, progress, status }) => {
              const completedDays = progress?.completedDays ?? 0;
              const isUnlocked = Boolean(progress?.isUnlocked);
              const score = progress?.quizScore ?? 0;
              const percentage = progress?.quizPercentage ?? 0;

              return (
                <div
                  key={meta.id}
                  className={`flex flex-col justify-between rounded-2xl border-2 p-5 shadow-sm transition ${
                    status === "completed"
                      ? "border-emerald-200 bg-gradient-to-br from-emerald-50/70 to-white dark:border-emerald-900/70 dark:from-emerald-950/30 dark:to-slate-900"
                      : status === "ready"
                        ? "border-blue-300 bg-gradient-to-br from-blue-50/80 to-indigo-50/40 shadow-md hover:-translate-y-0.5 dark:border-blue-700 dark:from-blue-950/40 dark:to-slate-900"
                        : "border-slate-200 bg-slate-50/80 opacity-90 dark:border-slate-800 dark:bg-slate-900/60"
                  }`}
                >
                  <div>
                    {/* Top Row */}
                    <div className="mb-4 flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl ${
                            status === "completed"
                              ? "bg-emerald-100 dark:bg-emerald-950"
                              : status === "ready"
                                ? "bg-blue-100 dark:bg-blue-950"
                                : "bg-slate-200/80 dark:bg-slate-800"
                          }`}
                        >
                          {status === "completed"
                            ? "🏅"
                            : status === "ready"
                              ? "📝"
                              : "🔒"}
                        </div>

                        <div>
                          <p className="text-xs font-bold uppercase tracking-wide text-blue-600 dark:text-blue-400">
                            Lesson {meta.id} · {meta.level}
                          </p>
                          <h3 className="mt-0.5 text-lg font-extrabold text-[#10234d] dark:text-white">
                            {meta.title}
                          </h3>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${
                          status === "completed"
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                            : status === "ready"
                              ? "bg-blue-600 text-white dark:bg-blue-500"
                              : "bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                        }`}
                      >
                        {status === "completed"
                          ? "✓ Completed"
                          : status === "ready"
                            ? "Ready"
                            : "Locked"}
                      </span>
                    </div>

                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Words {meta.range} • 20 MCQs • No individual pass mark
                    </p>

                    {/* Body by state */}
                    {status === "completed" && (
                      <div className="mt-4 rounded-xl border border-emerald-100 bg-white/90 p-4 dark:border-emerald-900/50 dark:bg-slate-900/80">
                        <div className="flex items-end justify-between gap-2">
                          <div>
                            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                              Your Score
                            </p>
                            <p className="mt-0.5 text-2xl font-extrabold text-[#10234d] dark:text-white">
                              {score}
                              <span className="text-base font-bold text-slate-400">
                                /20
                              </span>
                            </p>
                          </div>

                          <span
                            className={`text-2xl font-extrabold ${
                              percentage >= 70
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-orange-600 dark:text-orange-400"
                            }`}
                          >
                            {percentage}%
                          </span>
                        </div>

                        <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          <div
                            className={`h-full rounded-full ${
                              percentage >= 70
                                ? "bg-emerald-500"
                                : "bg-orange-500"
                            }`}
                            style={{ width: `${Math.min(percentage, 100)}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {status === "ready" && (
                      <div className="mt-4 rounded-xl border border-blue-100 bg-white/90 p-4 dark:border-blue-900/50 dark:bg-slate-900/80">
                        <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                          ✓ All 10 days completed!
                        </p>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                          20 random Bangla meaning MCQs from this lesson&apos;s 100 words.
                        </p>
                      </div>
                    )}

                    {status === "locked" && (
                      <div className="mt-4 rounded-xl border border-slate-200/80 bg-white/70 p-4 dark:border-slate-800 dark:bg-slate-900/60">
                        {isUnlocked ? (
                          <>
                            <div className="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300">
                              <span>Complete all 10 days to unlock</span>
                              <span>{completedDays}/10</span>
                            </div>
                            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                              <div
                                className="h-full rounded-full bg-blue-500"
                                style={{ width: `${completedDays * 10}%` }}
                              />
                            </div>
                          </>
                        ) : progress?.requiresPayment ? (
                          <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                            {meta.id === 6 &&
                            userProgress.paymentRequiredForLesson6
                              ? "Lesson 5 completed! Complete payment (৳499) to unlock Lesson 6."
                              : "One-time payment (৳499) required for Lessons 6–10."}
                          </p>
                        ) : (
                          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                            Complete Lesson {meta.id - 1} quiz to unlock Lesson{" "}
                            {meta.id}.
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Footer Action */}
                  <div className="mt-5">
                    {status === "completed" && (
                      <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                        <span>No retake available</span>
                        <span>
                          {meta.id < 10
                            ? `Lesson ${meta.id + 1} unlocked`
                            : "Final lesson done"}
                        </span>
                      </div>
                    )}

                    {status === "ready" && (
                      <Link
                        href={`/lessons/quiz/${meta.id}`}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700"
                      >
                        Start 20-Question Quiz →
                      </Link>
                    )}

                    {status === "locked" &&
                      (isUnlocked ? (
                        <Link
                          href="/lessons"
                          className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-blue-600 px-5 py-2.5 text-sm font-bold text-blue-600 transition hover:bg-blue-50 dark:border-blue-400 dark:text-blue-400 dark:hover:bg-slate-800"
                        >
                          Continue Days in Lesson {meta.id} →
                        </Link>
                      ) : meta.id === 6 &&
                        userProgress.paymentRequiredForLesson6 ? (
                        <Link
                          href="/payment"
                          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-pink-600 to-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:opacity-95"
                        >
                          👑 Unlock via Payment (৳499) →
                        </Link>
                      ) : progress?.requiresPayment ? (
                        <Link
                          href="/payment"
                          className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-amber-400 bg-amber-50 px-5 py-2.5 text-sm font-bold text-amber-800 transition hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                        >
                          👑 Payment Required
                        </Link>
                      ) : (
                        <div className="flex w-full items-center justify-center rounded-xl bg-slate-200/80 px-5 py-2.5 text-sm font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                          🔒 Locked
                        </div>
                      ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* QUICK RULES STRIP */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-3 text-sm font-extrabold uppercase tracking-wide text-[#10234d] dark:text-white">
            Quiz Rules
          </h3>
          <div className="grid grid-cols-1 gap-3 text-sm text-slate-600 dark:text-slate-300 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex items-center gap-2.5 rounded-xl bg-white p-3 dark:bg-slate-800/70">
              <span>🎲</span>
              <span>20 random MCQs per lesson</span>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl bg-white p-3 dark:bg-slate-800/70">
              <span>1️⃣</span>
              <span>1 attempt per lesson quiz</span>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl bg-white p-3 dark:bg-slate-800/70">
              <span>🔓</span>
              <span>Submitting unlocks the next lesson</span>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl bg-white p-3 dark:bg-slate-800/70">
              <span>🎓</span>
              <span>70% aggregate needed for certificate</span>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="mt-12 border-t border-slate-100 py-6 text-center text-sm text-slate-500 dark:border-slate-800">
        © 2026 English Janala. All rights reserved.
      </footer>
    </main>
  );
}

