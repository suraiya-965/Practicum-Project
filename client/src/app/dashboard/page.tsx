
"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import ThemeToggle from "@/components/theme-toggle";

interface DailyActivities {
  wordsCompleted: boolean;
  storyCompleted: boolean;
  writingCompleted: boolean;
}

interface TodayLearningPlan {
  dayNumber: number;
  activities: DailyActivities;
  completedActivities: number;
  totalActivities: number;
  progressPercentage: number;
  isCompleted: boolean;
}

interface ProgressResponse {
  message: string;
  currentLesson: number;
  currentDay: number;
  todayLearningPlan: TodayLearningPlan;
  lessons: {
    lessonNumber: number;
    isUnlocked: boolean;
    completedDays: number;
  }[];
}

const learningTasks = [
  {
    title: "Learn 10 New Words",
    description: "Complete all 10 vocabulary words",
    time: "10 min",
    key: "wordsCompleted" as const,
  },
  {
    title: "Read AI Story",
    description: "Practice with a short, AI-generated story",
    time: "5 min",
    key: "storyCompleted" as const,
  },
  {
    title: "AI Writing Practice",
    description: "Write a short paragraph with AI support",
    time: "10 min",
    key: "writingCompleted" as const,
  },
];

const weakWords = [
  "abundant",
  "occur",
  "environment",
  "analyze",
  "solution",
];

