"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import ThemeToggle from "@/components/theme-toggle";
import WordSearchModal from "@/components/word-search-modal";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

const lessonTitles: Record<number, string> = {
  1: "Basic Vocabulary",
  2: "Everyday Vocabulary",
  3: "Essential English",
  4: "Daily Communication",
  5: "Practical Vocabulary",
  6: "Growing Vocabulary",
  7: "Advanced Communication",
  8: "Fluent Expression",
  9: "Academic Vocabulary",
  10: "Master Vocabulary",
};

interface DailyActivities {
  wordsCompleted: boolean;
  storyCompleted: boolean;
  writingCompleted: boolean;
}

interface DaySummary {
  dayNumber: number;
  isCompleted: boolean;
  activities: DailyActivities;
}

interface LessonSummary {
  lessonNumber: number;
  isUnlocked: boolean;
  requiresPayment?: boolean;
  completedDays: number;
  days: DaySummary[];
  isQuizUnlocked: boolean;
  isQuizCompleted: boolean;
  quizScore: number | null;
  quizPercentage: number | null;
}

interface WeakWordItem {
  wordId: string;
  word: string;
  banglaMeaning: string;
  lessonNumber: number;
  dayNumber: number;
}

interface WeeklyActivityItem {
  date: string;
  label: string;
  wordsReviewed: number;
  daysCompleted: number;
  isToday: boolean;
}

interface ProgressResponse {
  userName?: string;
  streak: number;
  wordsLearned: number;
  wordsLearnedToday: number;
  totalWords: number;
  weakWordsCount: number;
  weakWords: WeakWordItem[];
  completedDaysCount: number;
  totalDays: number;
  completedLessonsCount: number;
  weeklyActivity: WeeklyActivityItem[];
  hasPaid: boolean;
  paymentRequiredForLesson6: boolean;
  currentLesson: number;
  currentDay: number;
  todayLearningPlan: {
    dayNumber: number;
    activities: DailyActivities;
    completedActivities: number;
    totalActivities: number;
    progressPercentage: number;
    isCompleted: boolean;
  };
  lessons: LessonSummary[];
  totalObtainedMarks: number;
  totalFullMarks: number;
  overallScore: number;
  completedQuizCount: number;
  courseCompleted: boolean;
  certificateEligible: boolean;
  certificateId?: string | null;
  certificateIssuedAt?: string | null;
}

