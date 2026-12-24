"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import ThemeToggle from "@/components/theme-toggle";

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

  const isValidRoute =
    Number.isInteger(dayNumber) &&
    dayNumber >= 1 &&
    dayNumber <= 10 &&
    Number.isInteger(lessonNumber) &&
    lessonNumber >= 1 &&
    lessonNumber <= 10;

  const [words, setWords] = useState<Word[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const [learned, setLearned] = useState<string[]>([]);
  const [review, setReview] = useState<string[]>([]);

  const [loading, setLoading] = useState(isValidRoute);
  const [saving, setSaving] = useState(false);
  const [speaking, setSpeaking] = useState(false);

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
    if (!isValidRoute) return;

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
        const fetchedWords = Array.isArray(data) ? data : data.words;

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
          setActionError("Please login to save your learning progress.");
          return;
        }

        const progressResponse = await fetch(
          `${API_URL}/words/progress/lesson/${lessonNumber}/day/${dayNumber}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
          }
        );

        if (!progressResponse.ok) {
          const errorData = await progressResponse.json().catch(() => ({}));
          throw new Error(
            errorData.message || "Unable to load saved progress."
          );
        }

        const progressData = await progressResponse.json();

        if (!Array.isArray(progressData.progress)) {
          throw new Error("Invalid progress response.");
        }

        const savedDayCompleted = Boolean(progressData.isCompleted);
        setDayCompleted(savedDayCompleted);

        const savedActivities = progressData.activities || {};
        setActivities({
          wordsCompleted: Boolean(savedActivities.wordsCompleted),
          storyCompleted: Boolean(savedActivities.storyCompleted),
          writingCompleted: Boolean(savedActivities.writingCompleted),
        });

        completionAttempted.current = Boolean(savedActivities.wordsCompleted);

        const learnedIds: string[] = [];
        const reviewIds: string[] = [];

        progressData.progress.forEach((item: WordProgress) => {
          const wordId =
            typeof item.word === "string" ? item.word : item.word._id;

          if (item.status === "learned") {
            learnedIds.push(wordId);
          }

          if (item.status === "weak") {
            reviewIds.push(wordId);
          }
        });

        setLearned(learnedIds);
        setReview(reviewIds);
      } catch (err) {
        console.error("Loading error:", err);
        setError(
          err instanceof Error ? err.message : "Unable to load vocabulary."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [dayNumber, lessonNumber, isValidRoute]);

  const currentWord = words[currentIndex];
  const learnedCount = learned.length;
  const reviewCount = review.length;
  const remainingCount = Math.max(
    0,
    words.length - learnedCount - reviewCount
  );

  // Actual mastery percentage based on known words
  const masteryPercentage =
    words.length > 0 ? Math.round((learnedCount / words.length) * 100) : 0;

  // Completed daily activities count (out of 3)
  const completedActivitiesCount = [
    activities.wordsCompleted,
    activities.storyCompleted,
    activities.writingCompleted,
  ].filter(Boolean).length;

  // Complete vocabulary activity
  const completeDay = useCallback(async () => {
    if (dayCompleted || completingDay || completionAttempted.current) {
      return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      setCompletionError("Please login to save your day completion.");
      return;
    }

    completionAttempted.current = true;
    setCompletingDay(true);
    setCompletionError("");

    try {
      const response = await fetch(`${API_URL}/words/complete-day`, {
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

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to complete this day.");
      }

      setActivities((prev) => ({
        ...prev,
        wordsCompleted: true,
      }));

      setDayCompleted(Boolean(data.isCompleted));
    } catch (err) {
      completionAttempted.current = false;
      setCompletionError(
        err instanceof Error ? err.message : "Unable to save day completion."
      );
    } finally {
      setCompletingDay(false);
    }
  }, [dayCompleted, completingDay, lessonNumber, dayNumber]);

  // Automatically complete vocabulary activity once all 10 words are learned
  useEffect(() => {
    if (
      words.length === 10 &&
      learned.length === 10 &&
      !activities.wordsCompleted &&
      !completionAttempted.current
    ) {
      completeDay();
    }
  }, [words.length, learned.length, activities.wordsCompleted, completeDay]);

  const goToIndex = useCallback(
    (index: number) => {
      if (index < 0 || index >= words.length) return;
      setCurrentIndex(index);
      setFlipped(false);
      setSuccessMessage("");
      setActionError("");
    },
    [words.length]
  );

  const nextWord = useCallback(() => {
    if (currentIndex < words.length - 1) {
      goToIndex(currentIndex + 1);
    }
  }, [currentIndex, words.length, goToIndex]);

  const previousWord = useCallback(() => {
    if (currentIndex > 0) {
      goToIndex(currentIndex - 1);
    }
  }, [currentIndex, goToIndex]);

  // Keyboard shortcuts: Space to flip, Left/Right arrows to navigate
  useEffect(() => {
    if (loading || error || words.length === 0) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
        return;
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        nextWord();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        previousWord();
      } else if (
        event.key === " " &&
        tag !== "BUTTON" &&
        tag !== "A"
      ) {
        event.preventDefault();
        setFlipped((prev) => !prev);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [loading, error, words.length, nextWord, previousWord]);

  // Save word progress
  const saveProgress = async (status: "learned" | "weak") => {
    if (!currentWord || saving) return;

    const token = localStorage.getItem("token");

    if (!token) {
      setActionError("Please login first to save your progress.");
      return;
    }

    setSaving(true);
    setActionError("");
    setSuccessMessage("");

    try {
      const response = await fetch(`${API_URL}/words/progress`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          wordId: currentWord._id,
          status,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Failed to save progress.");
      }

      if (status === "learned") {
        setLearned((prev) =>
          prev.includes(currentWord._id) ? prev : [...prev, currentWord._id]
        );
        setReview((prev) => prev.filter((id) => id !== currentWord._id));
        setSuccessMessage(`"${currentWord.word}" marked as Known!`);
      }

      if (status === "weak") {
        setReview((prev) =>
          prev.includes(currentWord._id) ? prev : [...prev, currentWord._id]
        );
        setLearned((prev) => prev.filter((id) => id !== currentWord._id));
        setSuccessMessage(`"${currentWord.word}" added to Need Review.`);
      }

      if (currentIndex < words.length - 1) {
        setCurrentIndex((prev) => prev + 1);
        setFlipped(false);
      }
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Unable to save progress."
      );
    } finally {
      setSaving(false);
    }
  };

  // Text to Speech
  const speakWord = (text?: string) => {
    const value = text || currentWord?.word;
    if (!value || typeof window === "undefined" || !window.speechSynthesis) {
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(value);
    utterance.lang = "en-US";
    utterance.rate = 0.92;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const getWordStatus = (wordId: string) => {
    if (learned.includes(wordId)) return "learned";
    if (review.includes(wordId)) return "weak";
    return "new";
  };

  const currentStatus = currentWord ? getWordStatus(currentWord._id) : "new";

  // Invalid route screen
  if (!isValidRoute) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-white via-blue-50/40 to-indigo-50/60 px-5 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
        <div className="max-w-md rounded-3xl border border-red-200 bg-white p-8 text-center shadow-lg dark:border-red-900 dark:bg-slate-900">
          <div className="mb-3 text-4xl">😕</div>
          <h2 className="text-xl font-extrabold text-[#10234d] dark:text-white">
            Invalid Lesson or Day
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Please select a lesson and day between 1 and 10.
          </p>
          <Link
            href="/lessons"
            className="mt-6 inline-block rounded-full bg-blue-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-blue-700"
          >
            Back to Lessons
          </Link>
        </div>
      </main>
    );
  }

  // Loading screen
  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-white via-blue-50/40 to-indigo-50/60 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
        <div className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
          <p className="font-semibold text-slate-600 dark:text-slate-300">
            Loading your flashcards...
          </p>
        </div>
      </main>
    );
  }

  // Error screen
  if (error || words.length === 0) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-white via-blue-50/40 to-indigo-50/60 px-5 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
        <div className="max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-lg dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 text-4xl">😕</div>
          <h2 className="text-xl font-extrabold text-[#10234d] dark:text-white">
            Unable to Load Words
          </h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            {error || "No vocabulary words found."}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/lessons"
              className="rounded-xl border-2 border-blue-600 px-5 py-2.5 text-sm font-bold text-blue-600 transition hover:bg-blue-50 dark:border-blue-400 dark:text-blue-400 dark:hover:bg-slate-800"
            >
              Back to Lessons
            </Link>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700"
            >
              Try Again
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-white via-blue-50/40 to-indigo-50/60 text-slate-900 transition-colors duration-300 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 dark:text-white">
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
              className="h-auto w-[180px] sm:w-[240px] lg:w-[300px]"
            />
          </Link>

          <div className="flex items-center gap-2 sm:gap-3 lg:gap-4">
            <Link
              href="/dashboard"
              className="hidden rounded-xl border-2 border-blue-600 px-4 py-2 text-sm font-bold text-blue-600 transition hover:bg-blue-50 dark:border-blue-400 dark:text-blue-400 dark:hover:bg-slate-800 sm:inline-block"
            >
              Dashboard
            </Link>

            <Link
              href="/lessons"
              className="rounded-full border-2 border-blue-600 bg-blue-600 px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 dark:border-blue-500 dark:bg-blue-500 dark:hover:bg-blue-600 sm:px-5"
            >
              ← Lessons
            </Link>

            <ThemeToggle />
          </div>
        </nav>
      </header>

      {/* MAIN CONTENT */}
      <section className="mx-auto max-w-[1400px] px-5 py-7 md:px-10 lg:px-14">
        {/* PAGE HEADER BANNER */}
        <div className="mb-7 flex flex-col justify-between gap-4 rounded-3xl border border-blue-100 bg-gradient-to-r from-blue-50 via-white to-indigo-50 p-5 shadow-sm dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800 sm:flex-row sm:items-center sm:p-6">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-blue-600 px-3.5 py-1 text-xs font-bold tracking-wide text-white shadow-sm dark:bg-blue-500">
                LESSON {lessonNumber} · DAY {dayNumber}
              </span>
              {activities.wordsCompleted && (
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  ✓ 10/10 Words Mastered
                </span>
              )}
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-[#10234d] dark:text-white sm:text-3xl">
              Let&apos;s Learn New Words!
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 sm:text-base">
              Tap each flashcard to reveal Bangla meaning, example sentences, synonyms &amp; tips.
            </p>
          </div>

          {/* COMPACT MINI STATS */}
          <div className="flex shrink-0 items-center gap-2.5">
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/90 px-4 py-2.5 text-center dark:border-emerald-900 dark:bg-emerald-950/40">
              <p className="text-xl font-extrabold text-emerald-700 dark:text-emerald-300">
                {learnedCount}
              </p>
              <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
                Known
              </p>
            </div>

            <div className="rounded-2xl border border-orange-100 bg-orange-50/90 px-4 py-2.5 text-center dark:border-orange-900 dark:bg-orange-950/40">
              <p className="text-xl font-extrabold text-orange-600 dark:text-orange-300">
                {reviewCount}
              </p>
              <p className="text-[11px] font-bold uppercase tracking-wide text-orange-600 dark:text-orange-400">
                Review
              </p>
            </div>

            <div className="rounded-2xl border border-blue-100 bg-blue-50/90 px-4 py-2.5 text-center dark:border-blue-900 dark:bg-blue-950/40">
              <p className="text-xl font-extrabold text-blue-700 dark:text-blue-300">
                {remainingCount}
              </p>
              <p className="text-[11px] font-bold uppercase tracking-wide text-blue-600 dark:text-blue-400">
                Left
              </p>
            </div>
          </div>
        </div>

        {/* TWO-COLUMN WORKSPACE */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          {/* LEFT COLUMN: FLASHCARD DECK */}
          <div className="min-w-0">
            {/* PROGRESS + WORD SELECTOR DOTS */}
            <div className="mb-5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
              <div className="mb-2.5 flex items-center justify-between gap-2 text-sm">
                <span className="font-bold text-[#10234d] dark:text-white">
                  Vocabulary Mastery
                </span>
                <span className="font-extrabold text-blue-600 dark:text-blue-400">
                  {masteryPercentage}% ({learnedCount}/{words.length})
                </span>
              </div>

              <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-600 to-emerald-500 transition-all duration-500"
                  style={{ width: `${masteryPercentage}%` }}
                />
              </div>

              {/* Word Number Pills */}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {words.map((item, index) => {
                  const status = getWordStatus(item._id);
                  const isActive = index === currentIndex;

                  return (
                    <button
                      type="button"
                      key={item._id}
                      onClick={() => goToIndex(index)}
                      title={`Word ${index + 1}: ${item.word}`}
                      className={`flex h-9 w-9 items-center justify-center rounded-xl text-xs font-extrabold transition ${
                        isActive
                          ? "scale-105 bg-blue-600 text-white shadow-md shadow-blue-200 ring-2 ring-blue-300 dark:shadow-none dark:ring-blue-700"
                          : status === "learned"
                            ? "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : status === "weak"
                              ? "border border-orange-200 bg-orange-50 text-orange-600 hover:bg-orange-100 dark:border-orange-800 dark:bg-orange-950/60 dark:text-orange-300"
                              : "border border-slate-200 bg-slate-50 text-slate-600 hover:border-blue-300 hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {index + 1}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3D FLIP FLASHCARD */}
            <div
              className="perspective-1200 cursor-pointer select-none outline-none"
              onClick={() => setFlipped((prev) => !prev)}
              onKeyDown={(e) => {
                if (e.key === " " || e.key === "Enter") {
                  e.preventDefault();
                  setFlipped((prev) => !prev);
                }
              }}
              role="button"
              tabIndex={0}
              aria-label={
                flipped
                  ? "Show English word"
                  : "Flip card to see meaning and examples"
              }
            >
              <div
                className={`preserve-3d grid transition-transform duration-500 ease-out ${
                  flipped ? "rotate-y-180" : ""
                }`}
              >
                {/* FRONT FACE */}
                <div className="backface-hidden col-start-1 row-start-1 flex min-h-[340px] flex-col justify-between overflow-hidden rounded-3xl border-2 border-blue-100 bg-white shadow-[0_14px_38px_rgba(30,64,175,0.09)] transition hover:border-blue-300 dark:border-slate-700 dark:bg-slate-900 dark:shadow-black/30 dark:hover:border-blue-500">
                  {/* Top Accent Strip */}
                  <div className="h-2 w-full bg-gradient-to-r from-blue-600 via-indigo-500 to-purple-500" />

                  <div className="flex flex-1 flex-col items-center justify-between p-6 sm:p-8">
                    {/* Card Header Meta */}
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="rounded-full bg-blue-50 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                        Word {currentIndex + 1} of {words.length}
                      </span>

                      <span
                        className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${
                          currentStatus === "learned"
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                            : currentStatus === "weak"
                              ? "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300"
                              : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        }`}
                      >
                        {currentStatus === "learned"
                          ? "✓ Known"
                          : currentStatus === "weak"
                            ? "↻ Need Review"
                            : "English Word"}
                      </span>
                    </div>

                    {/* Center Word */}
                    <div className="my-7 text-center">
                      <h2 className="break-words text-4xl font-extrabold tracking-tight text-[#10234d] dark:text-white sm:text-6xl">
                        {currentWord.word}
                      </h2>

                      <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                        {currentWord.pronunciation && (
                          <span className="rounded-full bg-slate-100 px-3.5 py-1 text-sm font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {currentWord.pronunciation}
                          </span>
                        )}

                        <span className="rounded-full bg-indigo-50 px-3.5 py-1 text-xs font-bold uppercase tracking-wide text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                          {currentWord.partOfSpeech}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          speakWord();
                        }}
                        className={`mt-6 inline-flex items-center gap-2 rounded-full border-2 px-6 py-2.5 text-sm font-bold transition ${
                          speaking
                            ? "border-blue-600 bg-blue-600 text-white"
                            : "border-blue-200 bg-blue-50 text-blue-700 hover:border-blue-400 hover:bg-blue-100 dark:border-blue-800 dark:bg-slate-800 dark:text-blue-300 dark:hover:bg-slate-700"
                        }`}
                      >
                        <span className="text-base">🔊</span>
                        {speaking ? "Speaking..." : "Listen to Pronunciation"}
                      </button>
                    </div>

                    {/* Footer Flip Hint */}
                    <div className="inline-flex items-center gap-2 rounded-full bg-slate-50 px-4 py-1.5 text-xs font-semibold text-slate-500 dark:bg-slate-800/80 dark:text-slate-400">
                      <span>↻</span>
                      Tap card or press <kbd className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700 shadow-sm dark:bg-slate-700 dark:text-slate-200">Space</kbd> to see meaning
                    </div>
                  </div>
                </div>

                {/* BACK FACE */}
                <div className="backface-hidden rotate-y-180 col-start-1 row-start-1 flex min-h-[340px] flex-col overflow-hidden rounded-3xl border-2 border-emerald-200 bg-white shadow-[0_14px_38px_rgba(16,185,129,0.1)] dark:border-emerald-900/70 dark:bg-slate-900 dark:shadow-black/30">
                  {/* Top Accent Strip */}
                  <div className="h-2 w-full bg-gradient-to-r from-emerald-500 via-teal-500 to-blue-600" />

                  <div className="flex flex-1 flex-col p-5 sm:p-7">
                    {/* Back Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <h2 className="text-2xl font-extrabold text-[#10234d] dark:text-white sm:text-3xl">
                          {currentWord.word}
                        </h2>
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            speakWord();
                          }}
                          aria-label="Pronounce word"
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 text-sm text-blue-600 transition hover:bg-blue-100 dark:bg-slate-800 dark:text-blue-400"
                        >
                          🔊
                        </button>
                      </div>

                      <span className="rounded-full bg-emerald-100 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                        Meaning &amp; Examples
                      </span>
                    </div>

                    {/* Meaning Box */}
                    <div className="mt-4 rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-indigo-50/70 p-4 text-center dark:border-blue-900/60 dark:from-blue-950/40 dark:to-indigo-950/30">
                      <p className="text-2xl font-extrabold text-blue-700 dark:text-blue-300 sm:text-3xl">
                        {currentWord.banglaMeaning}
                      </p>
                      <p className="mt-1.5 text-sm font-medium text-slate-600 dark:text-slate-300">
                        {currentWord.englishMeaning}
                      </p>
                    </div>

                    {/* Example Sentence */}
                    <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/70">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                          Example Sentence
                        </p>
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            speakWord(currentWord.exampleSentence);
                          }}
                          className="text-xs font-bold text-blue-600 hover:underline dark:text-blue-400"
                        >
                          🔊 Listen
                        </button>
                      </div>

                      <p className="mt-1.5 font-semibold text-[#10234d] dark:text-white">
                        {currentWord.exampleSentence}
                      </p>
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                        {currentWord.exampleTranslation}
                      </p>
                    </div>

                    {/* Synonyms & Antonyms */}
                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="rounded-2xl border border-emerald-100 bg-emerald-50/80 p-3.5 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                        <p className="text-xs font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                          Synonyms
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {currentWord.synonyms &&
                          currentWord.synonyms.length > 0 ? (
                            currentWord.synonyms.map((syn) => (
                              <span
                                key={syn}
                                className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-emerald-800 shadow-xs dark:bg-emerald-900/50 dark:text-emerald-200"
                              >
                                {syn}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-slate-500">
                              Not available
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="rounded-2xl border border-orange-100 bg-orange-50/80 p-3.5 dark:border-orange-900/60 dark:bg-orange-950/30">
                        <p className="text-xs font-bold uppercase tracking-wide text-orange-700 dark:text-orange-400">
                          Antonyms
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {currentWord.antonyms &&
                          currentWord.antonyms.length > 0 ? (
                            currentWord.antonyms.map((ant) => (
                              <span
                                key={ant}
                                className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-orange-800 shadow-xs dark:bg-orange-900/50 dark:text-orange-200"
                              >
                                {ant}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-slate-500">
                              Not available
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Memory Tip */}
                    {currentWord.mnemonic && (
                      <div className="mt-3 rounded-2xl border border-purple-100 bg-purple-50/80 p-3.5 dark:border-purple-900/60 dark:bg-purple-950/30">
                        <p className="text-xs font-bold uppercase tracking-wide text-purple-700 dark:text-purple-400">
                          💡 Memory Tip
                        </p>
                        <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">
                          {currentWord.mnemonic}
                        </p>
                      </div>
                    )}

                    <p className="mt-4 text-center text-xs font-semibold text-slate-400">
                      ↻ Tap card to flip back to the English word
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* FEEDBACK MESSAGES */}
            {actionError && (
              <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                {actionError}
              </div>
            )}

            {successMessage && (
              <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-semibold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
                ✓ {successMessage}
              </div>
            )}

            {/* ACTION BUTTONS */}
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => saveProgress("weak")}
                disabled={saving}
                className="flex items-center justify-center gap-2 rounded-2xl border-2 border-orange-200 bg-orange-50 px-5 py-3.5 text-sm font-bold text-orange-700 shadow-sm transition hover:-translate-y-0.5 hover:border-orange-300 hover:bg-orange-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-orange-900 dark:bg-orange-950/40 dark:text-orange-300 dark:hover:bg-orange-950/70 sm:text-base"
              >
                <span>↻</span>
                {saving ? "Saving..." : "Need Review"}
              </button>

              <button
                type="button"
                onClick={() => saveProgress("learned")}
                disabled={saving}
                className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-blue-200 transition hover:-translate-y-0.5 hover:from-blue-700 hover:to-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 dark:shadow-none sm:text-base"
              >
                <span>✓</span>
                {saving ? "Saving..." : "Know It"}
              </button>
            </div>

            {/* NAVIGATION */}
            <div className="mt-4 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={previousWord}
                disabled={currentIndex === 0 || saving}
                className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 shadow-xs transition hover:border-blue-300 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                ← Previous
              </button>

              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                Use ← / → keys · Card {currentIndex + 1} of {words.length}
              </span>

              <button
                type="button"
                onClick={nextWord}
                disabled={currentIndex === words.length - 1 || saving}
                className="rounded-xl border border-blue-200 bg-white px-5 py-2.5 text-sm font-bold text-blue-600 shadow-xs transition hover:bg-blue-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 dark:border-blue-800 dark:bg-slate-900 dark:text-blue-400 dark:hover:bg-blue-600 dark:hover:text-white"
              >
                Next →
              </button>
            </div>
          </div>

          {/* RIGHT COLUMN: DAILY ACTIVITIES & COMPLETION */}
          <aside className="space-y-5 lg:sticky lg:top-6">
            <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-lg font-extrabold text-[#10234d] dark:text-white">
                    Daily Activities
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Finish all 3 to complete Day {dayNumber}
                  </p>
                </div>

                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-extrabold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                  {completedActivitiesCount}/3
                </span>
              </div>

              <div className="mb-5 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-blue-600 transition-all duration-500"
                  style={{
                    width: `${Math.round((completedActivitiesCount / 3) * 100)}%`,
                  }}
                />
              </div>

              <div className="space-y-3">
                {/* Activity 1 */}
                <div
                  className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 transition ${
                    activities.wordsCompleted
                      ? "border-emerald-200 bg-emerald-50/70 dark:border-emerald-900 dark:bg-emerald-950/30"
                      : "border-blue-100 bg-blue-50/60 dark:border-blue-900/60 dark:bg-blue-950/20"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-lg shadow-xs dark:bg-slate-800">
                      📖
                    </span>
                    <div>
                      <p className="text-sm font-bold text-[#10234d] dark:text-white">
                        Vocabulary
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {learnedCount}/10 words known
                      </p>
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      activities.wordsCompleted
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300"
                        : "bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300"
                    }`}
                  >
                    {activities.wordsCompleted ? "✓ Done" : "Active"}
                  </span>
                </div>

                {/* Activity 2 */}
                <div
                  className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 transition ${
                    activities.storyCompleted
                      ? "border-emerald-200 bg-emerald-50/70 dark:border-emerald-900 dark:bg-emerald-950/30"
                      : "border-purple-100 bg-purple-50/50 dark:border-purple-900/50 dark:bg-purple-950/20"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-lg shadow-xs dark:bg-slate-800">
                      ✨
                    </span>
                    <div>
                      <p className="text-sm font-bold text-[#10234d] dark:text-white">
                        AI Story
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Read story with all 10 words
                      </p>
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      activities.storyCompleted
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300"
                        : "bg-orange-100 text-orange-700 dark:bg-orange-900/50 dark:text-orange-300"
                    }`}
                  >
                    {activities.storyCompleted ? "✓ Done" : "Pending"}
                  </span>
                </div>

                {/* Activity 3 */}
                <div
                  className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 transition ${
                    activities.writingCompleted
                      ? "border-emerald-200 bg-emerald-50/70 dark:border-emerald-900 dark:bg-emerald-950/30"
                      : "border-indigo-100 bg-indigo-50/50 dark:border-indigo-900/50 dark:bg-indigo-950/20"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-lg shadow-xs dark:bg-slate-800">
                      ✍️
                    </span>
                    <div>
                      <p className="text-sm font-bold text-[#10234d] dark:text-white">
                        AI Writing
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Write a paragraph &amp; get feedback
                      </p>
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      activities.writingCompleted
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300"
                        : "bg-orange-100 text-orange-700 dark:bg-orange-900/50 dark:text-orange-300"
                    }`}
                  >
                    {activities.writingCompleted ? "✓ Done" : "Pending"}
                  </span>
                </div>
              </div>

              {/* AI ACTION BUTTONS */}
              <div className="mt-5 grid grid-cols-1 gap-2.5">
                <Link
                  href={`/lessons/story/${dayNumber}?lesson=${lessonNumber}`}
                  className="flex items-center justify-center gap-2 rounded-2xl bg-purple-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-purple-700"
                >
                  <span>✨</span>
                  {activities.storyCompleted ? "Review AI Story" : "Read AI Story"}
                </Link>

                <Link
                  href={`/lessons/writing/${dayNumber}?lesson=${lessonNumber}`}
                  className="flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-indigo-700"
                >
                  <span>✍️</span>
                  {activities.writingCompleted
                    ? "Review AI Writing"
                    : "Practice AI Writing"}
                </Link>
              </div>
            </div>

            {/* COMPLETION / NEXT STEP CARD */}
            {(completingDay ||
              completionError ||
              dayCompleted ||
              activities.wordsCompleted) && (
              <div
                className={`rounded-3xl border p-5 text-center shadow-sm ${
                  dayCompleted
                    ? "border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 dark:border-emerald-900 dark:from-emerald-950/50 dark:to-teal-950/40"
                    : "border-blue-100 bg-blue-50/70 dark:border-slate-800 dark:bg-slate-900"
                }`}
              >
                {completingDay && (
                  <p className="text-sm font-bold text-blue-600 dark:text-blue-400">
                    Saving your vocabulary progress...
                  </p>
                )}

                {completionError && (
                  <>
                    <p className="text-sm text-red-600 dark:text-red-400">
                      {completionError}
                    </p>
                    <button
                      type="button"
                      onClick={completeDay}
                      className="mt-3 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700"
                    >
                      Retry Saving
                    </button>
                  </>
                )}

                {dayCompleted ? (
                  <>
                    <div className="mb-2 text-3xl">🎉</div>
                    <h4 className="text-lg font-extrabold text-emerald-800 dark:text-emerald-300">
                      Day {dayNumber} Completed!
                    </h4>
                    <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">
                      Great job completing all 3 daily activities.
                    </p>

                    {dayNumber < 10 ? (
                      <Link
                        href={`/lessons/day/${dayNumber + 1}?lesson=${lessonNumber}`}
                        className="mt-4 inline-block w-full rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-700"
                      >
                        Go to Day {dayNumber + 1} →
                      </Link>
                    ) : (
                      <Link
                        href={`/lessons/quiz/${lessonNumber}`}
                        className="mt-4 inline-block w-full rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-700"
                      >
                        Unlock Final Quiz →
                      </Link>
                    )}
                  </>
                ) : (
                  !completingDay &&
                  !completionError &&
                  activities.wordsCompleted && (
                    <>
                      <p className="text-sm font-bold text-[#10234d] dark:text-white">
                        🎉 All 10 words learned!
                      </p>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                        Finish AI Story and AI Writing above to complete Day{" "}
                        {dayNumber}.
                      </p>
                    </>
                  )
                )}
              </div>
            )}
          </aside>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="mt-8 border-t border-slate-100 bg-white/80 py-5 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-400">
        © 2026 English Janala. All rights reserved.
      </footer>
    </main>
  );
}