export default function DashboardPage() {
  const [profileOpen, setProfileOpen] = useState(false);

  const [progressData, setProgressData] =
    useState<ProgressResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch learning progress from backend
  useEffect(() => {
    const fetchLearningProgress = async () => {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          window.location.href = "/login";
          return;
        }

        const response = await fetch(
          "http://localhost:5000/api/users/progress",
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            cache: "no-store",
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to fetch learning progress."
          );
        }

        setProgressData(data);
      } catch (err) {
        console.error("Dashboard progress error:", err);

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong."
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

  const activities = progressData?.todayLearningPlan?.activities;

  const completedTasks = learningTasks.filter(
    (task) => activities?.[task.key] === true
  ).length;

  const totalTasks = learningTasks.length;

  const dailyProgress = Math.round(
    (completedTasks / totalTasks) * 100
  );

  const currentLesson = progressData?.currentLesson ?? 1;
  const currentDay = progressData?.currentDay ?? 1;

  const lessons = progressData?.lessons ?? [];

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

            <button
              type="button"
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

      {/* DASHBOARD CONTENT */}
      <section className="mx-auto max-w-[1500px] px-5 py-8 md:px-10 md:py-10 lg:px-14">

        {/* Welcome */}
        <div className="mb-7">
          <h1 className="text-2xl font-extrabold text-[#10234d] dark:text-white sm:text-3xl">
            Welcome to your Dashboard!
          </h1>

          <p className="mt-2 text-base text-slate-600 dark:text-slate-300 sm:text-lg">
            Your learning journey starts here.
          </p>
        </div>

        {/* Statistics Cards */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

          <div className="flex items-center justify-between rounded-2xl border border-blue-100 bg-blue-50/80 p-5 shadow-sm dark:border-blue-900 dark:bg-blue-950/40">
            <div>
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                Learning Streak
              </p>
              <h2 className="mt-2 text-2xl font-extrabold text-[#10234d] dark:text-white">
                5 Days
              </h2>
            </div>
            <span className="text-4xl">🔥</span>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-emerald-100 bg-emerald-50/80 p-5 shadow-sm dark:border-emerald-900 dark:bg-emerald-950/40">
            <div>
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                Words Learned
              </p>
              <h2 className="mt-2 text-2xl font-extrabold text-[#10234d] dark:text-white">
                120
              </h2>
              <p className="mt-1 text-xs font-semibold text-emerald-600">
                +10 Today
              </p>
            </div>
            <span className="text-4xl">📖</span>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-purple-100 bg-purple-50/80 p-5 shadow-sm dark:border-purple-900 dark:bg-purple-950/40">
            <div>
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                Lessons Completed
              </p>
              <h2 className="mt-2 text-2xl font-extrabold text-[#10234d] dark:text-white">
                {lessons.filter(
                  (lesson) => lesson.completedDays === 10
                ).length} / 10
              </h2>
              <p className="mt-1 text-xs font-semibold text-purple-600">
                Lesson progress
              </p>
            </div>
            <span className="text-4xl">🎓</span>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-orange-100 bg-orange-50/80 p-5 shadow-sm dark:border-orange-900 dark:bg-orange-950/40">
            <div>
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                Quizzes Taken
              </p>
              <h2 className="mt-2 text-2xl font-extrabold text-[#10234d] dark:text-white">
                —
              </h2>
              <p className="mt-1 text-xs font-semibold text-orange-600">
                Quiz statistics
              </p>
            </div>
            <span className="text-4xl">📋</span>
          </div>

        </div>

        {/* Learning Plan + Continue Learning */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">

          {/* Today's Learning Plan */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">

            <div className="mb-5 flex items-center gap-3">
              <span className="text-3xl text-blue-600">🎯</span>

              <div>
                <h2 className="text-xl font-extrabold text-[#10234d] dark:text-white">
                  Today&apos;s Learning Plan
                </h2>

                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Lesson {currentLesson} · Day {currentDay}
                </p>
              </div>
            </div>

            {loading ? (
              <div className="py-10 text-center text-sm text-slate-500">
                Loading your learning progress...
              </div>
            ) : error ? (
              <div className="rounded-xl bg-red-50 p-4 text-sm text-red-600 dark:bg-red-950/30 dark:text-red-300">
                {error}
              </div>
            ) : (
              <>
                <div className="mb-5">

                  {learningTasks.map((task) => {
                    const completed =
                      activities?.[task.key] === true;

                    return (
                      <div
                        key={task.key}
                        className="flex items-center justify-between gap-3 border-b border-slate-100 py-4 last:border-0 dark:border-slate-800"
                      >
                        <div className="flex min-w-0 flex-1 items-start gap-3">

                          <span
                            className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                              completed
                                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300"
                                : "bg-slate-100 text-slate-400 dark:bg-slate-800"
                            }`}
                          >
                            {completed ? "✓" : "○"}
                          </span>

                          <span className="min-w-0">
                            <span className="block text-sm font-bold text-slate-800 dark:text-white sm:text-base">
                              {task.title}
                            </span>

                            <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                              {task.description}
                            </span>
                          </span>
                        </div>

                        <span
                          className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${
                            completed
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300"
                              : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                          }`}
                        >
                          {completed ? "✓ Completed" : task.time}
                        </span>
                      </div>
                    );
                  })}

                </div>

                {/* Daily Progress */}
                <div className="mb-4 flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <span>Daily progress</span>
                  <span>
                    {completedTasks} / {totalTasks} completed
                  </span>
                </div>

                <div className="mb-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all duration-500"
                    style={{
                      width: `${dailyProgress}%`,
                    }}
                  />
                </div>

                <p className="mb-5 text-right text-xs font-bold text-blue-600 dark:text-blue-400">
                  {dailyProgress}% completed
                </p>

                {progressData?.todayLearningPlan?.isCompleted ? (
                  <div className="rounded-xl bg-emerald-50 p-4 text-center text-sm font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                    🎉 Congratulations! You completed today&apos;s learning plan.
                  </div>
                ) : (
                  <Link
                    href="/lessons"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-blue-700"
                  >
                    ▶ Continue Today&apos;s Plan
                  </Link>
                )}
              </>
            )}

          </div>

          {/* Continue Learning */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">

            <div className="mb-5 flex items-center gap-3">
              <span className="text-3xl">📖</span>

              <div>
                <h2 className="text-xl font-extrabold text-[#10234d] dark:text-white">
                  Continue Learning
                </h2>

                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Pick up where you left off.
                </p>
              </div>
            </div>

            <div className="space-y-3">

              {lessons
                .filter((lesson) => lesson.isUnlocked)
                .map((lesson) => {
                  const lessonProgress =
                    lesson.completedDays * 10;

                  return (
                    <div
                      key={lesson.lessonNumber}
                      className="flex flex-col gap-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/70 sm:flex-row sm:items-center sm:justify-between"
                    >

                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-xl dark:bg-blue-900/50">
                          📘
                        </span>

                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-bold text-slate-800 dark:text-white">
                            Lesson {lesson.lessonNumber}
                          </h3>

                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {lesson.completedDays} / 10 Days completed
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 sm:ml-3">

                        <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700 sm:w-24 sm:flex-none">
                          <div
                            className="h-full rounded-full bg-blue-600"
                            style={{
                              width: `${lessonProgress}%`,
                            }}
                          />
                        </div>

                        <span className="w-10 text-xs font-semibold text-slate-600 dark:text-slate-300">
                          {lessonProgress}%
                        </span>

                        <Link
                          href="/lessons"
                          className="shrink-0 rounded-lg border-2 border-blue-600 px-3 py-2 text-xs font-bold text-blue-600 transition hover:bg-blue-600 hover:text-white dark:border-blue-400 dark:text-blue-400 dark:hover:bg-blue-500 dark:hover:text-white"
                        >
                          Continue →
                        </Link>

                      </div>
                    </div>
                  );
                })}

              {lessons.filter((lesson) => lesson.isUnlocked).length === 0 &&
                !loading && (
                  <p className="py-6 text-center text-sm text-slate-500">
                    No unlocked lessons available.
                  </p>
                )}

            </div>

          </div>
        </div>

        {/* Weak Words */}
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">

          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">

            <div className="flex items-center gap-3">
              <span className="text-3xl text-red-500">ⓘ</span>

              <div>
                <h2 className="text-xl font-extrabold text-[#10234d] dark:text-white">
                  Weak Words
                </h2>

                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Words you found difficult in quizzes.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              {weakWords.map((word) => (
                <span
                  key={word}
                  className="rounded-full bg-pink-100 px-5 py-2.5 text-sm font-bold text-slate-800 transition hover:bg-pink-200 dark:bg-pink-950/50 dark:text-pink-200 dark:hover:bg-pink-900"
                >
                  {word}
                </span>
              ))}
            </div>

          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-400 dark:text-slate-500">
          Keep learning every day. Small steps lead to big progress!
        </p>

      </section>
    </main>
  );
}