export default function DashboardPage() {
  const [profileOpen, setProfileOpen] = useState(false);
  const [progressData, setProgressData] = useState<ProgressResponse | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Word Search modal state
  const [searchOpen, setSearchOpen] = useState(false);

  // Fetch dynamic learning progress from backend
  useEffect(() => {
    const fetchLearningProgress = async () => {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          window.location.href = "/login";
          return;
        }

        const response = await fetch(`${API_URL}/users/progress`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          cache: "no-store",
        });

        const data = await response.json().catch(() => ({}));

        if (response.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          window.location.href = "/login";
          return;
        }

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to fetch learning progress."
          );
        }

        setProgressData(data);
      } catch (err) {
        console.error("Dashboard progress error:", err);
        setError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchLearningProgress();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/";
  };

  const displayName = progressData?.userName?.trim() || "Learner";
  const firstName = displayName.split(/\s+/)[0];

  const currentLesson = progressData?.currentLesson ?? 1;
  const currentDay = progressData?.currentDay ?? 1;
  const activities = progressData?.todayLearningPlan?.activities;

  const learningTasks = [
    {
      title: "Learn 10 New Words",
      description: "Master today's flashcards with Bangla meanings",
      time: "10 min",
      icon: "📖",
      key: "wordsCompleted" as const,
      href: `/lessons/day/${currentDay}?lesson=${currentLesson}`,
    },
    {
      title: "Read AI Story",
      description: "Read a Gemini-generated story using all 10 words",
      time: "5 min",
      icon: "✨",
      key: "storyCompleted" as const,
      href: `/lessons/story/${currentDay}?lesson=${currentLesson}`,
    },
    {
      title: "AI Writing Practice",
      description: "Write a paragraph and get instant AI feedback",
      time: "10 min",
      icon: "✍️",
      key: "writingCompleted" as const,
      href: `/lessons/writing/${currentDay}?lesson=${currentLesson}`,
    },
  ];

  const completedTasks = learningTasks.filter(
    (task) => activities?.[task.key] === true
  ).length;
  const dailyProgress = Math.round((completedTasks / learningTasks.length) * 100);

  const streak = progressData?.streak ?? 0;
  const wordsLearned = progressData?.wordsLearned ?? 0;
  const wordsLearnedToday = progressData?.wordsLearnedToday ?? 0;
  const totalWords = progressData?.totalWords ?? 1000;
  const wordPercent = Math.min(100, Math.round((wordsLearned / totalWords) * 100));

  const completedDaysCount = progressData?.completedDaysCount ?? 0;
  const totalDays = progressData?.totalDays ?? 100;
  const daysPercent = Math.min(100, Math.round((completedDaysCount / totalDays) * 100));

  const completedLessonsCount = progressData?.completedLessonsCount ?? 0;
  const completedQuizCount = progressData?.completedQuizCount ?? 0;
  const quizPercent = Math.min(100, Math.round((completedQuizCount / 10) * 100));
  const overallScore = progressData?.overallScore ?? 0;

  const lessons = progressData?.lessons ?? [];
  const unlockedLessons = lessons.filter((lesson) => lesson.isUnlocked);
  const weakWords = progressData?.weakWords ?? [];
  const weakWordsCount = progressData?.weakWordsCount ?? 0;
  const weeklyActivity = progressData?.weeklyActivity ?? [];
  const maxWeeklyWords = Math.max(
    1,
    ...weeklyActivity.map((item) => item.wordsReviewed)
  );
  const totalWeeklyWords = weeklyActivity.reduce(
    (sum, item) => sum + item.wordsReviewed,
    0
  );
  const totalWeeklyDays = weeklyActivity.reduce(
    (sum, item) => sum + item.daysCompleted,
    0
  );

  // Determine smart next URL for any unlocked lesson card
  const getLessonContinueHref = (lesson: LessonSummary) => {
    if (lesson.isQuizUnlocked && !lesson.isQuizCompleted) {
      return `/lessons/quiz/${lesson.lessonNumber}`;
    }
    const nextDay = lesson.days.find((day) => !day.isCompleted);
    return `/lessons/day/${nextDay ? nextDay.dayNumber : 1}?lesson=${lesson.lessonNumber}`;
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-white via-blue-50/30 to-indigo-50/40 text-slate-900 transition-colors duration-300 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 dark:text-white">
      {/* NAVBAR */}
      <header className="border-b border-slate-100 bg-white/95 backdrop-blur transition-colors duration-300 dark:border-slate-800 dark:bg-slate-900/95">
        <nav className="mx-auto flex max-w-[1500px] items-center justify-between gap-4 px-5 py-3 md:px-10 lg:px-14">
          <Link href="/dashboard" className="shrink-0">
            <Image
              src="/images/logo.png"
              alt="English Janala"
              width={550}
              height={183}
              priority
              className="h-auto w-[200px] sm:w-[270px] lg:w-[360px]"
            />
          </Link>

          <div className="flex items-center gap-2 sm:gap-4 lg:gap-5">
            <Link
              href="/dashboard"
              className="rounded-full border-2 border-blue-600 bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-blue-700 dark:border-blue-500 dark:bg-blue-500 dark:hover:bg-blue-600 sm:px-6 sm:text-base"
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
              className="rounded-xl border-2 border-blue-600 px-4 py-2.5 text-sm font-bold text-blue-600 transition hover:bg-blue-50 dark:border-blue-400 dark:text-blue-400 dark:hover:bg-slate-800 sm:px-6 sm:text-base"
            >
              Quizzes
            </Link>

            {/* Working Search Button */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search vocabulary"
              title="Search word flashcard"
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
                <div className="absolute right-0 top-14 z-50 w-52 rounded-xl border border-slate-100 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                  <Link
                    href="/profile"
                    onClick={() => setProfileOpen(false)}
                    className="block rounded-lg px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-blue-50 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    My Profile
                  </Link>

                  <Link
                    href="/payment"
                    onClick={() => setProfileOpen(false)}
                    className="block rounded-lg px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-blue-50 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    {progressData?.hasPaid ? "Payment Receipt" : "Upgrade Plan"}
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

      {/* SINGLE-WORD FLASHCARD SEARCH MODAL */}
      <WordSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
      />

      {/* DASHBOARD CONTENT */}
      <section className="mx-auto max-w-[1500px] px-5 py-8 md:px-10 lg:px-14">
        {/* WELCOME HERO BANNER */}
        <div className="mb-7 flex flex-col justify-between gap-5 rounded-3xl border border-blue-100 bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 p-6 text-white shadow-lg shadow-blue-200/60 dark:border-slate-800 dark:shadow-none sm:flex-row sm:items-center sm:p-8">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur-xs">
                Lesson {currentLesson} · Day {currentDay}
              </span>
              {progressData?.hasPaid ? (
                <span className="rounded-full bg-emerald-400/25 px-3 py-1 text-xs font-bold text-emerald-100">
                  👑 Full Access
                </span>
              ) : (
                <span className="rounded-full bg-amber-400/25 px-3 py-1 text-xs font-bold text-amber-100">
                  Free Plan · Lessons 1–5
                </span>
              )}
            </div>

            <h1 className="text-2xl font-extrabold sm:text-3xl lg:text-4xl">
              {loading
                ? "Welcome back!"
                : `Welcome back, ${firstName}! 👋`}
            </h1>
            <p className="mt-2 max-w-xl text-sm text-blue-100 sm:text-base">
              {wordsLearned === 0
                ? "Start your first 10 words today and build your English vocabulary step by step."
                : `You've learned ${wordsLearned} of ${totalWords} words. Keep your ${streak}-day streak going!`}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap gap-3">
            <Link
              href={`/lessons/day/${currentDay}?lesson=${currentLesson}`}
              className="rounded-2xl bg-white px-6 py-3.5 text-sm font-extrabold text-blue-700 shadow-md transition hover:-translate-y-0.5 hover:bg-blue-50"
            >
              ▶ Resume Day {currentDay}
            </Link>
            <Link
              href="/quizzes"
              className="rounded-2xl border-2 border-white/40 bg-white/10 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-white/20"
            >
              Quizzes
            </Link>
          </div>
        </div>

        {/* ERROR STATE */}
        {error && (
          <div className="mb-7 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
            {error}
          </div>
        )}

        {/* PAYMENT UNLOCK CALLOUT */}
        {progressData?.paymentRequiredForLesson6 && (
          <div className="mb-7 flex flex-col justify-between gap-4 rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-amber-50 via-orange-50 to-pink-50 p-5 shadow-sm dark:border-amber-700 dark:from-amber-950/40 dark:via-slate-900 dark:to-slate-900 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-2xl dark:bg-amber-950">
                👑
              </span>
              <div>
                <h2 className="text-base font-extrabold text-[#10234d] dark:text-white">
                  Lesson 5 Completed! Unlock Lessons 6–10
                </h2>
                <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
                  Complete a one-time payment (৳499) via bKash, Nagad, or Card to unlock the rest of the course.
                </p>
              </div>
            </div>
            <Link
              href="/payment"
              className="w-fit shrink-0 rounded-full bg-gradient-to-r from-pink-600 to-blue-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:opacity-95"
            >
              Proceed to Payment →
            </Link>
          </div>
        )}

        {/* 4 DYNAMIC STAT CARDS */}
        <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="flex items-center justify-between rounded-2xl border border-blue-100 bg-blue-50/80 p-5 shadow-sm dark:border-blue-900/70 dark:bg-blue-950/35">
            <div>
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                Learning Streak
              </p>
              <h2 className="mt-2 text-2xl font-extrabold text-[#10234d] dark:text-white">
                {loading ? "—" : `${streak} ${streak === 1 ? "Day" : "Days"}`}
              </h2>
              <p className="mt-1 text-xs font-semibold text-blue-600 dark:text-blue-400">
                {streak > 0 ? "Keep it alive!" : "Complete a day to start"}
              </p>
            </div>
            <span className="text-4xl">🔥</span>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-emerald-100 bg-emerald-50/80 p-5 shadow-sm dark:border-emerald-900/70 dark:bg-emerald-950/35">
            <div>
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                Words Learned
              </p>
              <h2 className="mt-2 text-2xl font-extrabold text-[#10234d] dark:text-white">
                {loading ? "—" : wordsLearned}
                {!loading && (
                  <span className="text-sm font-semibold text-slate-400">
                    /{totalWords}
                  </span>
                )}
              </h2>
              <p className="mt-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {loading ? "Loading..." : `+${wordsLearnedToday} Today`}
              </p>
            </div>
            <span className="text-4xl">📖</span>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-purple-100 bg-purple-50/80 p-5 shadow-sm dark:border-purple-900/70 dark:bg-purple-950/35">
            <div>
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                Lessons Completed
              </p>
              <h2 className="mt-2 text-2xl font-extrabold text-[#10234d] dark:text-white">
                {loading ? "—" : `${completedLessonsCount} / 10`}
              </h2>
              <p className="mt-1 text-xs font-semibold text-purple-600 dark:text-purple-400">
                {loading ? "Loading..." : `${completedDaysCount}/100 days done`}
              </p>
            </div>
            <span className="text-4xl">🎓</span>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-orange-100 bg-orange-50/80 p-5 shadow-sm dark:border-orange-900/70 dark:bg-orange-950/35">
            <div>
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                Quizzes Taken
              </p>
              <h2 className="mt-2 text-2xl font-extrabold text-[#10234d] dark:text-white">
                {loading ? "—" : `${completedQuizCount} / 10`}
              </h2>
              <p className="mt-1 text-xs font-semibold text-orange-600 dark:text-orange-400">
                {loading
                  ? "Loading..."
                  : completedQuizCount > 0
                    ? `${overallScore}% avg score`
                    : "Finish 10 days to unlock"}
              </p>
            </div>
            <span className="text-4xl">📋</span>
          </div>
        </div>

        {/* COURSE PROGRESS + WEEKLY ACTIVITY */}
        <div
          id="course-progress"
          className="mb-7 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]"
        >
          {/* Course Progress Card */}
          <div className="rounded-3xl border border-purple-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-purple-100 text-2xl dark:bg-purple-950">
                  📊
                </span>
                <div>
                  <h2 className="text-xl font-extrabold text-[#10234d] dark:text-white">
                    Course Progress
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Your overall journey across 10 lessons &amp; 1,000 words
                  </p>
                </div>
              </div>

              <span
                className={`rounded-full px-3.5 py-1 text-xs font-bold ${progressData?.certificateEligible
                    ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                    : progressData?.courseCompleted
                      ? "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300"
                      : "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300"
                  }`}
              >
                {progressData?.certificateEligible
                  ? "🎓 Certificate Eligible"
                  : progressData?.courseCompleted
                    ? "Score Below 70%"
                    : "In Progress"}
              </span>
            </div>

            <div className="space-y-4">
              <div>
                <div className="mb-1.5 flex justify-between text-xs font-bold">
                  <span className="text-slate-600 dark:text-slate-300">
                    Vocabulary Mastery
                  </span>
                  <span className="text-emerald-600 dark:text-emerald-400">
                    {wordsLearned}/{totalWords} ({wordPercent}%)
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                    style={{ width: `${wordPercent}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex justify-between text-xs font-bold">
                  <span className="text-slate-600 dark:text-slate-300">
                    Daily Plans Completed
                  </span>
                  <span className="text-blue-600 dark:text-blue-400">
                    {completedDaysCount}/{totalDays} ({daysPercent}%)
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all duration-500"
                    style={{ width: `${daysPercent}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex justify-between text-xs font-bold">
                  <span className="text-slate-600 dark:text-slate-300">
                    Lesson Quizzes Completed
                  </span>
                  <span className="text-indigo-600 dark:text-indigo-400">
                    {completedQuizCount}/10 ({quizPercent}%)
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-indigo-600 transition-all duration-500"
                    style={{ width: `${quizPercent}%` }}
                  />
                </div>
              </div>

              {/* Aggregate Score with 70% marker */}
              <div>
                <div className="mb-1.5 flex justify-between text-xs font-bold">
                  <span className="text-slate-600 dark:text-slate-300">
                    Certificate Score Target (70% min)
                  </span>
                  <span className="text-purple-700 dark:text-purple-400">
                    {overallScore}%
                  </span>
                </div>
                <div className="relative">
                  <div className="h-3 overflow-hidden rounded-full bg-purple-100 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${overallScore >= 70
                          ? "bg-gradient-to-r from-purple-600 to-emerald-500"
                          : "bg-gradient-to-r from-blue-600 to-purple-600"
                        }`}
                      style={{ width: `${Math.min(overallScore, 100)}%` }}
                    />
                  </div>
                  <div
                    className="pointer-events-none absolute -top-0.5 h-4 w-0.5 rounded bg-[#10234d]/80 dark:bg-white/80"
                    style={{ left: "70%" }}
                    title="70% Certificate Requirement"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Weekly Activity Card */}
          <div className="flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-100 text-2xl dark:bg-blue-950">
                  📈
                </span>
                <div>
                  <h2 className="text-xl font-extrabold text-[#10234d] dark:text-white">
                    Weekly Activity
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Words reviewed in the last 7 days
                  </p>
                </div>
              </div>

              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                {totalWeeklyWords} words
              </span>
            </div>

            {loading ? (
              <div className="py-12 text-center text-sm text-slate-400">
                Loading activity chart...
              </div>
            ) : (
              <div className="mt-2 flex h-40 items-end justify-between gap-2 rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                {weeklyActivity.map((item) => {
                  const barHeight =
                    item.wordsReviewed > 0
                      ? Math.max(14, Math.round((item.wordsReviewed / maxWeeklyWords) * 100))
                      : 6;

                  return (
                    <div
                      key={item.date}
                      className="flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                      title={`${item.label}: ${item.wordsReviewed} words reviewed, ${item.daysCompleted} day(s) completed`}
                    >
                      <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                        {item.wordsReviewed > 0 ? item.wordsReviewed : ""}
                      </span>
                      <div
                        className={`w-full max-w-[34px] rounded-t-lg transition-all duration-500 ${item.wordsReviewed === 0
                            ? "bg-slate-200 dark:bg-slate-700"
                            : item.isToday
                              ? "bg-gradient-to-t from-blue-600 to-indigo-500"
                              : "bg-blue-400 dark:bg-blue-500/80"
                          }`}
                        style={{ height: `${barHeight}%` }}
                      />
                      <span
                        className={`text-[11px] font-bold ${item.isToday
                            ? "text-blue-600 dark:text-blue-400"
                            : "text-slate-500 dark:text-slate-400"
                          }`}
                      >
                        {item.isToday ? "Today" : item.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span>{totalWeeklyDays} day(s) completed this week</span>
              <span>
                Goal: 10 words / day
              </span>
            </div>
          </div>
        </div>

        {/* CERTIFICATE SECTION (Locked / Eligible Preview / Encouraging Message) */}
        <div
          id="certificate"
          className="mb-7"
        >
          {progressData?.certificateEligible ? (
            <div className="overflow-hidden rounded-3xl border-2 border-amber-300 bg-white shadow-lg dark:border-amber-700/70 dark:bg-slate-900">
              <div className="h-2 w-full bg-gradient-to-r from-amber-400 via-yellow-500 to-blue-600" />
              <div className="grid grid-cols-1 items-center gap-6 p-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] sm:p-8">
                {/* Miniature Certificate Preview */}
                <div className="relative overflow-hidden rounded-2xl border-[5px] border-double border-amber-400/90 bg-gradient-to-br from-amber-50/40 via-white to-blue-50/50 p-6 text-center text-[#10234d] shadow-inner">
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-amber-600">
                    Certificate of Completion
                  </p>
                  <h3 className="mt-2 font-serif text-xl font-extrabold sm:text-2xl">
                    English Janala
                  </h3>
                  <p className="mt-3 text-xs text-slate-500">
                    Awarded to
                  </p>
                  <p className="mx-auto mt-1 max-w-sm border-b border-amber-400/80 pb-1.5 font-serif text-2xl font-extrabold text-blue-700">
                    {displayName}
                  </p>
                  <p className="mt-3 text-xs text-slate-600">
                    1,000-Word Vocabulary Mastery · Score:{" "}
                    <span className="font-extrabold text-emerald-700">
                      {overallScore}%
                    </span>
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-[11px] font-bold text-slate-500">
                    <span>
                      📅{" "}
                      {progressData.certificateIssuedAt
                        ? new Date(
                            progressData.certificateIssuedAt
                          ).toLocaleDateString("en-US", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })
                        : "Issued"}
                    </span>
                    <span className="font-mono text-[#10234d]">
                      ID: {progressData.certificateId || "EJ-CERT-VERIFIED"}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="space-y-4">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3.5 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                    🎓 Certificate Unlocked!
                  </span>
                  <h2 className="text-2xl font-extrabold text-[#10234d] dark:text-white">
                    Congratulations, {firstName}!
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    You completed all 10 lessons and quizzes with{" "}
                    <span className="font-extrabold text-emerald-600 dark:text-emerald-400">
                      {overallScore}%
                    </span>
                    . View the full-size diploma to download PDF or print.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <Link
                      href="/certificate"
                      className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-md transition hover:bg-blue-700"
                    >
                      🖨️ View / Download PDF
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ) : progressData?.courseCompleted ? (
            <div className="rounded-3xl border-2 border-pink-200 bg-white p-6 shadow-md dark:border-pink-900/70 dark:bg-slate-900 sm:p-8">
              <div className="flex flex-col items-start justify-between gap-4 border-b border-slate-100 pb-5 dark:border-slate-800 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    Course Completed!
                  </p>
                  <h2 className="mt-1 text-2xl font-extrabold text-[#10234d] dark:text-white">
                    You completed all 10 Lessons and all 10 Quizzes.
                  </h2>
                </div>
                <div className="rounded-2xl bg-slate-50 px-5 py-3 text-center dark:bg-slate-800">
                  <p className="text-3xl font-extrabold text-[#10234d] dark:text-white">
                    {overallScore}%
                  </p>
                  <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    Your Overall Score
                  </p>
                </div>
              </div>

              <div className="mt-5 rounded-2xl border border-slate-100 bg-slate-50/80 p-5 dark:border-slate-800 dark:bg-slate-800/50">
                <h3 className="text-base font-extrabold text-[#10234d] dark:text-white">
                  A Message for You
                </h3>
                <div className="mt-3 space-y-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                  <p>Dear {firstName},</p>
                  <p>
                    Don&apos;t be disappointed by your score. Completing this
                    journey is already a meaningful achievement.
                  </p>
                  <p>
                    A certificate is not the greatest achievement in life. The
                    real achievement is learning something properly, gaining
                    confidence, and using that knowledge to make a difference in
                    your everyday life.
                  </p>
                  <p>
                    You can always begin again. Review what you have learned,
                    strengthen your skills, and come back even more confident.
                  </p>
                  <p className="font-extrabold text-[#10234d] dark:text-white">
                    Keep learning. Keep growing. Your journey is bigger than a
                    score! ❤️
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-col justify-between gap-4 rounded-2xl border border-blue-100 bg-blue-50/70 p-4 dark:border-blue-900/60 dark:bg-blue-950/30 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-extrabold text-[#10234d] dark:text-white">
                    Your Next Step
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    You can review completed lessons anytime, or create a new account with a different email to start the course again from Lesson 1.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-orange-700 dark:bg-orange-950 dark:text-orange-300">
                    70% required for certificate
                  </span>
                  <Link
                    href="/lessons"
                    className="rounded-xl border border-blue-600 px-4 py-2 text-xs font-bold text-blue-600 transition hover:bg-blue-50 dark:border-blue-400 dark:text-blue-400 dark:hover:bg-slate-800"
                  >
                    Review Lessons
                  </Link>
                  <Link
                    href="/register"
                    className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-700"
                  >
                    Start Fresh (New Email) →
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col justify-between gap-5 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:flex-row lg:items-center">
              <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-2xl dark:bg-slate-800">
                  🔒
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-extrabold text-[#10234d] dark:text-white">
                      Your Certificate
                    </h2>
                    <span className="rounded-full bg-slate-100 px-3 py-0.5 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      Locked
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Complete all 10 lesson quizzes with ≥70% average score to
                    unlock your downloadable certificate.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${
                    completedQuizCount === 10
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                      : "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                  }`}
                >
                  {completedQuizCount === 10 ? "✓" : "○"} Quizzes{" "}
                  {completedQuizCount}/10
                </span>

                <span
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${
                    overallScore >= 70
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                      : "bg-purple-50 text-purple-700 dark:bg-purple-950 dark:text-purple-300"
                  }`}
                >
                  {overallScore >= 70 ? "✓" : "○"} Score {overallScore}% / 70%
                </span>

                <span
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${
                    progressData?.hasPaid
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                      : "bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                  }`}
                >
                  {progressData?.hasPaid ? "✓ Paid" : "○ Payment Pending"}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* TODAY'S LEARNING PLAN + CONTINUE LEARNING */}
        <div className="mb-7 grid grid-cols-1 gap-6 xl:grid-cols-2">
          {/* Today's Learning Plan */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-2xl dark:bg-slate-800">
                  🎯
                </span>
                <div>
                  <h2 className="text-xl font-extrabold text-[#10234d] dark:text-white">
                    Today&apos;s Learning Plan
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Lesson {currentLesson} · Day {currentDay}
                  </p>
                </div>
              </div>

              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-extrabold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                {completedTasks}/3 Done
              </span>
            </div>

            {loading ? (
              <div className="py-10 text-center text-sm text-slate-500">
                Loading your learning plan...
              </div>
            ) : (
              <>
                <div className="mb-5 space-y-3">
                  {learningTasks.map((task) => {
                    const completed = activities?.[task.key] === true;

                    return (
                      <Link
                        key={task.key}
                        href={task.href}
                        className={`flex items-center justify-between gap-3 rounded-2xl border p-4 transition hover:-translate-y-0.5 ${completed
                            ? "border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/70 dark:bg-emerald-950/30"
                            : "border-slate-200/80 bg-slate-50/70 hover:border-blue-300 hover:bg-blue-50/50 dark:border-slate-800 dark:bg-slate-800/60 dark:hover:border-blue-600"
                          }`}
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-lg font-bold ${completed
                                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300"
                                : "bg-white shadow-xs dark:bg-slate-900"
                              }`}
                          >
                            {completed ? "✓" : task.icon}
                          </span>

                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#10234d] dark:text-white sm:text-base">
                              {task.title}
                            </p>
                            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                              {task.description}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${completed
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300"
                              : "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                            }`}
                        >
                          {completed ? "✓ Done" : "Start →"}
                        </span>
                      </Link>
                    );
                  })}
                </div>

                {/* Daily Progress Bar */}
                <div className="mb-2 flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
                  <span>Daily progress</span>
                  <span className="text-blue-600 dark:text-blue-400">
                    {dailyProgress}%
                  </span>
                </div>
                <div className="mb-5 h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-600 to-emerald-500 transition-all duration-500"
                    style={{ width: `${dailyProgress}%` }}
                  />
                </div>

                {progressData?.todayLearningPlan?.isCompleted ? (
                  <div className="rounded-2xl bg-emerald-50 p-4 text-center text-sm font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                    🎉 Day {currentDay} completed!{" "}
                    <Link
                      href={
                        currentDay < 10
                          ? `/lessons/day/${currentDay + 1}?lesson=${currentLesson}`
                          : `/lessons/quiz/${currentLesson}`
                      }
                      className="underline"
                    >
                      {currentDay < 10
                        ? `Start Day ${currentDay + 1} →`
                        : "Take Lesson Quiz →"}
                    </Link>
                  </div>
                ) : (
                  <Link
                    href={`/lessons/day/${currentDay}?lesson=${currentLesson}`}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-blue-700"
                  >
                    ▶ Continue Today&apos;s Plan
                  </Link>
                )}
              </>
            )}
          </div>

          {/* Continue Learning */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-2xl dark:bg-slate-800">
                  📚
                </span>
                <div>
                  <h2 className="text-xl font-extrabold text-[#10234d] dark:text-white">
                    Continue Learning
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Your unlocked lessons ({unlockedLessons.length}/10)
                  </p>
                </div>
              </div>

              <Link
                href="/lessons"
                className="text-xs font-bold text-blue-600 hover:underline dark:text-blue-400"
              >
                All Lessons →
              </Link>
            </div>

            <div className="max-h-[340px] space-y-3 overflow-y-auto pr-1">
              {unlockedLessons.map((lesson) => {
                const lessonProgress = lesson.completedDays * 10;
                const continueHref = getLessonContinueHref(lesson);
                const ctaLabel =
                  lesson.isQuizUnlocked && !lesson.isQuizCompleted
                    ? "Take Quiz →"
                    : lesson.isQuizCompleted
                      ? "Review →"
                      : "Continue →";

                return (
                  <div
                    key={lesson.lessonNumber}
                    className="flex flex-col gap-3 rounded-2xl border border-slate-100 bg-slate-50/80 p-4 transition hover:border-blue-200 dark:border-slate-800 dark:bg-slate-800/70 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl ${lesson.isQuizCompleted
                            ? "bg-emerald-100 dark:bg-emerald-950"
                            : "bg-blue-100 dark:bg-blue-900/50"
                          }`}
                      >
                        {lesson.isQuizCompleted ? "🏅" : "📘"}
                      </span>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate text-sm font-extrabold text-[#10234d] dark:text-white">
                            Lesson {lesson.lessonNumber}:{" "}
                            {lessonTitles[lesson.lessonNumber] || "Vocabulary"}
                          </h3>
                          {lesson.isQuizCompleted && (
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                              Quiz {lesson.quizPercentage}%
                            </span>
                          )}
                        </div>

                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {lesson.completedDays}/10 Days completed
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 sm:ml-3">
                      <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700 sm:w-20 sm:flex-none">
                        <div
                          className={`h-full rounded-full ${lessonProgress === 100
                              ? "bg-emerald-500"
                              : "bg-blue-600"
                            }`}
                          style={{ width: `${lessonProgress}%` }}
                        />
                      </div>

                      <span className="w-9 text-right text-xs font-bold text-slate-600 dark:text-slate-300">
                        {lessonProgress}%
                      </span>

                      <Link
                        href={continueHref}
                        className="shrink-0 rounded-xl border-2 border-blue-600 px-3 py-1.5 text-xs font-bold text-blue-600 transition hover:bg-blue-600 hover:text-white dark:border-blue-400 dark:text-blue-400 dark:hover:bg-blue-500 dark:hover:text-white"
                      >
                        {ctaLabel}
                      </Link>
                    </div>
                  </div>
                );
              })}

              {unlockedLessons.length === 0 && !loading && (
                <p className="py-6 text-center text-sm text-slate-500">
                  No unlocked lessons available.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* WEAK WORDS TO REVIEW (REAL DATA) */}
        <div className="mb-7 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-orange-100 text-2xl dark:bg-orange-950">
                🔁
              </span>
              <div>
                <h2 className="text-xl font-extrabold text-[#10234d] dark:text-white">
                  Weak Words to Review
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {weakWordsCount > 0
                    ? `${weakWordsCount} word(s) marked for review — click any word to practice`
                    : "Words you mark as \"Need Review\" on flashcards will appear here"}
                </p>
              </div>
            </div>

            {weakWords.length > 0 ? (
              <div className="flex flex-wrap gap-2.5">
                {weakWords.map((item) => (
                  <Link
                    key={item.wordId}
                    href={`/lessons/day/${item.dayNumber}?lesson=${item.lessonNumber}`}
                    title={`${item.banglaMeaning} (Lesson ${item.lessonNumber}, Day ${item.dayNumber})`}
                    className="rounded-full border border-pink-200 bg-pink-50 px-4 py-2 text-sm font-bold text-[#10234d] transition hover:-translate-y-0.5 hover:bg-pink-100 dark:border-pink-900/70 dark:bg-pink-950/40 dark:text-pink-200 dark:hover:bg-pink-900/60"
                  >
                    {item.word}
                  </Link>
                ))}
              </div>
            ) : (
              <Link
                href={`/lessons/day/${currentDay}?lesson=${currentLesson}`}
                className="w-fit rounded-full border-2 border-orange-200 bg-orange-50 px-5 py-2 text-xs font-bold text-orange-700 transition hover:bg-orange-100 dark:border-orange-900 dark:bg-orange-950/40 dark:text-orange-300"
              >
                Practice Flashcards →
              </Link>
            )}
          </div>
        </div>

        {/* QUICK ACTIONS */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Link
            href={`/lessons/day/${currentDay}?lesson=${currentLesson}`}
            className="flex flex-col items-center gap-2 rounded-2xl border border-blue-100 bg-blue-50/70 p-4 text-center transition hover:-translate-y-0.5 hover:shadow-md dark:border-blue-900/60 dark:bg-slate-900"
          >
            <span className="text-2xl">🗂️</span>
            <span className="text-xs font-extrabold text-[#10234d] dark:text-white">
              Flashcards
            </span>
          </Link>

          <Link
            href={`/lessons/story/${currentDay}?lesson=${currentLesson}`}
            className="flex flex-col items-center gap-2 rounded-2xl border border-purple-100 bg-purple-50/70 p-4 text-center transition hover:-translate-y-0.5 hover:shadow-md dark:border-purple-900/60 dark:bg-slate-900"
          >
            <span className="text-2xl">✨</span>
            <span className="text-xs font-extrabold text-[#10234d] dark:text-white">
              AI Story
            </span>
          </Link>

          <Link
            href={`/lessons/writing/${currentDay}?lesson=${currentLesson}`}
            className="flex flex-col items-center gap-2 rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4 text-center transition hover:-translate-y-0.5 hover:shadow-md dark:border-indigo-900/60 dark:bg-slate-900"
          >
            <span className="text-2xl">✍️</span>
            <span className="text-xs font-extrabold text-[#10234d] dark:text-white">
              AI Writing
            </span>
          </Link>

          <Link
            href="/quizzes"
            className="flex flex-col items-center gap-2 rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4 text-center transition hover:-translate-y-0.5 hover:shadow-md dark:border-emerald-900/60 dark:bg-slate-900"
          >
            <span className="text-2xl">📝</span>
            <span className="text-xs font-extrabold text-[#10234d] dark:text-white">
              Quizzes
            </span>
          </Link>

          <Link
            href="/profile"
            className="flex flex-col items-center gap-2 rounded-2xl border border-orange-100 bg-orange-50/70 p-4 text-center transition hover:-translate-y-0.5 hover:shadow-md dark:border-orange-900/60 dark:bg-slate-900"
          >
            <span className="text-2xl">👤</span>
            <span className="text-xs font-extrabold text-[#10234d] dark:text-white">
              My Profile
            </span>
          </Link>

          <Link
            href="/certificate"
            className="flex flex-col items-center gap-2 rounded-2xl border border-amber-100 bg-amber-50/70 p-4 text-center transition hover:-translate-y-0.5 hover:shadow-md dark:border-amber-900/60 dark:bg-slate-900"
          >
            <span className="text-2xl">
              {progressData?.certificateEligible ? "🎓" : "🔒"}
            </span>
            <span className="text-xs font-extrabold text-[#10234d] dark:text-white">
              Certificate
            </span>
          </Link>
        </div>

        <p className="mt-7 text-center text-xs text-slate-400 dark:text-slate-500">
          Keep learning every day. Small steps lead to big progress!
        </p>
      </section>
    </main>
  );
}
