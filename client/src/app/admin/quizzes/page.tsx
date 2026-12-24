"use client";

import { useCallback, useEffect, useState } from "react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

interface QuizOption {
  _id?: string;
  text: string;
}

interface QuizQuestionItem {
  _id: string;
  lessonNumber: number;
  question: string;
  options: QuizOption[];
  correctOptionIndex: number;
  explanation?: string;
  isActive: boolean;
  createdAt: string;
}

interface LessonCount {
  lessonNumber: number;
  title: string;
  total: number;
  active: number;
}

const OPTION_LETTERS = ["A", "B", "C", "D"];

export default function AdminQuizzesPage() {
  const [lessonCounts, setLessonCounts] = useState<LessonCount[]>([]);
  const [questions, setQuestions] = useState<QuizQuestionItem[]>([]);
  const [selectedLesson, setSelectedLesson] = useState<number | "all">("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Add / Edit Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formLesson, setFormLesson] = useState<number>(1);
  const [formQuestion, setFormQuestion] = useState("");
  const [formOptions, setFormOptions] = useState<string[]>(["", "", "", ""]);
  const [formCorrectIndex, setFormCorrectIndex] = useState<number>(0);
  const [formExplanation, setFormExplanation] = useState("");
  const [formActive, setFormActive] = useState<boolean>(true);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  // Delete confirmation state
  const [deleteTarget, setDeleteTarget] = useState<QuizQuestionItem | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);

  const loadQuestions = useCallback(async () => {
    try {
      const token = localStorage.getItem("adminToken");
      if (!token) return;

      const params = new URLSearchParams();
      if (selectedLesson !== "all") {
        params.set("lesson", String(selectedLesson));
      }
      if (statusFilter !== "all") {
        params.set("status", statusFilter);
      }
      if (search.trim()) {
        params.set("q", search.trim());
      }

      const res = await fetch(
        `${API_URL}/admin/quiz-questions?${params.toString()}`,
        {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        }
      );

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to load quiz questions.");
      }

      setLessonCounts(data.lessonCounts || []);
      setQuestions(data.questions || []);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [selectedLesson, statusFilter, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadQuestions();
    }, search ? 220 : 0);

    return () => clearTimeout(timer);
  }, [loadQuestions, search]);

  const openAddModal = () => {
    setEditingId(null);
    setFormLesson(selectedLesson === "all" ? 1 : selectedLesson);
    setFormQuestion("");
    setFormOptions(["", "", "", ""]);
    setFormCorrectIndex(0);
    setFormExplanation("");
    setFormActive(true);
    setFormError("");
    setModalOpen(true);
  };

  const openEditModal = (item: QuizQuestionItem) => {
    setEditingId(item._id);
    setFormLesson(item.lessonNumber);
    setFormQuestion(item.question);
    setFormOptions([
      item.options[0]?.text || "",
      item.options[1]?.text || "",
      item.options[2]?.text || "",
      item.options[3]?.text || "",
    ]);
    setFormCorrectIndex(item.correctOptionIndex);
    setFormExplanation(item.explanation || "");
    setFormActive(item.isActive);
    setFormError("");
    setModalOpen(true);
  };

  const handleOptionChange = (index: number, value: string) => {
    setFormOptions((prev) => prev.map((v, i) => (i === index ? value : v)));
  };

  const handleSaveQuestion = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError("");
    setMessage("");

    const trimmedQ = formQuestion.trim();
    const cleanedOpts = formOptions.map((o) => o.trim());

    if (trimmedQ.length < 2) {
      setFormError("Please enter a valid question (at least 2 characters).");
      return;
    }

    if (cleanedOpts.some((o) => !o)) {
      setFormError("Please fill in all 4 MCQ options (A, B, C, D).");
      return;
    }

    if (new Set(cleanedOpts.map((o) => o.toLowerCase())).size !== 4) {
      setFormError("All 4 MCQ options must be unique.");
      return;
    }

    setSaving(true);
    try {
      const token = localStorage.getItem("adminToken");
      const url = editingId
        ? `${API_URL}/admin/quiz-questions/${editingId}`
        : `${API_URL}/admin/quiz-questions`;
      const method = editingId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          lessonNumber: formLesson,
          question: trimmedQ,
          options: cleanedOpts,
          correctOptionIndex: formCorrectIndex,
          explanation: formExplanation.trim(),
          isActive: formActive,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to save quiz question.");
      }

      setModalOpen(false);
      setMessage(data.message);
      await loadQuestions();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Unable to save question."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteQuestion = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError("");
    setMessage("");

    try {
      const token = localStorage.getItem("adminToken");
      const res = await fetch(
        `${API_URL}/admin/quiz-questions/${deleteTarget._id}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to delete quiz question.");
      }

      setDeleteTarget(null);
      setMessage(data.message);
      await loadQuestions();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setDeleting(false);
    }
  };

  const totalCustomCount = lessonCounts.reduce((s, c) => s + c.total, 0);

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-purple-100 bg-gradient-to-r from-purple-50 via-white to-blue-50 p-6 dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800 sm:flex-row sm:items-center">
        <div>
          <span className="inline-block rounded-full bg-purple-100 px-3 py-1 text-xs font-extrabold text-purple-700 dark:bg-purple-950 dark:text-purple-300">
            ❓ Custom MCQ Bank
          </span>
          <h1 className="mt-2 text-2xl font-extrabold text-[#10234d] dark:text-white">
            Quiz Management
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Add, edit, and delete MCQ quiz questions, create 4 options, and set
            the correct answer. Active questions are automatically included in
            student quizzes.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="w-fit shrink-0 rounded-2xl bg-blue-600 px-6 py-3 text-sm font-extrabold text-white shadow-md transition hover:bg-blue-700"
        >
          + Add New Question
        </button>
      </div>

      {/* LESSON SELECTOR PILLS */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => setSelectedLesson("all")}
          className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
            selectedLesson === "all"
              ? "bg-blue-600 text-white"
              : "bg-slate-100 text-slate-600 hover:bg-blue-50 dark:bg-slate-800 dark:text-slate-300"
          }`}
        >
          All Lessons ({totalCustomCount})
        </button>

        {lessonCounts.map((lc) => (
          <button
            key={lc.lessonNumber}
            type="button"
            onClick={() => setSelectedLesson(lc.lessonNumber)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              selectedLesson === lc.lessonNumber
                ? "bg-blue-600 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-blue-50 dark:bg-slate-800 dark:text-slate-300"
            }`}
          >
            Lesson {lc.lessonNumber} ({lc.total})
          </button>
        ))}
      </div>

      {/* SEARCH & STATUS FILTER */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search questions or options..."
          className="w-full rounded-xl border-2 border-slate-200 bg-white px-4 py-2 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white sm:w-80"
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by question status"
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold dark:border-slate-700 dark:bg-slate-800"
        >
          <option value="all">All Status</option>
          <option value="active">Active Only</option>
          <option value="inactive">Inactive Only</option>
        </select>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
          ✓ {message}
        </div>
      )}

      {/* QUESTIONS LIST */}
      {loading ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-sm font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          Loading quiz questions...
        </div>
      ) : questions.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
          <div className="mb-2 text-4xl">📝</div>
          <h2 className="text-lg font-extrabold text-[#10234d] dark:text-white">
            No Custom Questions Found
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Click &ldquo;+ Add New Question&rdquo; to create MCQ questions with
            4 options and a correct answer. (Lessons without custom questions
            auto-generate 20 MCQs from their 100 vocabulary words.)
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="mt-5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
          >
            + Add First Question
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {questions.map((item) => (
            <div
              key={item._id}
              className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-extrabold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                      Lesson {item.lessonNumber}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        item.isActive
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                          : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                      }`}
                    >
                      {item.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>

                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      className="rounded-lg border border-red-200 bg-red-50 px-3 py-1 text-xs font-bold text-red-600 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                <h3 className="text-base font-extrabold text-[#10234d] dark:text-white">
                  {item.question}
                </h3>

                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {item.options.map((opt, idx) => {
                    const isCorrect = idx === item.correctOptionIndex;
                    return (
                      <div
                        key={opt._id || idx}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
                          isCorrect
                            ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                            : "border-slate-200 bg-slate-50/70 text-slate-700 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300"
                        }`}
                      >
                        <span className="min-w-0 truncate">
                          <span className="mr-1.5 font-extrabold">
                            {OPTION_LETTERS[idx]}.
                          </span>
                          {opt.text}
                        </span>
                        {isCorrect && (
                          <span className="shrink-0 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                            ✓ Correct
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {item.explanation && (
                  <p className="mt-3 rounded-xl bg-slate-50 p-2.5 text-xs text-slate-600 dark:bg-slate-800/50 dark:text-slate-300">
                    <span className="font-bold">Note:</span> {item.explanation}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ADD / EDIT QUESTION MODAL */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/55 px-4 py-8 backdrop-blur-xs"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-extrabold text-[#10234d] dark:text-white">
                {editingId ? "Edit Quiz Question" : "Add New Quiz Question"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveQuestion} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="qLesson"
                    className="mb-1 block text-xs font-bold text-[#10234d] dark:text-white"
                  >
                    Lesson (1–10)
                  </label>
                  <select
                    id="qLesson"
                    value={formLesson}
                    onChange={(e) => setFormLesson(Number(e.target.value))}
                    className="w-full rounded-xl border-2 border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  >
                    {Array.from({ length: 10 }, (_, i) => i + 1).map((num) => (
                      <option key={num} value={num}>
                        Lesson {num}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="qActive"
                    className="mb-1 block text-xs font-bold text-[#10234d] dark:text-white"
                  >
                    Question Status
                  </label>
                  <select
                    id="qActive"
                    value={formActive ? "active" : "inactive"}
                    onChange={(e) => setFormActive(e.target.value === "active")}
                    className="w-full rounded-xl border-2 border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  >
                    <option value="active">Active (Included in quiz)</option>
                    <option value="inactive">Inactive (Hidden)</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="qText"
                  className="mb-1 block text-xs font-bold text-[#10234d] dark:text-white"
                >
                  Question / Word Prompt
                </label>
                <input
                  id="qText"
                  type="text"
                  required
                  value={formQuestion}
                  onChange={(e) => setFormQuestion(e.target.value)}
                  placeholder='e.g. What is the Bangla meaning of "Abandon"?'
                  className="w-full rounded-xl border-2 border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              {/* 4 MCQ OPTIONS + CORRECT ANSWER SELECTOR */}
              <div>
                <p className="mb-2 text-xs font-bold text-[#10234d] dark:text-white">
                  MCQ Options (Click &ldquo;Set Correct&rdquo; for the right answer)
                </p>

                <div className="space-y-2.5">
                  {OPTION_LETTERS.map((letter, idx) => {
                    const isCorrect = formCorrectIndex === idx;
                    return (
                      <div
                        key={letter}
                        className={`flex items-center gap-2 rounded-xl border-2 p-2 transition ${
                          isCorrect
                            ? "border-emerald-400 bg-emerald-50/70 dark:border-emerald-700 dark:bg-emerald-950/30"
                            : "border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-950"
                        }`}
                      >
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold ${
                            isCorrect
                              ? "bg-emerald-600 text-white"
                              : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                          }`}
                        >
                          {letter}
                        </span>

                        <input
                          type="text"
                          required
                          value={formOptions[idx]}
                          onChange={(e) =>
                            handleOptionChange(idx, e.target.value)
                          }
                          placeholder={`Option ${letter}`}
                          className="w-full bg-transparent text-sm outline-none dark:text-white"
                        />

                        <button
                          type="button"
                          onClick={() => setFormCorrectIndex(idx)}
                          className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                            isCorrect
                              ? "bg-emerald-600 text-white"
                              : "bg-slate-100 text-slate-600 hover:bg-emerald-100 hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-300"
                          }`}
                        >
                          {isCorrect ? "✓ Correct" : "Set Correct"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="qExp"
                  className="mb-1 block text-xs font-bold text-[#10234d] dark:text-white"
                >
                  Explanation / Note (optional)
                </label>
                <input
                  id="qExp"
                  type="text"
                  value={formExplanation}
                  onChange={(e) => setFormExplanation(e.target.value)}
                  placeholder="Optional note for admins"
                  className="w-full rounded-xl border-2 border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              {formError && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Save Changes"
                      : "Add Question"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4 backdrop-blur-xs"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-red-200 bg-white p-6 shadow-2xl dark:border-red-900 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-extrabold text-[#10234d] dark:text-white">
              Delete Question?
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Are you sure you want to delete{" "}
              <span className="font-bold">“{deleteTarget.question}”</span> from
              Lesson {deleteTarget.lessonNumber}?
            </p>

            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteQuestion}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
