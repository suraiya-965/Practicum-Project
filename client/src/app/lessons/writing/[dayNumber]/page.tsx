"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import ThemeToggle from "@/components/theme-toggle";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

type FeedbackItem = string | Record<string, unknown>;

interface DayWord {
  _id?: string;
  word: string;
  banglaMeaning: string;
}

interface WritingResult {
  submission?: string;
  correctedText?: string;
  grammarFeedback?: FeedbackItem[];
  spellingFeedback?: FeedbackItem[];
  vocabularyFeedback?: FeedbackItem[];
  suggestions?: string[];
  score?: number;
}

export default function WritingPage() {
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
  const [submission, setSubmission] = useState("");
  const [result, setResult] = useState<WritingResult | null>(null);
  const [initialLoading, setInitialLoading] = useState(isValidRoute);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const getToken = () => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem("token");
  };

  // Load saved writing evaluation and today's 10 vocabulary words
  useEffect(() => {
    if (!isValidRoute) return;

    const loadSavedContent = async () => {
      try {
        setInitialLoading(true);
        setError("");

        const token = getToken();
        if (!token) {
          setError("Please login first to access AI Writing Practice.");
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
            data.message || "Failed to load saved writing data."
          );
        }

        if (Array.isArray(data.words)) {
          setWords(data.words);
        }

        if (data.writing?.submission) {
          setSubmission(data.writing.submission);
          setResult(data.writing);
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

  const evaluateWriting = async () => {
    setError("");
    setSuccess("");

    if (submission.trim().length < 20) {
      setError("Please write at least 20 characters.");
      return;
    }

    if (submission.trim().length > 3000) {
      setError("Your writing cannot exceed 3000 characters.");
      return;
    }

    setLoading(true);

    try {
      const token = getToken();

      if (!token) {
        throw new Error("Please login first.");
      }

      const response = await fetch(`${API_URL}/gemini/evaluate-writing`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          lessonNumber,
          dayNumber,
          submission: submission.trim(),
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {
        const detail =
          data.error && data.error !== data.message
            ? ` (${data.error})`
            : "";
        throw new Error(
          (data.message || "Writing evaluation failed.") + detail
        );
      }

      setResult(data.writing || data.evaluation || data);
      setSuccess(
        data.isDayCompleted
          ? "Congratulations! You completed all activities for this day."
          : "Your writing has been evaluated successfully! Writing activity completed."
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };

  // Highlight which target words appear in the student's paragraph
  const lowerSubmission = submission.toLowerCase();
  const isWordUsed = (word: string) => {
    const escaped = word.trim().toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`\\b${escaped}\\w*\\b`, "i").test(lowerSubmission);
  };

  const renderFeedback = (items?: FeedbackItem[]) => {
    if (!items || items.length === 0) {
      return (
        <p className="text-sm text-slate-500 dark:text-slate-400">
          No issues found. Great job!
        </p>
      );
    }

    return (
      <ul className="space-y-3">
        {items.map((item, index) => (
          <li
            key={index}
            className="rounded-lg bg-slate-50 p-4 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {typeof item === "string" ? (
              <p className="leading-relaxed">{item}</p>
            ) : (
              Object.entries(item).map(([key, value]) => (
                <p key={key} className="mb-1 last:mb-0">
                  <span className="font-semibold capitalize">
                    {key.replace(/([A-Z])/g, " $1")}:{" "}
                  </span>
                  {typeof value === "string" || typeof value === "number"
                    ? String(value)
                    : JSON.stringify(value)}
                </p>
              ))
            )}
          </li>
        ))}
      </ul>
    );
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
    <main className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 px-4 py-10 text-slate-900 transition-colors duration-300 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 dark:text-white">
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
          <span className="mb-4 inline-block rounded-full bg-blue-100 px-4 py-2 text-sm font-semibold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
            AI Powered Learning
          </span>

          <h1 className="mb-3 text-3xl font-bold text-slate-800 dark:text-white md:text-4xl">
            AI Writing Practice
          </h1>

          <p className="text-slate-600 dark:text-slate-300">
            Lesson {lessonNumber} · Day {dayNumber}
          </p>

          <p className="mt-2 text-slate-500 dark:text-slate-400">
            Write a paragraph using today&apos;s vocabulary and improve your
            English with AI feedback.
          </p>
        </div>

        {initialLoading ? (
          <div className="rounded-2xl bg-white p-10 text-center shadow-lg dark:border dark:border-slate-800 dark:bg-slate-900">
            <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
            <p className="text-slate-600 dark:text-slate-300">
              Loading your writing practice...
            </p>
          </div>
        ) : (
          <section className="rounded-2xl bg-white p-6 shadow-lg dark:border dark:border-slate-800 dark:bg-slate-900 md:p-8">
            <h2 className="mb-3 text-xl font-bold text-slate-800 dark:text-white">
              ✍️ Write Your Paragraph
            </h2>

            <p className="mb-4 text-sm text-slate-600 dark:text-slate-300">
              Write at least 20 characters. Maximum 3000 characters.
              Try to use today&apos;s 10 vocabulary words.
            </p>

            {words.length > 0 && (
              <div className="mb-5">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Target Words ({words.filter((w) => isWordUsed(w.word)).length}/{words.length} used)
                </p>
                <div className="flex flex-wrap gap-2">
                  {words.map((item, index) => {
                    const used = isWordUsed(item.word);
                    return (
                      <span
                        key={`${item.word}-${index}`}
                        title={item.banglaMeaning}
                        className={`rounded-full px-3 py-1 text-xs font-semibold transition ${used
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                            : "bg-blue-50 text-blue-700 dark:bg-slate-800 dark:text-blue-300"
                          }`}
                      >
                        {used ? "✓ " : ""}
                        {item.word}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            <textarea
              value={submission}
              onChange={(event) => setSubmission(event.target.value)}
              disabled={loading}
              rows={9}
              maxLength={3000}
              placeholder="Write your English paragraph here..."
              className="w-full resize-y rounded-xl border border-slate-300 bg-white p-4 leading-7 text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:disabled:bg-slate-800"
            />

            <div className="mb-5 mt-2 flex justify-between text-sm text-slate-500 dark:text-slate-400">
              <span>Minimum: 20 characters</span>
              <span>{submission.length}/3000</span>
            </div>

            <button
              type="button"
              onClick={evaluateWriting}
              disabled={loading || submission.trim().length < 20}
              className="w-full rounded-xl bg-blue-600 px-8 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300 dark:disabled:bg-blue-900 md:w-auto"
            >
              {loading
                ? "Evaluating Your Writing..."
                : result
                  ? "↻ Re-evaluate with AI"
                  : "✨ Evaluate with AI"}
            </button>
          </section>
        )}

        {error && (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </div>
        )}

        {success && (
          <div className="mt-6 rounded-xl border border-green-200 bg-green-50 p-4 text-green-700 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300">
            ✓ {success}
          </div>
        )}

        {!initialLoading && result && (
          <div className="mt-8 space-y-6">
            <section className="rounded-2xl bg-white p-6 text-center shadow-lg dark:border dark:border-slate-800 dark:bg-slate-900">
              <h2 className="mb-4 text-xl font-bold text-slate-800 dark:text-white">
                Your Writing Score
              </h2>

              <div className="text-5xl font-bold text-blue-600 dark:text-blue-400">
                {typeof result.score === "number"
                  ? `${result.score}/100`
                  : "Evaluated"}
              </div>

              <p className="mt-3 text-slate-500 dark:text-slate-400">
                Keep practicing to improve your English!
              </p>
            </section>

            <section className="rounded-2xl bg-white p-6 shadow-lg dark:border dark:border-slate-800 dark:bg-slate-900">
              <h2 className="mb-5 text-xl font-bold text-slate-800 dark:text-white">
                📝 Grammar Feedback
              </h2>
              {renderFeedback(result.grammarFeedback)}
            </section>

            <section className="rounded-2xl bg-white p-6 shadow-lg dark:border dark:border-slate-800 dark:bg-slate-900">
              <h2 className="mb-5 text-xl font-bold text-slate-800 dark:text-white">
                🔤 Spelling Feedback
              </h2>
              {renderFeedback(result.spellingFeedback)}
            </section>

            <section className="rounded-2xl bg-white p-6 shadow-lg dark:border dark:border-slate-800 dark:bg-slate-900">
              <h2 className="mb-5 text-xl font-bold text-slate-800 dark:text-white">
                📚 Vocabulary Feedback
              </h2>
              {renderFeedback(result.vocabularyFeedback)}
            </section>

            <section className="rounded-2xl bg-white p-6 shadow-lg dark:border dark:border-slate-800 dark:bg-slate-900">
              <h2 className="mb-5 text-xl font-bold text-slate-800 dark:text-white">
                💡 Suggestions for Improvement
              </h2>

              {result.suggestions && result.suggestions.length > 0 ? (
                <ul className="list-disc space-y-2 pl-6 text-slate-700 dark:text-slate-200">
                  {result.suggestions.map((suggestion, index) => (
                    <li key={index}>{suggestion}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-slate-500 dark:text-slate-400">
                  No additional suggestions.
                </p>
              )}
            </section>

            <section className="rounded-2xl bg-white p-6 shadow-lg dark:border dark:border-slate-800 dark:bg-slate-900">
              <h2 className="mb-5 text-xl font-bold text-slate-800 dark:text-white">
                ✨ Corrected Paragraph
              </h2>

              <p className="whitespace-pre-line leading-8 text-slate-700 dark:text-slate-200">
                {result.correctedText || "No corrected text returned."}
              </p>
            </section>

            <div className="flex flex-wrap justify-center gap-3 pb-8">
              <Link
                href={`/lessons/day/${dayNumber}?lesson=${lessonNumber}`}
                className="inline-block rounded-xl bg-indigo-600 px-7 py-3 font-semibold text-white transition hover:bg-indigo-700"
              >
                Back to Daily Activities
              </Link>
              <Link
                href={`/lessons/story/${dayNumber}?lesson=${lessonNumber}`}
                className="inline-block rounded-xl bg-purple-600 px-7 py-3 font-semibold text-white transition hover:bg-purple-700"
              >
                Read AI Story
              </Link>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
