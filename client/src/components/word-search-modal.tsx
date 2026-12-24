"use client";

import { useEffect, useState } from "react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

interface FlashcardWord {
  _id: string;
  wordNumber: number;
  word: string;
  banglaMeaning: string;
  englishMeaning: string;
  partOfSpeech: string;
  pronunciation?: string;
  exampleSentence: string;
  exampleTranslation: string;
  synonyms?: string[];
  antonyms?: string[];
  mnemonic?: string;
  lessonNumber: number;
  dayNumber: number;
}

interface WordSearchModalProps {
  open: boolean;
  onClose: () => void;
}

export default function WordSearchModal({
  open,
  onClose,
}: WordSearchModalProps) {
  const [query, setQuery] = useState("");
  const [matchedWord, setMatchedWord] = useState<FlashcardWord | null>(null);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [speakingText, setSpeakingText] = useState<string | null>(null);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  // Debounced single-word search
  useEffect(() => {
    if (!open) return;

    const trimmed = query.trim();
    if (trimmed.length < 2) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        const response = await fetch(
          `${API_URL}/words/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        const data = await response.json().catch(() => ({}));
        if (response.ok) {
          setMatchedWord(data.word || null);
          setSearched(true);
        }
      } catch (err) {
        if ((err as Error)?.name !== "AbortError") {
          setMatchedWord(null);
          setSearched(true);
        }
      } finally {
        setLoading(false);
      }
    }, 260);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, open]);

  const speakText = (text: string) => {
    if (!text || typeof window === "undefined" || !window.speechSynthesis) {
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = 0.92;
    utterance.onstart = () => setSpeakingText(text);
    utterance.onend = () => setSpeakingText(null);
    utterance.onerror = () => setSpeakingText(null);
    window.speechSynthesis.speak(utterance);
  };

  if (!open) return null;

  const trimmed = query.trim();

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/55 px-4 py-12 backdrop-blur-sm sm:py-16"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* SEARCH BAR */}
        <div className="flex items-center gap-3 rounded-2xl border-2 border-blue-200 bg-white px-4 py-3.5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <span className="text-xl">🔍</span>
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => {
              const val = e.target.value;
              setQuery(val);
              if (val.trim().length < 2) {
                setMatchedWord(null);
                setSearched(false);
                setLoading(false);
              }
            }}
            placeholder="Search any English or Bangla word..."
            className="w-full bg-transparent text-sm font-semibold text-[#10234d] outline-none placeholder:text-slate-400 dark:text-white sm:text-base"
          />

          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setMatchedWord(null);
                setSearched(false);
                setLoading(false);
              }}
              aria-label="Clear search"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-500 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
            >
              ✕
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
          >
            ESC
          </button>
        </div>

        {/* LOADING */}
        {loading && (
          <div className="mt-4 rounded-3xl border border-blue-100 bg-white p-10 text-center shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mx-auto mb-3 h-9 w-9 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
            <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
              Finding flashcard...
            </p>
          </div>
        )}

        {/* EMPTY PROMPT */}
        {!loading && trimmed.length < 2 && (
          <div className="mt-4 rounded-3xl border border-slate-100 bg-white/95 px-6 py-8 text-center shadow-xl dark:border-slate-800 dark:bg-slate-900/95">
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
              Type an English or Bangla word to view its flashcard.
            </p>
          </div>
        )}

        {/* NOT FOUND */}
        {!loading && trimmed.length >= 2 && searched && !matchedWord && (
          <div className="mt-4 rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 text-4xl">😕</div>
            <p className="text-base font-extrabold text-[#10234d] dark:text-white">
              No flashcard found for &ldquo;{trimmed}&rdquo;
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Try another spelling or Bangla meaning.
            </p>
          </div>
        )}

        {/* SINGLE WORD FLASHCARD — NOTHING ELSE */}
        {!loading && matchedWord && trimmed.length >= 2 && (
          <div className="mt-5 overflow-hidden rounded-3xl border-2 border-blue-200 bg-white shadow-[0_24px_60px_rgba(16,35,77,0.22)] dark:border-blue-800/80 dark:bg-slate-900 dark:shadow-black/50">
            {/* Top Gradient Accent Bar */}
            <div className="h-2.5 w-full bg-gradient-to-r from-blue-600 via-indigo-500 to-purple-600" />

            {/* Card Hero Header */}
            <div className="bg-gradient-to-br from-blue-50 via-white to-indigo-50/70 px-6 pb-6 pt-6 dark:from-slate-800/90 dark:via-slate-900 dark:to-slate-900 sm:px-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-indigo-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                      {matchedWord.partOfSpeech}
                    </span>

                    {matchedWord.pronunciation && (
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {matchedWord.pronunciation}
                      </span>
                    )}
                  </div>

                  <h2 className="mt-3 break-words text-4xl font-extrabold tracking-tight text-[#10234d] dark:text-white sm:text-5xl">
                    {matchedWord.word}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => speakText(matchedWord.word)}
                  aria-label="Pronounce word"
                  className={`inline-flex shrink-0 items-center gap-2 rounded-full border-2 px-5 py-2.5 text-sm font-bold transition ${
                    speakingText === matchedWord.word
                      ? "border-blue-600 bg-blue-600 text-white"
                      : "border-blue-200 bg-white text-blue-700 shadow-xs hover:border-blue-400 hover:bg-blue-50 dark:border-blue-800 dark:bg-slate-800 dark:text-blue-300"
                  }`}
                >
                  <span>🔊</span>
                  {speakingText === matchedWord.word ? "Speaking..." : "Listen"}
                </button>
              </div>

              {/* Bangla & English Meaning Box */}
              <div className="mt-5 rounded-2xl border border-blue-100 bg-white p-5 shadow-xs dark:border-blue-900/60 dark:bg-slate-800/80">
                <p className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  Meaning
                </p>
                <p className="mt-1.5 text-2xl font-extrabold text-blue-700 dark:text-blue-300 sm:text-3xl">
                  {matchedWord.banglaMeaning}
                </p>
                <p className="mt-2 text-sm font-medium leading-relaxed text-slate-600 dark:text-slate-300">
                  {matchedWord.englishMeaning}
                </p>
              </div>
            </div>

            {/* Card Body Details */}
            <div className="space-y-4 px-6 pb-7 pt-2 sm:px-8">
              {/* Example Sentence */}
              <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/60">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                    Example Sentence
                  </p>
                  <button
                    type="button"
                    onClick={() => speakText(matchedWord.exampleSentence)}
                    className="text-xs font-bold text-blue-600 hover:underline dark:text-blue-400"
                  >
                    {speakingText === matchedWord.exampleSentence
                      ? "Speaking..."
                      : "🔊 Listen"}
                  </button>
                </div>

                <p className="mt-1.5 text-base font-bold text-[#10234d] dark:text-white">
                  {matchedWord.exampleSentence}
                </p>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  {matchedWord.exampleTranslation}
                </p>
              </div>

              {/* Synonyms & Antonyms */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-emerald-100 bg-emerald-50/80 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    Synonyms
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {matchedWord.synonyms && matchedWord.synonyms.length > 0 ? (
                      matchedWord.synonyms.map((syn) => (
                        <span
                          key={syn}
                          className="rounded-full bg-white px-3 py-1 text-xs font-bold text-emerald-800 shadow-xs dark:bg-emerald-900/50 dark:text-emerald-200"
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

                <div className="rounded-2xl border border-orange-100 bg-orange-50/80 p-4 dark:border-orange-900/60 dark:bg-orange-950/30">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-orange-700 dark:text-orange-400">
                    Antonyms
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {matchedWord.antonyms && matchedWord.antonyms.length > 0 ? (
                      matchedWord.antonyms.map((ant) => (
                        <span
                          key={ant}
                          className="rounded-full bg-white px-3 py-1 text-xs font-bold text-orange-800 shadow-xs dark:bg-orange-900/50 dark:text-orange-200"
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
              {matchedWord.mnemonic && (
                <div className="rounded-2xl border border-purple-100 bg-purple-50/80 p-4 dark:border-purple-900/60 dark:bg-purple-950/30">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-purple-700 dark:text-purple-400">
                    💡 Memory Tip
                  </p>
                  <p className="mt-1 text-sm font-medium text-slate-700 dark:text-slate-200">
                    {matchedWord.mnemonic}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

