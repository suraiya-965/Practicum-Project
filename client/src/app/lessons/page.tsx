
"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import ThemeToggle from "@/components/theme-toggle";
import WordSearchModal from "@/components/word-search-modal";

const API_URL = "http://localhost:5000/api";

const lessons = [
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

export default function LessonsPage() {
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [selectedLesson, setSelectedLesson] = useState(1);

  const [userProgress, setUserProgress] =
    useState<UserProgress | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch real progress from backend
  useEffect(() => {
    const fetchProgress = async () => {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          window.location.href = "/login";
          return;
        }

        const response = await fetch(
          `${API_URL}/users/progress`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to load progress."
          );
        }

        setUserProgress(data);

        const firstUnlockedLesson =
          data.unlockedLessons?.[0] || 1;

        setSelectedLesson(firstUnlockedLesson);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong."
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

  const currentLesson =
    lessons.find((lesson) => lesson.id === selectedLesson) ||
    lessons[0];

  const currentLessonProgress =
    userProgress?.lessons.find(
      (item) => item.lessonNumber === selectedLesson
    );

  const completedDays =
    currentLessonProgress?.completedDays || 0;

  const progressPercentage = completedDays * 10;

  // Loading state
  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-white dark:bg-slate-950">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
          <p className="mt-4 font-semibold text-slate-600 dark:text-slate-300">
            Loading your lessons...
          </p>
        </div>
      </main>
    );
  }

  // Error state
  if (error || !userProgress) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-white px-5 dark:bg-slate-950">
        <div className="max-w-md rounded-2xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-900 dark:bg-red-950/30">
          <p className="text-lg font-bold text-red-600">
            Unable to load your progress
          </p>

          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            {error || "Please log in and try again."}
          </p>

          <button
            onClick={() => window.location.reload()}
            className="mt-5 rounded-full bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
          >
            Try Again
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-white text-slate-900 transition-colors duration-300 dark:bg-slate-950 dark:text-white">

      {/* NAVBAR */}
      <header className="border-b border-slate-100 bg-white transition-colors duration-300 dark:border-slate-800 dark:bg-slate-900">
        <nav className="mx-auto flex max-w-[1500px] items-center justify-between gap-4 px-5 py-3 md:px-10 lg:px-14">

          {/* Logo */}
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

          {/* Navigation */}
          <div className="flex items-center gap-2 sm:gap-4 lg:gap-6">

            <Link
              href="/dashboard"
              className="rounded-xl border-2 border-blue-600 px-4 py-2.5 text-sm font-bold text-blue-600 transition hover:bg-blue-50 dark:border-blue-400 dark:text-blue-400 dark:hover:bg-slate-800 sm:px-6 sm:text-base"
            >
              Dashboard
            </Link>

            <Link
              href="/lessons"
              className="rounded-full border-2 border-blue-600 bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-blue-700 dark:border-blue-500 dark:bg-blue-500 dark:hover:bg-blue-600 sm:px-6 sm:text-base"
            >
              Lessons
            </Link>

            <Link
              href="/quizzes"
              className="rounded-xl border-2 border-blue-600 px-4 py-2.5 text-sm font-bold text-blue-600 transition hover:bg-blue-50 dark:border-blue-400 dark:text-blue-400 dark:hover:bg-slate-800 sm:px-6 sm:text-base"
            >
              Quizzes
            </Link>

            {/* Search */}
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
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-3xl dark:bg-slate-800">
            📖
          </div>

          <div>
            <h1 className="text-3xl font-extrabold text-[#10234d] dark:text-white">
              Lessons
            </h1>

            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 sm:text-base">
              A structured 10-lesson vocabulary curriculum with 1,000 essential words.
            </p>
          </div>
        </div>

        {/* SUMMARY CARDS */}
        <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">

          <div className="flex items-center gap-4 rounded-2xl bg-blue-50 p-5 dark:bg-slate-900">
            <span className="text-3xl">📚</span>
            <div>
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                Total Lessons
              </p>
              <h2 className="text-2xl font-extrabold">10</h2>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl bg-emerald-50 p-5 dark:bg-slate-900">
            <span className="text-3xl">📅</span>
            <div>
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                Days per Lesson
              </p>
              <h2 className="text-2xl font-extrabold">10</h2>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl bg-purple-50 p-5 dark:bg-slate-900">
            <span className="text-3xl">🗂️</span>
            <div>
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                Words per Day
              </p>
              <h2 className="text-2xl font-extrabold">10</h2>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl bg-orange-50 p-5 dark:bg-slate-900">
            <span className="text-3xl">🎯</span>
            <div>
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                Total Words
              </p>
              <h2 className="text-2xl font-extrabold">1,000</h2>
            </div>
          </div>

        </div>

        {/* COURSE SCORE */}
        <div className="mb-8 rounded-2xl border border-purple-100 bg-purple-50 p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-extrabold">
                🏆 Course Quiz Performance
              </h2>

              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Completed Quizzes: {userProgress.completedQuizCount}/10
              </p>
              <Link
                href="/quizzes"
                className="mt-2 inline-block text-xs font-bold text-purple-700 hover:underline dark:text-purple-400"
              >
                View All Quizzes →
              </Link>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-3xl font-extrabold text-purple-700 dark:text-purple-400">
                {userProgress.overallScore}%
              </p>

              <p className="text-xs text-slate-500 dark:text-slate-400">
                Aggregate Score
              </p>
            </div>
          </div>

          <div className="mt-4 h-3 overflow-hidden rounded-full bg-purple-100 dark:bg-slate-700">
            <div
              className="h-full rounded-full bg-purple-600 transition-all"
              style={{
                width: `${Math.min(userProgress.overallScore, 100)}%`,
              }}
            />
          </div>

          <p className="mt-3 text-sm font-semibold text-slate-600 dark:text-slate-300">
            Total Marks: {userProgress.totalObtainedMarks}/
            {userProgress.totalFullMarks}
          </p>

          {userProgress.courseCompleted && (
            <p className="mt-2 text-sm font-bold text-green-700 dark:text-green-400">
              ✓ Course Completed!
            </p>
          )}

          {userProgress.certificateEligible && (
            <p className="mt-2 text-sm font-bold text-green-700 dark:text-green-400">
              ✓ You are eligible for the certificate payment process.
            </p>
          )}

          {userProgress.courseCompleted &&
            !userProgress.certificateEligible && (
              <p className="mt-2 text-sm font-semibold text-orange-700 dark:text-orange-400">
                Course completed. A minimum aggregate score of 70% is required for certificate eligibility.
              </p>
            )}
        </div>

        {/* PAYMENT UNLOCK BANNER AFTER LESSON 5 */}
        {userProgress.paymentRequiredForLesson6 && (
          <div className="mb-8 flex flex-col justify-between gap-4 rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-amber-50 via-orange-50 to-pink-50 p-5 shadow-sm dark:border-amber-700 dark:from-amber-950/40 dark:via-slate-900 dark:to-slate-900 sm:flex-row sm:items-center sm:p-6">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-2xl dark:bg-amber-950">
                👑
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-[#10234d] dark:text-white">
                  Unlock Lessons 6–10
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Great job completing Lesson 5! Complete a one-time payment (৳499) via bKash, Nagad, or Card to unlock Lesson 6 and continue through Lesson 10.
                </p>
              </div>
            </div>

            <Link
              href="/payment"
              className="w-fit shrink-0 rounded-full bg-gradient-to-r from-pink-600 to-blue-600 px-6 py-3 text-sm font-bold text-white shadow-md transition hover:opacity-95"
            >
              Proceed to Payment →
            </Link>
          </div>
        )}

        {/* LESSON LAYOUT */}
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">

          {/* LEFT: ALL LESSONS */}
          <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">

            <h2 className="mb-4 flex items-center gap-3 px-2 text-xl font-extrabold">
              <span className="text-2xl text-blue-600">▱</span>
              All Lessons
            </h2>

            <div className="space-y-2">
              {lessons.map((lesson) => {
                const isSelected = selectedLesson === lesson.id;

                const lessonProgress =
                  userProgress.lessons.find(
                    (item) => item.lessonNumber === lesson.id
                  );

                const isUnlocked =
                  lessonProgress?.isUnlocked || false;

                const isQuizCompleted =
                  lessonProgress?.isQuizCompleted || false;

                const requiresPayment =
                  Boolean(lessonProgress?.requiresPayment);

                return (
                  <div key={lesson.id}>
                    {lesson.id === 6 && !userProgress.hasPaid && (
                      <Link
                        href="/payment"
                        className="my-3 flex items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs font-bold text-amber-800 transition hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                      >
                        <span>👑 Lessons 6–10 (৳499)</span>
                        <span className="underline">Unlock →</span>
                      </Link>
                    )}

                    <button
                      type="button"
                      disabled={!isUnlocked}
                      onClick={() => {
                        if (isUnlocked) {
                          setSelectedLesson(lesson.id);
                        }
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl border-l-4 p-3 text-left transition ${
                        isSelected
                          ? "border-blue-600 bg-blue-50 dark:bg-slate-800"
                          : isUnlocked
                            ? "border-transparent bg-slate-50 hover:bg-blue-50 dark:bg-slate-950 dark:hover:bg-slate-800"
                            : "cursor-not-allowed border-transparent bg-slate-100 opacity-60 dark:bg-slate-950"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-xl dark:bg-slate-800">
                          {isUnlocked ? "📖" : "🔒"}
                        </div>

                        <div className="min-w-0">
                          <h3 className="text-sm font-bold">
                            Lesson {lesson.id}
                          </h3>

                          <p className="text-xs text-slate-600 dark:text-slate-400">
                            Words {lesson.range}
                          </p>
                        </div>
                      </div>

                      {isUnlocked ? (
                        <span className="shrink-0 rounded-full bg-green-100 px-2.5 py-1 text-[10px] font-bold text-green-700 dark:bg-green-950 dark:text-green-400">
                          {isQuizCompleted ? "✓ Completed" : "✓ Available"}
                        </span>
                      ) : requiresPayment ? (
                        <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                          👑 Pay
                        </span>
                      ) : (
                        <span className="shrink-0 rounded-full bg-slate-200 px-2.5 py-1 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                          🔒 Locked
                        </span>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </aside>

          {/* RIGHT: SELECTED LESSON */}
          <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">

            {/* LESSON HEADER */}
            <div className="mb-7 flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-blue-50 to-indigo-50 p-5 dark:from-slate-800 dark:to-slate-800 sm:flex-row sm:items-center">

              <div className="flex items-center gap-4">
                <div className="text-5xl">📚</div>

                <div>
                  <p className="font-bold text-blue-600 dark:text-blue-400">
                    Lesson {currentLesson.id} — {currentLesson.level}
                  </p>

                  <h2 className="mt-1 text-2xl font-extrabold text-[#10234d] dark:text-white">
                    {currentLesson.title}
                  </h2>

                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                    Words {currentLesson.range} &nbsp; • &nbsp;
                    10 Days &nbsp; • &nbsp; 100 Words
                  </p>
                </div>
              </div>

              <span className="w-fit rounded-full bg-green-100 px-4 py-2 text-xs font-bold text-green-700 dark:bg-green-950 dark:text-green-400">
                ✓ Available
              </span>
            </div>

            {/* PROGRESS */}
            <div className="mb-8">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-extrabold">Your Progress</h3>

                <p className="font-bold text-green-700 dark:text-green-400">
                  {completedDays}/10 Days Completed
                </p>
              </div>

              <div className="h-3 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                <div
                  className="h-full rounded-full bg-blue-600 transition-all duration-500"
                  style={{
                    width: `${progressPercentage}%`,
                  }}
                />
              </div>

              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Complete all 10 Days to unlock the Lesson Review Quiz.
              </p>
            </div>

            {/* DAY GRID */}
            <div className="mb-8">
              <h3 className="mb-4 flex items-center gap-3 text-lg font-extrabold">
                <span className="text-2xl text-blue-600">▦</span>
                Days in Lesson {currentLesson.id}
              </h3>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">

                {Array.from({ length: 10 }, (_, index) => {
                  const day = index + 1;

                  const isCompleted =
                    currentLessonProgress?.completedDayNumbers.includes(
                      day
                    ) || false;

                  return (
                    <div
                      key={day}
                      className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 shadow-sm transition hover:-translate-y-1 hover:shadow-md dark:border-slate-700 dark:bg-slate-800"
                    >
                      <div className="mb-4 flex items-center justify-between">
                        <h4 className="font-extrabold">
                          Day {day}
                        </h4>

                        <span className="text-lg">
                          {isCompleted ? "✅" : "▶️"}
                        </span>
                      </div>

                      {isCompleted ? (
                        <span className="inline-block rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-700 dark:bg-green-950 dark:text-green-400">
                          ✓ Completed
                        </span>
                      ) : (
                        <span className="inline-block rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                          Available
                        </span>
                      )}

                      <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
                        10 Words
                      </p>

                      <Link
                        href={`/lessons/day/${day}?lesson=${currentLesson.id}`}
                        className="mt-3 inline-block text-sm font-bold text-blue-600 hover:underline dark:text-blue-400"
                      >
                        {isCompleted ? "Review Day →" : "Start Learning →"}
                      </Link>
                    </div>
                  );
                })}

              </div>
            </div>

            {/* LESSON REVIEW QUIZ */}
            <div className="flex flex-col justify-between gap-4 rounded-2xl bg-orange-50 p-5 dark:bg-orange-950/20 sm:flex-row sm:items-center">

              <div className="flex items-center gap-4">
                <div className="text-4xl">📝</div>

                <div>
                  <h3 className="text-lg font-extrabold">
                    Lesson Review Quiz
                  </h3>

                  {currentLessonProgress?.isQuizCompleted ? (
                    <>
                      <p className="mt-1 text-sm font-semibold text-green-700 dark:text-green-400">
                        ✓ Quiz Completed
                      </p>

                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                        Score: {currentLessonProgress.quizScore}/20
                        {" "}({currentLessonProgress.quizPercentage}%)
                      </p>
                    </>
                  ) : currentLessonProgress?.isQuizUnlocked ? (
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                      All 10 Days completed. Your review quiz is ready!
                    </p>
                  ) : (
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                      Complete all 10 Days to unlock the 20-question review quiz.
                    </p>
                  )}

                  <p className="mt-1 text-sm font-semibold text-slate-600 dark:text-slate-300">
                    20 Questions • No individual pass mark
                  </p>
                </div>
              </div>

              {currentLessonProgress?.isQuizCompleted ? (
                <span className="w-fit shrink-0 rounded-full bg-green-100 px-4 py-3 text-sm font-bold text-green-700 dark:bg-green-950 dark:text-green-400">
                  ✓ Completed
                </span>
              ) : currentLessonProgress?.isQuizUnlocked ? (
                <Link
                  href={`/lessons/quiz/${currentLesson.id}`}
                  className="w-fit shrink-0 rounded-full bg-green-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-green-700"
                >
                  ✓ Start 20-Question Quiz
                </Link>
              ) : (
                <span className="w-fit shrink-0 rounded-full bg-orange-100 px-4 py-2 text-sm font-bold text-orange-700 dark:bg-orange-900 dark:text-orange-300">
                  🔒 Locked
                </span>
              )}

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
