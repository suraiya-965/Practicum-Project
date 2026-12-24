
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

interface QuizOption {
  optionId: string;
  meaning: string;
}

interface Question {
  questionNumber: number;
  wordId: string;
  question: string;
  isCustom?: boolean;
  options: QuizOption[];
}

interface QuizResult {
  score: number;
  totalQuestions: number;
  percentage: number;
  unlockedNextLesson: boolean;
  nextLesson: number | null;
  paymentRequired?: boolean;
}

const API_URL = "http://localhost:5000/api/quiz";

export default function QuizPage() {
  const params = useParams<{ lessonNumber: string }>();
  const router = useRouter();

  const lessonNumber = Number(params.lessonNumber);

  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>(
    {}
  );

  const [currentIndex, setCurrentIndex] = useState(0);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [result, setResult] = useState<QuizResult | null>(null);

  const [showConfirmation, setShowConfirmation] = useState(false);

  // Fetch Quiz Questions
  useEffect(() => {
    const fetchQuiz = async () => {
      try {
        setLoading(true);
        setError("");

        if (
          !Number.isInteger(lessonNumber) ||
          lessonNumber < 1 ||
          lessonNumber > 10
        ) {
          throw new Error("Invalid lesson number.");
        }

        const token = localStorage.getItem("token");

        if (!token) {
          router.push("/login");
          return;
        }

        const response = await fetch(
          `${API_URL}/${lessonNumber}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to load quiz."
          );
        }

        if (
          !Array.isArray(data.questions) ||
          data.questions.length !== 20
        ) {
          throw new Error(
            "Quiz must contain exactly 20 questions."
          );
        }

        setQuestions(data.questions);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load quiz."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchQuiz();
  }, [lessonNumber, router]);

  const currentQuestion = questions[currentIndex];

  const answeredCount = Object.keys(answers).length;

  // Select an answer
  const selectAnswer = (optionId: string) => {
    if (!currentQuestion || result) return;

    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.wordId]: optionId,
    }));
  };

  // Submit Quiz
  const submitQuiz = async () => {
    if (answeredCount !== 20) {
      setShowConfirmation(false);
      setError(
        "Please answer all 20 questions before submitting."
      );
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setShowConfirmation(false);

      const token = localStorage.getItem("token");

      if (!token) {
        router.push("/login");
        return;
      }

      const formattedAnswers = questions.map((question) => ({
        wordId: question.wordId,
        selectedOptionId: answers[question.wordId],
      }));

      const response = await fetch(
        `${API_URL}/${lessonNumber}/submit`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            answers: formattedAnswers,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Quiz submission failed."
        );
      }

      setResult({
        score: data.score,
        totalQuestions: data.totalQuestions,
        percentage: data.percentage,
        unlockedNextLesson: data.unlockedNextLesson,
        nextLesson: data.nextLesson,
        paymentRequired: Boolean(data.paymentRequired),
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to submit quiz."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Loading Screen
  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
          <p className="font-semibold text-slate-600 dark:text-slate-300">
            Preparing your Final Quiz...
          </p>
        </div>
      </main>
    );
  }

  // Error Screen
  if (error && questions.length === 0) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 dark:bg-slate-950">
        <div className="max-w-md rounded-2xl bg-white p-8 text-center shadow-lg dark:bg-slate-900">
          <div className="mb-4 text-4xl">😕</div>

          <h2 className="text-xl font-bold dark:text-white">
            Unable to Load Quiz
          </h2>

          <p className="mt-3 text-sm text-red-500">
            {error}
          </p>

          <Link
            href="/lessons"
            className="mt-6 inline-block rounded-xl bg-blue-600 px-6 py-3 font-bold text-white"
          >
            Back to Lessons
          </Link>
        </div>
      </main>
    );
  }

  // Quiz Result Screen
  if (result) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-10 dark:bg-slate-950">
        <div className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl dark:border-slate-800 dark:bg-slate-900 sm:p-12">
          <div className="mb-5 text-6xl">
            {result.score >= 15 ? "🏆" : "🎉"}
          </div>

          <h1 className="text-3xl font-extrabold text-[#10234d] dark:text-white">
            Quiz Completed!
          </h1>

          <p className="mt-3 text-slate-500 dark:text-slate-400">
            You have successfully submitted Lesson {lessonNumber} Final Quiz.
          </p>

          <div className="my-8 rounded-2xl bg-blue-50 p-8 dark:bg-slate-800">
            <p className="text-sm font-bold text-slate-500 dark:text-slate-400">
              YOUR SCORE
            </p>

            <h2 className="mt-3 text-6xl font-extrabold text-blue-600 dark:text-blue-400">
              {result.score}
              <span className="text-3xl text-slate-400">
                /20
              </span>
            </h2>

            <p className="mt-4 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {result.percentage}%
            </p>
          </div>

          <div className="rounded-xl bg-emerald-50 p-5 dark:bg-emerald-950/30">
            <p className="font-bold text-emerald-700 dark:text-emerald-400">
              ✓ Lesson {lessonNumber} Quiz Completed!
            </p>

            {result.nextLesson && (
              <p className="mt-2 text-sm text-emerald-700 dark:text-emerald-300">
                Lesson {result.nextLesson} is now unlocked.
              </p>
            )}

            {result.paymentRequired && (
              <p className="mt-2 text-sm font-semibold text-amber-700 dark:text-amber-300">
                Complete a one-time payment (৳499) to unlock Lessons 6–10.
              </p>
            )}

            {!result.nextLesson && !result.paymentRequired && (
              <p className="mt-2 text-sm text-emerald-700 dark:text-emerald-300">
                Congratulations! You have completed all 10 lessons.
              </p>
            )}
          </div>

          {result.paymentRequired ? (
            <Link
              href="/payment"
              className="mt-7 inline-block w-full rounded-xl bg-gradient-to-r from-pink-600 to-blue-600 px-7 py-4 font-bold text-white transition hover:opacity-95"
            >
              👑 Proceed to Payment (৳499) →
            </Link>
          ) : result.nextLesson ? (
            <Link
              href="/lessons"
              className="mt-7 inline-block w-full rounded-xl bg-blue-600 px-7 py-4 font-bold text-white transition hover:bg-blue-700"
            >
              Continue to Next Lesson →
            </Link>
          ) : (
            <Link
              href="/certificate"
              className="mt-7 inline-block w-full rounded-xl bg-gradient-to-r from-amber-500 to-blue-600 px-7 py-4 font-bold text-white transition hover:opacity-95"
            >
              🎓 View Your Certificate / Result →
            </Link>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-white">

      {/* HEADER */}
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Link
            href="/lessons"
            className="font-bold text-blue-600 dark:text-blue-400"
          >
            ← Back to Lessons
          </Link>

          <span className="font-bold">
            English Janala
          </span>
        </nav>
      </header>

      <section className="mx-auto max-w-4xl px-5 py-10">

        {/* TITLE */}
        <div className="mb-8 text-center">
          <span className="rounded-full bg-purple-100 px-4 py-2 text-xs font-bold text-purple-700 dark:bg-purple-950 dark:text-purple-300">
            LESSON {lessonNumber} · FINAL QUIZ
          </span>

          <h1 className="mt-5 text-3xl font-extrabold text-[#10234d] dark:text-white sm:text-4xl">
            Test Your Vocabulary!
          </h1>

          <p className="mt-3 text-slate-500 dark:text-slate-400">
            Choose the correct Bangla meaning for each English word.
          </p>
        </div>

        {/* QUIZ PROGRESS */}
        <div className="mb-7 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex justify-between text-sm font-bold">
            <span>Question Progress</span>
            <span className="text-blue-600 dark:text-blue-400">
              {answeredCount}/20 Answered
            </span>
          </div>

          <div className="h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-blue-600 transition-all"
              style={{
                width: `${(answeredCount / 20) * 100}%`,
              }}
            />
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {questions.map((question, index) => (
              <button
                key={question.wordId}
                onClick={() => setCurrentIndex(index)}
                className={`h-9 w-9 rounded-lg text-xs font-bold transition ${
                  currentIndex === index
                    ? "bg-blue-600 text-white"
                    : answers[question.wordId]
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400"
                      : "bg-slate-100 text-slate-500 dark:bg-slate-800"
                }`}
              >
                {index + 1}
              </button>
            ))}
          </div>
        </div>

        {/* QUESTION CARD */}
        {currentQuestion && (
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-lg dark:border-slate-800 dark:bg-slate-900 sm:p-10">

            <div className="flex items-center justify-between">
              <span className="rounded-full bg-blue-50 px-4 py-2 text-xs font-bold text-blue-600 dark:bg-blue-950 dark:text-blue-400">
                QUESTION {currentIndex + 1} OF 20
              </span>

              <span className="text-sm font-bold text-slate-400">
                1 Point
              </span>
            </div>

            <h2 className="mt-9 text-center text-sm font-semibold text-slate-500 dark:text-slate-400">
              {currentQuestion.isCustom
                ? "Choose the correct answer:"
                : "What is the Bangla meaning of this word?"}
            </h2>

            <h3
              className={`mt-5 break-words text-center font-extrabold text-[#10234d] dark:text-white ${
                currentQuestion.isCustom
                  ? "text-2xl sm:text-3xl"
                  : "text-4xl sm:text-5xl"
              }`}
            >
              {currentQuestion.question}
            </h3>

            {/* OPTIONS */}
            <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {currentQuestion.options.map((option, index) => {
                const selected =
                  answers[currentQuestion.wordId] ===
                  option.optionId;

                const letters = ["A", "B", "C", "D"];

                return (
                  <button
                    key={option.optionId}
                    onClick={() =>
                      selectAnswer(option.optionId)
                    }
                    className={`flex min-h-[75px] items-center gap-4 rounded-2xl border-2 p-5 text-left transition ${
                      selected
                        ? "border-blue-600 bg-blue-50 dark:bg-blue-950/40"
                        : "border-slate-200 bg-white hover:border-blue-300 dark:border-slate-700 dark:bg-slate-800"
                    }`}
                  >
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-extrabold ${
                        selected
                          ? "bg-blue-600 text-white"
                          : "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {letters[index]}
                    </span>

                    <span className="font-semibold">
                      {option.meaning}
                    </span>
                  </button>
                );
              })}
            </div>

            {answers[currentQuestion.wordId] && (
              <p className="mt-5 text-center text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                ✓ Answer selected
              </p>
            )}
          </div>
        )}

        {/* ERROR */}
        {error && (
          <div className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-600 dark:bg-red-950 dark:text-red-300">
            {error}
          </div>
        )}

        {/* NAVIGATION */}
        <div className="mt-7 flex items-center justify-between gap-3">
          <button
            onClick={() =>
              setCurrentIndex((prev) => prev - 1)
            }
            disabled={currentIndex === 0}
            className="rounded-xl border border-slate-200 px-5 py-3 font-bold transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            ← Previous
          </button>

          {currentIndex < 19 ? (
            <button
              onClick={() =>
                setCurrentIndex((prev) => prev + 1)
              }
              className="rounded-xl bg-blue-600 px-7 py-3 font-bold text-white transition hover:bg-blue-700"
            >
              Next →
            </button>
          ) : (
            <button
              onClick={() => setShowConfirmation(true)}
              disabled={submitting || answeredCount !== 20}
              className="rounded-xl bg-emerald-600 px-7 py-3 font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Submit Quiz ✓
            </button>
          )}
        </div>

        {/* SUBMIT CONFIRMATION */}
        {showConfirmation && (
          <div className="mt-7 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center dark:border-emerald-900 dark:bg-emerald-950/30">
            <h3 className="text-xl font-extrabold text-emerald-800 dark:text-emerald-300">
              Submit Your Quiz?
            </h3>

            <p className="mt-2 text-sm text-emerald-700 dark:text-emerald-400">
              You have answered all 20 questions. Are you ready to submit?
            </p>

            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button
                onClick={() => setShowConfirmation(false)}
                disabled={submitting}
                className="rounded-xl border border-slate-300 px-6 py-3 font-bold dark:border-slate-700"
              >
                Go Back
              </button>

              <button
                onClick={submitQuiz}
                disabled={submitting}
                className="rounded-xl bg-emerald-600 px-7 py-3 font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {submitting ? "Submitting..." : "Confirm Submit"}
              </button>
            </div>
          </div>
        )}
      </section>

      <footer className="mt-10 border-t border-slate-200 py-6 text-center text-sm text-slate-500 dark:border-slate-800">
        © 2026 English Janala. All rights reserved.
      </footer>
    </main>
  );
}
