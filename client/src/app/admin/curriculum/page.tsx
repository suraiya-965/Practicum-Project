"use client";

import { useEffect, useState } from "react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

interface DayInfo {
  dayNumber: number;
  wordCount: number;
}

interface LessonInfo {
  lessonNumber: number;
  level: string;
  title: string;
  range: string;
  wordCount: number;
  isOpenForAdmin: boolean;
  days: DayInfo[];
}

interface WordItem {
  _id: string;
  wordNumber: number;
  lessonNumber: number;
  dayNumber: number;
  word: string;
  banglaMeaning: string;
  englishMeaning: string;
  partOfSpeech: string;
  pronunciation: string;
  exampleSentence: string;
  exampleTranslation: string;
  synonyms: string[];
  antonyms: string[];
  mnemonic?: string;
}

export default function AdminCurriculumPage() {
  const [lessons, setLessons] = useState<LessonInfo[]>([]);
  const [words, setWords] = useState<WordItem[]>([]);
  const [totalLessons, setTotalLessons] = useState(10);
  const [totalWords, setTotalWords] = useState(1000);

  const [selectedLesson, setSelectedLesson] = useState<number>(1);
  const [selectedDay, setSelectedDay] = useState<number | "all">("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const fetchCurriculum = async () => {
      try {
        setLoading(true);
        setError("");
        const token = localStorage.getItem("adminToken");
        if (!token) return;

        const params = new URLSearchParams();
        if (!search.trim()) {
          params.set("lesson", String(selectedLesson));
          if (selectedDay !== "all") {
            params.set("day", String(selectedDay));
          }
        } else {
          params.set("q", search.trim());
        }

        const res = await fetch(
          `${API_URL}/admin/curriculum?${params.toString()}`,
          {
            headers: { Authorization: `Bearer ${token}` },
            signal: controller.signal,
            cache: "no-store",
          }
        );

        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.success) {
          throw new Error(data.message || "Failed to load curriculum.");
        }

        setLessons(data.lessons || []);
        setWords(data.words || []);
        setTotalLessons(data.totalLessons ?? 10);
        setTotalWords(data.totalWords ?? 0);
      } catch (err) {
        if ((err as Error)?.name !== "AbortError") {
          setError(err instanceof Error ? err.message : "Something went wrong.");
        }
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(fetchCurriculum, search ? 250 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [selectedLesson, selectedDay, search]);

  const activeLessonMeta = lessons.find(
    (l) => l.lessonNumber === selectedLesson
  );

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-emerald-100 bg-gradient-to-r from-emerald-50 via-white to-blue-50 p-6 dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800 sm:flex-row sm:items-center">
        <div>
          <span className="inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            🔓 Open Admin Explorer
          </span>
          <h1 className="mt-2 text-2xl font-extrabold text-[#10234d] dark:text-white">
            All Lessons &amp; Vocabulary Words
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Total {totalLessons} Lessons · {totalWords} Words — everything is
            open for Admin inspection without locks or payment restrictions.
          </p>
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search any word (English/Bangla)..."
          className="w-full rounded-xl border-2 border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white sm:w-72"
        />
      </div>

      {/* ALL 10 LESSONS (OPEN) */}
      {!search.trim() && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {lessons.map((lesson) => {
            const active = selectedLesson === lesson.lessonNumber;
            return (
              <button
                key={lesson.lessonNumber}
                type="button"
                onClick={() => {
                  setSelectedLesson(lesson.lessonNumber);
                  setSelectedDay("all");
                }}
                className={`rounded-2xl border-2 p-3.5 text-left transition ${
                  active
                    ? "border-blue-600 bg-blue-50 shadow-sm dark:border-blue-500 dark:bg-blue-950/40"
                    : "border-slate-200 bg-white hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-blue-600 dark:text-blue-400">
                    Lesson {lesson.lessonNumber}
                  </span>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                    Open
                  </span>
                </div>
                <p className="mt-1 truncate text-sm font-extrabold text-[#10234d] dark:text-white">
                  {lesson.title}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {lesson.wordCount} words · Words {lesson.range}
                </p>
              </button>
            );
          })}
        </div>
      )}

      {/* DAY FILTER */}
      {!search.trim() && activeLessonMeta && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <span className="mr-2 text-xs font-extrabold uppercase tracking-wider text-slate-500">
            Lesson {selectedLesson} Days:
          </span>
          <button
            type="button"
            onClick={() => setSelectedDay("all")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              selectedDay === "all"
                ? "bg-blue-600 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-blue-50 dark:bg-slate-800 dark:text-slate-300"
            }`}
          >
            All Days ({activeLessonMeta.wordCount})
          </button>

          {activeLessonMeta.days.map((d) => (
            <button
              key={d.dayNumber}
              type="button"
              onClick={() => setSelectedDay(d.dayNumber)}
              className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                selectedDay === d.dayNumber
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-blue-50 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              Day {d.dayNumber} ({d.wordCount})
            </button>
          ))}
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </div>
      )}

      {/* WORDS TABLE */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {loading ? (
          <div className="p-10 text-center text-sm font-semibold text-slate-500">
            Loading words...
          </div>
        ) : words.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No words found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Word</th>
                  <th className="px-4 py-3">Bangla</th>
                  <th className="px-4 py-3">Meaning &amp; Example</th>
                  <th className="px-4 py-3">Location</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {words.map((w) => (
                  <tr
                    key={w._id}
                    className="hover:bg-blue-50/40 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-3.5 font-mono text-xs font-bold text-slate-400">
                      {w.wordNumber}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-extrabold text-[#10234d] dark:text-white">
                        {w.word}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {w.partOfSpeech} {w.pronunciation}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 font-bold text-blue-700 dark:text-blue-300">
                      {w.banglaMeaning}
                    </td>
                    <td className="max-w-md px-4 py-3.5">
                      <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
                        {w.englishMeaning}
                      </p>
                      <p className="mt-1 text-xs italic text-slate-500 dark:text-slate-400">
                        “{w.exampleSentence}”
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        L{w.lessonNumber} · D{w.dayNumber}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
