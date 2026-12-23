
"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

interface FeedbackItem {
  [key: string]: unknown;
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
  const params = useParams();
  const searchParams = useSearchParams();

  const dayNumber = Number(params.dayNumber);
  const lessonNumber = Number(searchParams.get("lesson") || 1);

  const [submission, setSubmission] = useState("");
  const [result, setResult] = useState<WritingResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const getToken = () => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem("token");
  };

  const evaluateWriting = async () => {
    setError("");
    setSuccess("");
    setResult(null);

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

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Writing evaluation failed.");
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

  const renderFeedback = (items?: FeedbackItem[]) => {
    if (!items || items.length === 0) {
      return (
        <p className="text-gray-500 text-sm">No issues found. Great job!</p>
      );
    }

    return (
      <ul className="space-y-3">
        {items.map((item, index) => (
          <li
            key={index}
            className="bg-gray-50 rounded-lg p-4 text-gray-700"
          >
            {Object.entries(item).map(([key, value]) => (
              <p key={key} className="mb-1 last:mb-0">
                <span className="font-semibold capitalize">
                  {key.replace(/([A-Z])/g, " $1")}:{" "}
                </span>
                {typeof value === "string" || typeof value === "number"
                  ? String(value)
                  : JSON.stringify(value)}
              </p>
            ))}
          </li>
        ))}
      </ul>
    );
  };

  if (
    !Number.isInteger(dayNumber) ||
    dayNumber < 1 ||
    dayNumber > 10 ||
    !Number.isInteger(lessonNumber) ||
    lessonNumber < 1 ||
    lessonNumber > 10
  ) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6">
        <p className="text-red-600">Invalid lesson or day number.</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 px-4 py-10">
      <div className="max-w-4xl mx-auto">
        <Link
          href={`/lessons/day/${dayNumber}?lesson=${lessonNumber}`}
          className="inline-flex items-center gap-2 text-indigo-600 hover:text-indigo-800 font-medium mb-8"
        >
          ← Back to Day {dayNumber}
        </Link>

        <div className="text-center mb-10">
          <span className="inline-block bg-blue-100 text-blue-700 px-4 py-2 rounded-full text-sm font-semibold mb-4">
            AI Powered Learning
          </span>

          <h1 className="text-3xl md:text-4xl font-bold text-gray-800 mb-3">
            AI Writing Practice
          </h1>

          <p className="text-gray-600">
            Lesson {lessonNumber} · Day {dayNumber}
          </p>

          <p className="text-gray-500 mt-2">
            Write a paragraph using today&apos;s vocabulary and improve your
            English with AI feedback.
          </p>
        </div>

        <section className="bg-white rounded-2xl shadow-lg p-6 md:p-8">
          <h2 className="text-xl font-bold text-gray-800 mb-3">
            ✍️ Write Your Paragraph
          </h2>

          <p className="text-gray-600 text-sm mb-5">
            Write at least 20 characters. Maximum 3000 characters.
            Try to use today&apos;s 10 vocabulary words.
          </p>

          <textarea
            value={submission}
            onChange={(event) => setSubmission(event.target.value)}
            disabled={loading}
            rows={9}
            maxLength={3000}
            placeholder="Write your English paragraph here..."
            className="w-full border border-gray-300 rounded-xl p-4 text-gray-800 leading-7 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-y disabled:bg-gray-100"
          />

          <div className="flex justify-between text-sm text-gray-500 mt-2 mb-5">
            <span>Minimum: 20 characters</span>
            <span>{submission.length}/3000</span>
          </div>

          <button
            onClick={evaluateWriting}
            disabled={loading || submission.trim().length < 20}
            className="w-full md:w-auto bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold px-8 py-3 rounded-xl transition"
          >
            {loading ? "Evaluating Your Writing..." : "✨ Evaluate with AI"}
          </button>
        </section>

        {error && (
          <div className="mt-6 bg-red-50 border border-red-200 text-red-700 rounded-xl p-4">
            {error}
          </div>
        )}

        {success && (
          <div className="mt-6 bg-green-50 border border-green-200 text-green-700 rounded-xl p-4">
            ✓ {success}
          </div>
        )}

        {result && (
          <div className="space-y-6 mt-8">
            <section className="bg-white rounded-2xl shadow-lg p-6 text-center">
              <h2 className="text-xl font-bold text-gray-800 mb-4">
                Your Writing Score
              </h2>

              <div className="text-5xl font-bold text-blue-600">
                {typeof result.score === "number"
                  ? `${result.score}/100`
                  : "Evaluated"}
              </div>

              <p className="text-gray-500 mt-3">
                Keep practicing to improve your English!
              </p>
            </section>

            <section className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-xl font-bold text-gray-800 mb-5">
                📝 Grammar Feedback
              </h2>
              {renderFeedback(result.grammarFeedback)}
            </section>

            <section className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-xl font-bold text-gray-800 mb-5">
                🔤 Spelling Feedback
              </h2>
              {renderFeedback(result.spellingFeedback)}
            </section>

            <section className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-xl font-bold text-gray-800 mb-5">
                📚 Vocabulary Feedback
              </h2>
              {renderFeedback(result.vocabularyFeedback)}
            </section>

            <section className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-xl font-bold text-gray-800 mb-5">
                💡 Suggestions for Improvement
              </h2>

              {result.suggestions && result.suggestions.length > 0 ? (
                <ul className="list-disc pl-6 space-y-2 text-gray-700">
                  {result.suggestions.map((suggestion, index) => (
                    <li key={index}>{suggestion}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-gray-500">No additional suggestions.</p>
              )}
            </section>

            <section className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-xl font-bold text-gray-800 mb-5">
                ✨ Corrected Paragraph
              </h2>

              <p className="text-gray-700 leading-8 whitespace-pre-line">
                {result.correctedText || "No corrected text returned."}
              </p>
            </section>

            <div className="text-center pb-8">
              <Link
                href={`/lessons/day/${dayNumber}?lesson=${lessonNumber}`}
                className="inline-block bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-7 py-3 rounded-xl transition"
              >
                Back to Daily Activities
              </Link>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
