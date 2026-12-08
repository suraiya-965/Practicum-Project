
"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import ThemeToggle from "@/components/theme-toggle";

const learningTasks = [
  {
    title: "Learn 10 New Words",
    description: "Day 1 vocabulary list",
    time: "Completed",
    completed: true,
  },
  {
    title: "Read AI Story",
    description: "Practice with a short, AI-generated story",
    time: "5 min",
    completed: false,
  },
  {
    title: "AI Writing Practice",
    description: "Write a short paragraph with AI support",
    time: "10 min",
    completed: false,
  },
  {
    title: "Daily Quiz",
    description: "Test your learning and track progress",
    time: "5 min",
    completed: false,
  },
];

const lessons = [
  { id: 1, title: "Lesson 1: Basic Vocabulary", progress: 30 },
  { id: 2, title: "Lesson 2: Daily Life", progress: 0 },
  { id: 3, title: "Lesson 3: At Home", progress: 0 },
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
  const [tasks, setTasks] = useState(learningTasks);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/";
  };

  const toggleTask = (index: number) => {
    setTasks((previous) =>
      previous.map((task, i) =>
        i === index ? { ...task, completed: !task.completed } : task
      )
    );
  };

  const completedTasks = tasks.filter((task) => task.completed).length;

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

            {/* Search */}
            <button
              type="button"
              aria-label="Search"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-xl text-blue-600 transition hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-slate-800"
            >
              🔍
            </button>

            {/* Theme */}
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
                8 / 20
              </h2>
              <p className="mt-1 text-xs font-semibold text-purple-600">
                40% Completed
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
                6
              </h2>
              <p className="mt-1 text-xs font-semibold text-orange-600">
                85% Average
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
                  A small plan for big progress.
                </p>
              </div>
            </div>

            <div className="mb-5">
              {tasks.map((task, index) => (
                <div
                  key={task.title}
                  className="flex items-center justify-between gap-3 border-b border-slate-100 py-4 last:border-0 dark:border-slate-800"
                >
                  <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      checked={task.completed}
                      onChange={() => toggleTask(index)}
                      className="mt-1 h-5 w-5 shrink-0 cursor-pointer accent-blue-600"
                    />

                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-slate-800 dark:text-white sm:text-base">
                        {task.title}
                      </span>
                      <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                        {task.description}
                      </span>
                    </span>
                  </label>

                  <span
                    className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${
                      task.completed
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300"
                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {task.completed ? "✓ Completed" : task.time}
                  </span>
                </div>
              ))}
            </div>

            <div className="mb-4 flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span>Daily progress</span>
              <span>{completedTasks} / {tasks.length} completed</span>
            </div>

            <div className="mb-5 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-blue-600 transition-all duration-300"
                style={{ width: `${(completedTasks / tasks.length) * 100}%` }}
              />
            </div>

            <Link
              href="/lessons"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-blue-700"
            >
              ▶ Start Today&apos;s Plan
            </Link>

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
              {lessons.map((lesson) => (
                <div
                  key={lesson.id}
                  className="flex flex-col gap-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/70 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-xl dark:bg-blue-900/50">
                      📘
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold text-slate-800 dark:text-white">
                        {lesson.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Day 1 – 10 Words
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 sm:ml-3">
                    <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700 sm:w-24 sm:flex-none">
                      <div
                        className="h-full rounded-full bg-blue-600"
                        style={{ width: `${lesson.progress}%` }}
                      />
                    </div>

                    <span className="w-10 text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {lesson.progress}%
                    </span>

                    <Link
                      href={`/lessons`}
                      className="shrink-0 rounded-lg border-2 border-blue-600 px-3 py-2 text-xs font-bold text-blue-600 transition hover:bg-blue-600 hover:text-white dark:border-blue-400 dark:text-blue-400 dark:hover:bg-blue-500 dark:hover:text-white"
                    >
                      Continue →
                    </Link>
                  </div>
                </div>
              ))}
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
