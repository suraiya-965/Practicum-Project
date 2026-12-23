
"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";

interface Word {
  _id: string;
  lessonNumber: number;
  dayNumber: number;
  word: string;
  banglaMeaning: string;
  englishMeaning: string;
  pronunciation: string;
  partOfSpeech: string;
  exampleSentence: string;
  exampleTranslation: string;
  mnemonic?: string;
  synonyms?: string[];
  antonyms?: string[];
}

interface WordProgress {
  _id: string;
  word: string | { _id: string };
  status: "learned" | "weak" | "bookmarked";
}

interface DayActivities {
  wordsCompleted: boolean;
  storyCompleted: boolean;
  writingCompleted: boolean;
}

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export default function DayPage() {
  const params = useParams<{ dayNumber: string }>();
  const searchParams = useSearchParams();

  const dayNumber = Number(params.dayNumber);
  const lessonNumber = Number(searchParams.get("lesson") || 1);

  const [words, setWords] = useState<Word[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const [learned, setLearned] = useState<string[]>([]);
  const [review, setReview] = useState<string[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [dayCompleted, setDayCompleted] = useState(false);
  const [completingDay, setCompletingDay] = useState(false);
  const [completionError, setCompletionError] = useState("");

  const [activities, setActivities] = useState<DayActivities>({
    wordsCompleted: false,
    storyCompleted: false,
    writingCompleted: false,
  });

  const completionAttempted = useRef(false);

  // Load words and saved progress
  useEffect(() => {
    if (
      !Number.isInteger(dayNumber) ||
      dayNumber < 1 ||
      dayNumber > 10 ||
      !Number.isInteger(lessonNumber) ||
      lessonNumber < 1 ||
      lessonNumber > 10
    ) {
      setError(
        "Invalid lesson or day. Please select a lesson and day between 1 and 10."
      );
      setLoading(false);
      return;
    }

    const fetchData = async () => {
      try {
        setLoading(true);
        setError("");
        setActionError("");
        setDayCompleted(false);
        setCompletionError("");
        completionAttempted.current = false;

        const response = await fetch(
          `${API_URL}/words/lesson/${lessonNumber}/day/${dayNumber}`
        );

        if (!response.ok) {
          throw new Error("Unable to fetch words.");
        }

        const data = await response.json();

        const fetchedWords = Array.isArray(data)
          ? data
          : data.words;

        if (!Array.isArray(fetchedWords)) {
          throw new Error("Invalid API response.");
        }

        setWords(fetchedWords);
        setCurrentIndex(0);
        setFlipped(false);
        setLearned([]);
        setReview([]);

        const token = localStorage.getItem("token");

        if (!token) {
          setActionError(
            "Please login to save your learning progress."
          );
          return;
        }

        const progressResponse = await fetch(
          `${API_URL}/words/progress/lesson/${lessonNumber}/day/${dayNumber}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!progressResponse.ok) {
          const errorData = await progressResponse
            .json()
            .catch(() => ({}));

          throw new Error(
            errorData.message ||
              "Unable to load saved progress."
          );
        }

        const progressData = await progressResponse.json();

        if (!Array.isArray(progressData.progress)) {
          throw new Error("Invalid progress response.");
        }

        const savedDayCompleted = Boolean(
          progressData.isCompleted
        );

        setDayCompleted(savedDayCompleted);

        const savedActivities = progressData.activities || {};

        setActivities({
          wordsCompleted: Boolean(
            savedActivities.wordsCompleted
          ),
          storyCompleted: Boolean(
            savedActivities.storyCompleted
          ),
          writingCompleted: Boolean(
            savedActivities.writingCompleted
          ),
        });

        completionAttempted.current =
          Boolean(savedActivities.wordsCompleted);

        if (savedDayCompleted && fetchedWords.length > 0) {
          setCurrentIndex(fetchedWords.length - 1);
        }

        const learnedIds: string[] = [];
        const reviewIds: string[] = [];

        progressData.progress.forEach(
          (item: WordProgress) => {
            const wordId =
              typeof item.word === "string"
                ? item.word
                : item.word._id;

            if (item.status === "learned") {
              learnedIds.push(wordId);
            }

            if (item.status === "weak") {
              reviewIds.push(wordId);
            }
          }
        );

        setLearned(learnedIds);
        setReview(reviewIds);
      } catch (err) {
        console.error("Loading error:", err);

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load vocabulary."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [dayNumber, lessonNumber]);

  const currentWord = words[currentIndex];

  const progress =
    words.length > 0
      ? Math.round(
          ((currentIndex + 1) / words.length) * 100
        )
      : 0;

  // Complete vocabulary activity
  const completeDay = async () => {
    if (
      dayCompleted ||
      completingDay ||
      completionAttempted.current
    ) {
      return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      setCompletionError(
        "Please login to save your day completion."
      );
      return;
    }

    completionAttempted.current = true;
    setCompletingDay(true);
    setCompletionError("");

    try {
      const response = await fetch(
        `${API_URL}/words/complete-day`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            lessonNumber,
            dayNumber,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to complete this day."
        );
      }

      setActivities((prev) => ({
        ...prev,
        wordsCompleted: true,
      }));

      setDayCompleted(Boolean(data.isCompleted));
    } catch (err) {
      completionAttempted.current = false;

      setCompletionError(
        err instanceof Error
          ? err.message
          : "Unable to save day completion."
      );
    } finally {
      setCompletingDay(false);
    }
  };

  // Automatically complete vocabulary activity
  useEffect(() => {
    if (
      words.length === 10 &&
      currentIndex === words.length - 1 &&
      !activities.wordsCompleted &&
      !completionAttempted.current
    ) {
      completeDay();
    }
  }, [
    currentIndex,
    words.length,
    activities.wordsCompleted,
  ]);

  // Next word
  const nextWord = () => {
    if (currentIndex < words.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setFlipped(false);
      setSuccessMessage("");
      setActionError("");
    }
  };

  // Previous word
  const previousWord = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
      setFlipped(false);
      setSuccessMessage("");
      setActionError("");
    }
  };

  // Save word progress
  const saveProgress = async (
    status: "learned" | "weak"
  ) => {
    if (!currentWord || saving) return;

    const token = localStorage.getItem("token");

    if (!token) {
      setActionError(
        "Please login first to save your progress."
      );
      return;
    }

    setSaving(true);
    setActionError("");
    setSuccessMessage("");

    try {
      const response = await fetch(
        `${API_URL}/words/progress`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            wordId: currentWord._id,
            status,
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to save progress."
        );
      }

      if (status === "learned") {
        setLearned((prev) =>
          prev.includes(currentWord._id)
            ? prev
            : [...prev, currentWord._id]
        );

        setReview((prev) =>
          prev.filter((id) => id !== currentWord._id)
        );

        setSuccessMessage("Word marked as learned!");
      }

      if (status === "weak") {
        setReview((prev) =>
          prev.includes(currentWord._id)
            ? prev
            : [...prev, currentWord._id]
        );

        setLearned((prev) =>
          prev.filter((id) => id !== currentWord._id)
        );

        setSuccessMessage("Word added to Need Review!");
      }

      if (currentIndex < words.length - 1) {
        setCurrentIndex((prev) => prev + 1);
        setFlipped(false);
      }
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Unable to save progress."
      );
    } finally {
      setSaving(false);
    }
  };

  // Text to Speech
  const speakWord = () => {
    if (!currentWord || !window.speechSynthesis) return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(
      currentWord.word
    );

    utterance.lang = "en-US";
    window.speechSynthesis.speak(utterance);
  };

  // Loading screen
  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />

          <p className="font-semibold text-slate-600 dark:text-slate-300">
            Loading your vocabulary...
          </p>
        </div>
      </main>
    );
  }

  // Error screen
  if (error || words.length === 0) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 dark:bg-slate-950">
        <div className="max-w-md rounded-2xl bg-white p-8 text-center shadow-lg dark:bg-slate-900">
          <div className="mb-3 text-4xl">😕</div>

          <h2 className="text-xl font-bold text-slate-800 dark:text-white">
            Unable to Load Words
          </h2>

          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            {error || "No vocabulary words found."}
          </p>

          <button
            onClick={() => window.location.reload()}
            className="mt-5 rounded-xl bg-blue-600 px-6 py-3 font-bold text-white hover:bg-blue-700"
          >
            Try Again
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 transition-colors duration-300 dark:bg-slate-950 dark:text-white">

      {/* HEADER */}
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <nav className="mx-auto flex max-w-[1200px] items-center justify-between px-5 py-4">
          <Link
            href="/lessons"
            className="text-sm font-bold text-blue-600 hover:underline dark:text-blue-400"
          >
            ← Back to Lessons
          </Link>

          <span className="font-bold text-slate-700 dark:text-slate-200">
            English Janala
          </span>
        </nav>
      </header>

      {/* MAIN CONTENT */}
      <section className="mx-auto max-w-4xl px-5 py-10">

        {/* TITLE */}
        <div className="mb-8 text-center">
          <span className="rounded-full bg-blue-100 px-4 py-2 text-xs font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
            LESSON {lessonNumber} · DAY {dayNumber}
          </span>

          <h1 className="mt-5 text-3xl font-extrabold text-[#10234d] dark:text-white sm:text-4xl">
            Let's Learn New Words!
          </h1>

          <p className="mt-3 text-slate-500 dark:text-slate-400">
            Learn 10 essential English words with Bangla meanings.
          </p>
        </div>

        {/* PROGRESS */}
        <div className="mb-7 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm font-bold">
              Your Learning Progress
            </span>

            <span className="text-sm font-bold text-blue-600 dark:text-blue-400">
              {progress}% Completed
            </span>
          </div>

          <div className="h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>✓ Known: {learned.length}</span>
            <span>↻ Need Review: {review.length}</span>
          </div>
        </div>

        {/* FLASHCARD */}
        <div
          className="cursor-pointer"
          onClick={() => setFlipped((prev) => !prev)}
        >
          <div className="flex min-h-[390px] flex-col items-center justify-center rounded-3xl border border-blue-100 bg-white p-7 text-center shadow-lg transition hover:shadow-xl dark:border-slate-700 dark:bg-slate-900 sm:p-12">

            {!flipped ? (
              <>
                <span className="mb-8 rounded-full bg-blue-50 px-4 py-2 text-xs font-bold uppercase tracking-wider text-blue-600 dark:bg-slate-800 dark:text-blue-400">
                  English Word
                </span>

                <h2 className="break-words text-4xl font-extrabold text-[#10234d] dark:text-white sm:text-6xl">
                  {currentWord.word}
                </h2>

                <p className="mt-5 text-lg text-slate-500 dark:text-slate-400">
                  {currentWord.pronunciation}
                </p>

                <p className="mt-2 text-sm font-semibold text-blue-600 dark:text-blue-400">
                  {currentWord.partOfSpeech}
                </p>

                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    speakWord();
                  }}
                  className="mt-8 rounded-full bg-blue-50 px-6 py-3 font-bold text-blue-700 transition hover:bg-blue-100 dark:bg-slate-800 dark:text-blue-300"
                >
                  🔊 Listen to Pronunciation
                </button>

                <p className="mt-8 text-xs text-slate-400">
                  Tap the card to see the meaning ↓
                </p>
              </>
            ) : (
              <>
                <span className="mb-6 rounded-full bg-emerald-50 px-4 py-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  Meaning & Examples
                </span>

                <h2 className="text-3xl font-extrabold text-[#10234d] dark:text-white">
                  {currentWord.word}
                </h2>

                <p className="mt-4 text-2xl font-bold text-blue-600 dark:text-blue-400">
                  {currentWord.banglaMeaning}
                </p>

                <p className="mt-3 max-w-lg text-sm text-slate-600 dark:text-slate-300">
                  {currentWord.englishMeaning}
                </p>

                <div className="mt-7 w-full rounded-2xl bg-slate-50 p-5 text-left dark:bg-slate-800">
                  <p className="text-xs font-bold uppercase text-blue-600 dark:text-blue-400">
                    Example Sentence
                  </p>

                  <p className="mt-2 font-semibold">
                    {currentWord.exampleSentence}
                  </p>

                  <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                    {currentWord.exampleTranslation}
                  </p>
                </div>

                <div className="mt-5 grid w-full grid-cols-1 gap-3 text-left sm:grid-cols-2">
                  <div className="rounded-xl bg-emerald-50 p-4 dark:bg-emerald-950/30">
                    <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      Synonyms
                    </p>

                    <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
                      {currentWord.synonyms?.join(", ") || "Not available"}
                    </p>
                  </div>

                  <div className="rounded-xl bg-orange-50 p-4 dark:bg-orange-950/30">
                    <p className="text-xs font-bold text-orange-700 dark:text-orange-400">
                      Antonyms
                    </p>

                    <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
                      {currentWord.antonyms?.join(", ") || "Not available"}
                    </p>
                  </div>
                </div>

                {currentWord.mnemonic && (
                  <div className="mt-4 w-full rounded-xl bg-purple-50 p-4 text-left dark:bg-purple-950/30">
                    <p className="text-xs font-bold text-purple-700 dark:text-purple-400">
                      💡 Memory Tip
                    </p>

                    <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
                      {currentWord.mnemonic}
                    </p>
                  </div>
                )}

                <p className="mt-6 text-xs text-slate-400">
                  Tap the card to see the word again ↑
                </p>
              </>
            )}
          </div>
        </div>

        {/* ACTION MESSAGE */}
        {actionError && (
          <div className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-600 dark:bg-red-950 dark:text-red-300">
            {actionError}
          </div>
        )}

        {successMessage && (
          <div className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
            ✓ {successMessage}
          </div>
        )}

        {/* ACTION BUTTONS */}
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            onClick={() => saveProgress("weak")}
            disabled={saving}
            className="rounded-xl border-2 border-orange-200 bg-white px-4 py-4 text-sm font-bold text-orange-600 transition hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-orange-900 dark:bg-slate-900 dark:hover:bg-orange-950/30"
          >
            {saving ? "Saving..." : "↻ Need Review"}
          </button>

          <button
            onClick={() => saveProgress("learned")}
            disabled={saving}
            className="rounded-xl bg-blue-600 px-4 py-4 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Saving..." : "✓ Know It"}
          </button>
        </div>

        {/* NAVIGATION */}
        <div className="mt-6 flex items-center justify-between gap-3">
          <button
            onClick={previousWord}
            disabled={currentIndex === 0 || saving}
            className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            ← Previous
          </button>

          <span className="text-sm font-bold text-slate-500 dark:text-slate-400">
            {currentIndex + 1} of {words.length}
          </span>

          <button
            onClick={nextWord}
            disabled={
              currentIndex === words.length - 1 || saving
            }
            className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next →
          </button>
        </div>

        {/* DAILY ACTIVITIES */}
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-xl font-extrabold">
            📚 Complete Your Daily Activities
          </h3>

          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Complete all three activities to finish Day {dayNumber}.
          </p>

          <div className="mt-5 space-y-3">
            <div className="flex items-center justify-between rounded-xl bg-slate-50 p-4 dark:bg-slate-800">
              <span className="font-semibold">
                📖 Vocabulary Learning
              </span>

              <span
                className={
                  activities.wordsCompleted
                    ? "text-sm font-bold text-emerald-600"
                    : "text-sm font-bold text-orange-500"
                }
              >
                {activities.wordsCompleted
                  ? "✓ Completed"
                  : "Pending"}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-slate-50 p-4 dark:bg-slate-800">
              <span className="font-semibold">
                ✨ AI Story
              </span>

              <span
                className={
                  activities.storyCompleted
                    ? "text-sm font-bold text-emerald-600"
                    : "text-sm font-bold text-orange-500"
                }
              >
                {activities.storyCompleted
                  ? "✓ Completed"
                  : "Pending"}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-slate-50 p-4 dark:bg-slate-800">
              <span className="font-semibold">
                ✍️ AI Writing
              </span>

              <span
                className={
                  activities.writingCompleted
                    ? "text-sm font-bold text-emerald-600"
                    : "text-sm font-bold text-orange-500"
                }
              >
                {activities.writingCompleted
                  ? "✓ Completed"
                  : "Pending"}
              </span>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Link
              href={`/lessons/story/${dayNumber}?lesson=${lessonNumber}`}
              className="rounded-xl bg-purple-600 px-5 py-4 text-center font-bold text-white transition hover:bg-purple-700"
            >
              ✨ Read AI Story
            </Link>

            <Link
              href={`/lessons/writing/${dayNumber}?lesson=${lessonNumber}`}
              className="rounded-xl bg-indigo-600 px-5 py-4 text-center font-bold text-white transition hover:bg-indigo-700"
            >
              ✍️ Practice AI Writing
            </Link>
          </div>
        </div>

        {/* COMPLETION */}
        {currentIndex === words.length - 1 && (
          <div className="mt-8 rounded-2xl border border-blue-100 bg-blue-50 p-6 text-center dark:border-slate-700 dark:bg-slate-900">
            <h3 className="text-xl font-extrabold">
              🎉 You reached the last word!
            </h3>

            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              You have viewed all 10 words of Day {dayNumber}.
            </p>

            {completingDay && (
              <p className="mt-4 text-sm font-semibold text-blue-600 dark:text-blue-400">
                Saving your vocabulary progress...
              </p>
            )}

            {completionError && (
              <p className="mt-4 text-sm text-red-600 dark:text-red-400">
                {completionError}
              </p>
            )}

            {dayCompleted && (
              <p className="mt-3 font-semibold text-emerald-600 dark:text-emerald-400">
                ✓ Day {dayNumber} Completed!
              </p>
            )}

            {!dayCompleted && !completingDay && (
              <p className="mt-4 text-sm font-medium text-slate-600 dark:text-slate-400">
                Complete your AI Story and AI Writing activities to finish this day.
              </p>
            )}

            {!dayCompleted &&
              !completingDay &&
              completionError && (
                <button
                  onClick={completeDay}
                  className="mt-5 rounded-xl bg-blue-600 px-7 py-3 font-bold text-white transition hover:bg-blue-700"
                >
                  Retry Completion
                </button>
              )}

            {dayCompleted && dayNumber < 10 && (
              <Link
                href={`/lessons/day/${dayNumber + 1}?lesson=${lessonNumber}`}
                className="mt-5 inline-block rounded-xl bg-blue-600 px-7 py-3 font-bold text-white transition hover:bg-blue-700"
              >
                Go to Next Day →
              </Link>
            )}

            {dayCompleted && dayNumber === 10 && (
              <Link
                href={`/lessons/quiz/${lessonNumber}`}
                className="mt-5 inline-block rounded-xl bg-emerald-600 px-7 py-3 font-bold text-white transition hover:bg-emerald-700"
              >
                Unlock Final Quiz →
              </Link>
            )}
          </div>
        )}
      </section>

      {/* FOOTER */}
      <footer className="mt-10 border-t border-slate-200 py-6 text-center text-sm text-slate-500 dark:border-slate-800">
        © 2026 English Janala. All rights reserved.
      </footer>
    </main>
  );
}
