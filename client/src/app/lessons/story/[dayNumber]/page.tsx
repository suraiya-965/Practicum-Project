"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import ThemeToggle from "@/components/theme-toggle";

interface VocabularyItem {
  word: string;
  meaning: string;
  example: string;
}

interface DayWord {
  _id?: string;
  word: string;
  banglaMeaning: string;
}

interface StoryData {
  title: string;
  content: string;
  banglaMeaning: string;
  vocabularyExplanation: VocabularyItem[];
  isRead: boolean;
}

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export default function StoryPage() {
  const params = useParams<{ dayNumber: string }>();
  const searchParams = useSearchParams();

  const dayNumber = Number(params.dayNumber);
  const lessonNumber = Number(searchParams.get("lesson") || 1);

  const isValidRoute =
    Number.isInteger(dayNumber) &&
    dayNumber >= 1 &&
    dayNumber <= 10 &&
    Number.isInteger(lessonNumber) &&
    lessonNumber >= 1 &&
    lessonNumber <= 10;

  const [words, setWords] = useState<DayWord[]>([]);
  const [story, setStory] = useState<StoryData | null>(null);
  const [initialLoading, setInitialLoading] = useState(isValidRoute);
  const [loading, setLoading] = useState(false);
  const [marking, setMarking] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isRead, setIsRead] = useState(false);

  const getToken = () => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem("token");
  };

  // Load saved story and today's vocabulary on mount
  useEffect(() => {
    if (!isValidRoute) return;

    const loadSavedContent = async () => {
      try {
        setInitialLoading(true);
        setError("");

        const token = getToken();
        if (!token) {
          setError("Please login first to access AI Story Reading.");
          return;
        }

        const response = await fetch(
          `${API_URL}/gemini/content/lesson/${lessonNumber}/day/${dayNumber}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
          }
        );

        const data = await response.json().catch(() => ({}));

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Failed to load saved story."
          );
        }

        if (Array.isArray(data.words)) {
          setWords(data.words);
        }

        if (data.story?.content) {
          setStory(data.story);
          setIsRead(
            Boolean(data.story.isRead || data.activities?.storyCompleted)
          );
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load saved content."
        );
      } finally {
        setInitialLoading(false);
      }
    };

    loadSavedContent();
  }, [dayNumber, lessonNumber, isValidRoute]);

  const generateStory = async () => {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const token = getToken();

      if (!token) {
        throw new Error("Please login first.");
      }

      const response = await fetch(`${API_URL}/gemini/generate-story`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          lessonNumber,
          dayNumber,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {
        const detail =
          data.error && data.error !== data.message
            ? ` (${data.error})`
            : "";
        throw new Error(
          (data.message || "Failed to generate story.") + detail
        );
      }

      setStory(data.story);
      setIsRead(Boolean(data.story?.isRead));
      setSuccess(
        story
          ? "A fresh story has been generated!"
          : "Your AI story is ready to read."
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };

  const markStoryAsRead = async () => {
    setMarking(true);
    setError("");
    setSuccess("");

    try {
      const token = getToken();

      if (!token) {
        throw new Error("Please login first.");
      }

      const response = await fetch(`${API_URL}/gemini/mark-story-read`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          lessonNumber,
          dayNumber,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Could not update story progress."
        );
      }

      setIsRead(true);
      setStory((previous) =>
        previous ? { ...previous, isRead: true } : previous
      );

      setSuccess(
        data.isDayCompleted
          ? "Congratulations! All activities for this day are completed."
          : "Story completed! Continue with the remaining daily activities."
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setMarking(false);
    }
  };

  if (!isValidRoute) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-slate-950">
        <div className="rounded-2xl border border-red-200 bg-white p-8 text-center shadow dark:border-red-900 dark:bg-slate-900">
          <p className="font-semibold text-red-600 dark:text-red-400">
            Invalid lesson or day number.
          </p>
          <Link
            href="/lessons"
            className="mt-4 inline-block rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white"
          >
            Back to Lessons
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 px-4 py-10 text-slate-900 transition-colors duration-300 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 dark:text-white">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 flex items-center justify-between gap-4">
          <Link
            href={`/lessons/day/${dayNumber}?lesson=${lessonNumber}`}
            className="inline-flex items-center gap-2 font-medium text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300"
          >
            ← Back to Day {dayNumber}
          </Link>
          <ThemeToggle />
        </div>

        <div className="mb-10 text-center">
          <span className="mb-4 inline-block rounded-full bg-purple-100 px-4 py-2 text-sm font-semibold text-purple-700 dark:bg-purple-950 dark:text-purple-300">
            AI Powered Learning
          </span>

          <h1 className="mb-3 text-3xl font-bold text-slate-800 dark:text-white md:text-4xl">
            AI Story Reading
          </h1>

          <p className="text-slate-600 dark:text-slate-300">
            Lesson {lessonNumber} · Day {dayNumber}
          </p>

          <p className="mt-2 text-slate-500 dark:text-slate-400">
            Learn English through an interesting story using today&apos;s
            vocabulary.
          </p>
        </div>

        {initialLoading && (
          <div className="rounded-2xl border border-purple-100 bg-white p-10 text-center shadow-lg dark:border-slate-800 dark:bg-slate-900">
            <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-purple-200 border-t-purple-600" />
            <p className="text-slate-600 dark:text-slate-300">
              Loading your story...
            </p>
          </div>
        )}

        {!initialLoading && !story && (
          <div className="rounded-2xl border border-purple-100 bg-white p-8 text-center shadow-lg dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-5 text-5xl">📖</div>

            <h2 className="mb-3 text-xl font-bold text-slate-800 dark:text-white">
              Generate Your Daily Story
            </h2>

            <p className="mb-6 text-slate-600 dark:text-slate-300">
              Gemini AI will create a story using all 10 vocabulary words
              from this day.
            </p>

            {words.length > 0 && (
              <div className="mb-7 flex flex-wrap justify-center gap-2">
                {words.map((item, index) => (
                  <span
                    key={`${item.word}-${index}`}
                    className="rounded-full bg-purple-50 px-3.5 py-1.5 text-xs font-semibold text-purple-700 dark:bg-purple-950/60 dark:text-purple-300"
                  >
                    {item.word}
                  </span>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={generateStory}
              disabled={loading}
              className="rounded-xl bg-purple-600 px-8 py-3 font-semibold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:bg-purple-300 dark:disabled:bg-purple-900"
            >
              {loading ? "Generating Story..." : "✨ Generate AI Story"}
            </button>
          </div>
        )}

        {error && (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </div>
        )}

        {success && (
          <div className="mt-6 rounded-xl border border-green-200 bg-green-50 p-4 text-green-700 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300">
            {success}
          </div>
        )}

        {!initialLoading && story && (
          <div className="mt-8 space-y-7">
            <section className="rounded-2xl bg-white p-6 shadow-lg dark:border dark:border-slate-800 dark:bg-slate-900 md:p-8">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <span className="text-sm font-semibold text-purple-600 dark:text-purple-400">
                  ENGLISH STORY
                </span>

                <div className="flex flex-wrap items-center gap-2">
                  {isRead && (
                    <span className="rounded-full bg-green-100 px-3 py-1 text-sm font-semibold text-green-700 dark:bg-green-950 dark:text-green-300">
                      ✓ Read Completed
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={generateStory}
                    disabled={loading}
                    className="rounded-full border border-purple-200 px-3.5 py-1 text-xs font-semibold text-purple-700 transition hover:bg-purple-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-purple-800 dark:text-purple-300 dark:hover:bg-purple-950/50"
                  >
                    {loading ? "Generating..." : "↻ Regenerate"}
                  </button>
                </div>
              </div>

              <h2 className="mb-5 text-2xl font-bold text-slate-800 dark:text-white">
                {story.title}
              </h2>

              <p className="whitespace-pre-line text-lg leading-8 text-slate-700 dark:text-slate-200">
                {story.content}
              </p>
            </section>

            <section className="rounded-2xl bg-white p-6 shadow-lg dark:border dark:border-slate-800 dark:bg-slate-900 md:p-8">
              <h2 className="mb-5 text-xl font-bold text-slate-800 dark:text-white">
                বাংলা অনুবাদ
              </h2>

              <p className="whitespace-pre-line leading-8 text-slate-700 dark:text-slate-200">
                {story.banglaMeaning}
              </p>
            </section>

            <section className="rounded-2xl bg-white p-6 shadow-lg dark:border dark:border-slate-800 dark:bg-slate-900 md:p-8">
              <h2 className="mb-6 text-xl font-bold text-slate-800 dark:text-white">
                📚 Today&apos;s Vocabulary
              </h2>

              <div className="space-y-4">
                {story.vocabularyExplanation?.map((item, index) => (
                  <div
                    key={`${item.word}-${index}`}
                    className="rounded-xl border border-slate-200 p-5 transition hover:border-purple-300 dark:border-slate-700 dark:hover:border-purple-700"
                  >
                    <div className="mb-2 flex items-center gap-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-purple-100 text-sm font-bold text-purple-700 dark:bg-purple-950 dark:text-purple-300">
                        {index + 1}
                      </span>

                      <h3 className="text-lg font-bold text-slate-800 dark:text-white">
                        {item.word}
                      </h3>
                    </div>

                    <p className="mb-2 text-slate-700 dark:text-slate-200">
                      <span className="font-semibold">বাংলা অর্থ:</span>{" "}
                      {item.meaning}
                    </p>

                    <p className="text-slate-600 dark:text-slate-300">
                      <span className="font-semibold">Example:</span>{" "}
                      {item.example}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <div className="rounded-2xl bg-white p-6 text-center shadow-lg dark:border dark:border-slate-800 dark:bg-slate-900">
              {isRead ? (
                <p className="font-semibold text-green-700 dark:text-green-400">
                  ✓ You have completed the story activity!
                </p>
              ) : (
                <>
                  <p className="mb-5 text-slate-600 dark:text-slate-300">
                    Have you finished reading and understanding the story?
                  </p>

                  <button
                    type="button"
                    onClick={markStoryAsRead}
                    disabled={marking}
                    className="rounded-xl bg-green-600 px-8 py-3 font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:bg-green-300 dark:disabled:bg-green-900"
                  >
                    {marking ? "Saving Progress..." : "✓ Mark as Read"}
                  </button>
                </>
              )}
            </div>

            <div className="flex flex-wrap justify-center gap-3 pb-8">
              <Link
                href={`/lessons/day/${dayNumber}?lesson=${lessonNumber}`}
                className="inline-block rounded-xl bg-indigo-600 px-7 py-3 font-semibold text-white transition hover:bg-indigo-700"
              >
                Back to Daily Activities
              </Link>

              <Link
                href={`/lessons/writing/${dayNumber}?lesson=${lessonNumber}`}
                className="inline-block rounded-xl bg-blue-600 px-7 py-3 font-semibold text-white transition hover:bg-blue-700"
              >
                Practice AI Writing →
              </Link>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
