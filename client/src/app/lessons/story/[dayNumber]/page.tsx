
"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";

interface VocabularyItem {
  word: string;
  meaning: string;
  example: string;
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
  const params = useParams();
  const searchParams = useSearchParams();

  const dayNumber = Number(params.dayNumber);
  const lessonNumber = Number(searchParams.get("lesson") || 1);

  const [story, setStory] = useState<StoryData | null>(null);
  const [loading, setLoading] = useState(false);
  const [marking, setMarking] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isRead, setIsRead] = useState(false);

  const getToken = () => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem("token");
  };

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

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to generate story.");
      }

      setStory(data.story);
      setIsRead(Boolean(data.story?.isRead));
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

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not update story progress.");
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
    <main className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 px-4 py-10">
      <div className="max-w-4xl mx-auto">
        <Link
          href={`/lessons/day/${dayNumber}?lesson=${lessonNumber}`}
          className="inline-flex items-center gap-2 text-indigo-600 hover:text-indigo-800 font-medium mb-8"
        >
          ← Back to Day {dayNumber}
        </Link>

        <div className="text-center mb-10">
          <span className="inline-block bg-purple-100 text-purple-700 px-4 py-2 rounded-full text-sm font-semibold mb-4">
            AI Powered Learning
          </span>

          <h1 className="text-3xl md:text-4xl font-bold text-gray-800 mb-3">
            AI Story Reading
          </h1>

          <p className="text-gray-600">
            Lesson {lessonNumber} · Day {dayNumber}
          </p>

          <p className="text-gray-500 mt-2">
            Learn English through an interesting story using today&apos;s
            vocabulary.
          </p>
        </div>

        {!story && (
          <div className="bg-white rounded-2xl shadow-lg p-8 text-center border border-purple-100">
            <div className="text-5xl mb-5">📖</div>

            <h2 className="text-xl font-bold text-gray-800 mb-3">
              Generate Your Daily Story
            </h2>

            <p className="text-gray-600 mb-6">
              Gemini AI will create a story using all 10 vocabulary words
              from this day.
            </p>

            <button
              onClick={generateStory}
              disabled={loading}
              className="bg-purple-600 hover:bg-purple-700 disabled:bg-purple-300 text-white font-semibold px-8 py-3 rounded-xl transition"
            >
              {loading ? "Generating Story..." : "✨ Generate AI Story"}
            </button>
          </div>
        )}

        {error && (
          <div className="mt-6 bg-red-50 border border-red-200 text-red-700 rounded-xl p-4">
            {error}
          </div>
        )}

        {success && (
          <div className="mt-6 bg-green-50 border border-green-200 text-green-700 rounded-xl p-4">
            {success}
          </div>
        )}

        {story && (
          <div className="space-y-7 mt-8">
            <section className="bg-white rounded-2xl shadow-lg p-6 md:p-8">
              <div className="flex items-center justify-between flex-wrap gap-3 mb-5">
                <span className="text-sm font-semibold text-purple-600">
                  ENGLISH STORY
                </span>

                {isRead && (
                  <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm font-semibold">
                    ✓ Read Completed
                  </span>
                )}
              </div>

              <h2 className="text-2xl font-bold text-gray-800 mb-5">
                {story.title}
              </h2>

              <p className="text-gray-700 leading-8 whitespace-pre-line text-lg">
                {story.content}
              </p>
            </section>

            <section className="bg-white rounded-2xl shadow-lg p-6 md:p-8">
              <h2 className="text-xl font-bold text-gray-800 mb-5">
                বাংলা অনুবাদ
              </h2>

              <p className="text-gray-700 leading-8 whitespace-pre-line">
                {story.banglaMeaning}
              </p>
            </section>

            <section className="bg-white rounded-2xl shadow-lg p-6 md:p-8">
              <h2 className="text-xl font-bold text-gray-800 mb-6">
                📚 Today&apos;s Vocabulary
              </h2>

              <div className="space-y-4">
                {story.vocabularyExplanation?.map((item, index) => (
                  <div
                    key={`${item.word}-${index}`}
                    className="border border-gray-200 rounded-xl p-5 hover:border-purple-300 transition"
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <span className="bg-purple-100 text-purple-700 w-8 h-8 flex items-center justify-center rounded-full text-sm font-bold">
                        {index + 1}
                      </span>

                      <h3 className="font-bold text-lg text-gray-800">
                        {item.word}
                      </h3>
                    </div>

                    <p className="text-gray-700 mb-2">
                      <span className="font-semibold">বাংলা অর্থ:</span>{" "}
                      {item.meaning}
                    </p>

                    <p className="text-gray-600">
                      <span className="font-semibold">Example:</span>{" "}
                      {item.example}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <div className="bg-white rounded-2xl shadow-lg p-6 text-center">
              {isRead ? (
                <p className="text-green-700 font-semibold">
                  ✓ You have completed the story activity!
                </p>
              ) : (
                <>
                  <p className="text-gray-600 mb-5">
                    Have you finished reading and understanding the story?
                  </p>

                  <button
                    onClick={markStoryAsRead}
                    disabled={marking}
                    className="bg-green-600 hover:bg-green-700 disabled:bg-green-300 text-white font-semibold px-8 py-3 rounded-xl transition"
                  >
                    {marking ? "Saving Progress..." : "✓ Mark as Read"}
                  </button>
                </>
              )}
            </div>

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
