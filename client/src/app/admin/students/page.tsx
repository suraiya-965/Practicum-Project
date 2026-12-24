"use client";

import { useCallback, useEffect, useState } from "react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

interface StudentRow {
  id: string;
  name: string;
  email: string;
  isSuspended: boolean;
  suspendedAt: string | null;
  suspendedReason: string;
  createdAt: string;
  wordsLearned: number;
  weakWordsCount: number;
  completedDaysCount: number;
  completedLessonsCount: number;
  completedQuizCount: number;
  overallScore: number;
  streak: number;
  hasPaid: boolean;
  courseCompleted: boolean;
  certificateEligible: boolean;
  certificateStatus: string;
  certificateId: string | null;
}

interface StudentLessonDetail {
  lessonNumber: number;
  title: string;
  isUnlocked: boolean;
  completedDays: number;
  isLessonCompleted: boolean;
  quizCompleted: boolean;
  quizScore: number | null;
  quizTotal: number;
  quizPercentage: number | null;
  quizCompletedAt: string | null;
}

interface StudentDetailResponse {
  student: {
    id: string;
    name: string;
    email: string;
    isSuspended: boolean;
    suspendedAt: string | null;
    suspendedReason: string;
    createdAt: string;
  };
  progress: {
    wordsLearned: number;
    totalWords: number;
    overallWordPercent: number;
    completedDaysCount: number;
    totalDays: number;
    completedLessonsCount: number;
    completedQuizCount: number;
    totalObtainedMarks: number;
    totalFullMarks: number;
    overallScore: number;
    streak: number;
    currentLesson: number;
    currentDay: number;
    storiesReadCount: number;
    writingsEvaluatedCount: number;
    hasPaid: boolean;
    courseCompleted: boolean;
    certificateEligible: boolean;
    certificateStatus: string;
    certificateId: string | null;
  };
  lessons: StudentLessonDetail[];
  weakWords: {
    word: string;
    banglaMeaning: string;
    lessonNumber: number;
    dayNumber: number;
  }[];
  payments: {
    _id: string;
    transactionId: string;
    amount: number;
    currency: string;
    method: string;
    verificationStatus: string;
    paidAt: string;
  }[];
}

export default function AdminStudentsPage() {
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [planFilter, setPlanFilter] = useState("all");

  // Details modal
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailData, setDetailData] = useState<StudentDetailResponse | null>(
    null
  );

  // Suspend modal
  const [suspendTarget, setSuspendTarget] = useState<StudentRow | null>(null);
  const [suspendReason, setSuspendReason] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchStudents = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const token = localStorage.getItem("adminToken");
      if (!token) return;

      const params = new URLSearchParams();
      if (search.trim()) params.set("q", search.trim());
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (planFilter !== "all") params.set("plan", planFilter);

      const res = await fetch(
        `${API_URL}/admin/students?${params.toString()}`,
        {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        }
      );

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to load students.");
      }

      setStudents(data.students || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, planFilter]);

  useEffect(() => {
    const timer = setTimeout(fetchStudents, search ? 250 : 0);
    return () => clearTimeout(timer);
  }, [fetchStudents, search]);

  const openDetails = async (studentId: string) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailData(null);

    try {
      const token = localStorage.getItem("adminToken");
      const res = await fetch(`${API_URL}/admin/students/${studentId}`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setDetailData(data);
      } else {
        setError(data.message || "Unable to load student details.");
        setDetailOpen(false);
      }
    } catch {
      setError("Failed to load student details.");
      setDetailOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const toggleStudentStatus = async (
    studentId: string,
    nextSuspended: boolean,
    reason = ""
  ) => {
    setUpdatingId(studentId);
    setError("");
    setActionMessage("");

    try {
      const token = localStorage.getItem("adminToken");
      const res = await fetch(`${API_URL}/admin/students/${studentId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          isSuspended: nextSuspended,
          reason,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to update student status.");
      }

      setActionMessage(data.message);
      setSuspendTarget(null);
      setSuspendReason("");
      await fetchStudents();

      if (detailOpen && detailData?.student.id === studentId) {
        openDetails(studentId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setUpdatingId(null);
    }
  };

  const activeCount = students.filter((s) => !s.isSuspended).length;
  const suspendedCount = students.filter((s) => s.isSuspended).length;
  const paidCount = students.filter((s) => s.hasPaid).length;

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-blue-100 bg-gradient-to-r from-blue-50 via-white to-indigo-50 p-6 dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-[#10234d] dark:text-white">
            Student Management
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            View registered students, inspect progress &amp; quiz scores, and
            suspend or reactivate accounts.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs font-bold">
          <span className="rounded-full bg-white px-3.5 py-1.5 text-[#10234d] shadow-xs dark:bg-slate-800 dark:text-white">
            Total: {students.length}
          </span>
          <span className="rounded-full bg-emerald-100 px-3.5 py-1.5 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            Active: {activeCount}
          </span>
          <span className="rounded-full bg-red-100 px-3.5 py-1.5 text-red-700 dark:bg-red-950 dark:text-red-300">
            Suspended: {suspendedCount}
          </span>
          <span className="rounded-full bg-purple-100 px-3.5 py-1.5 text-purple-700 dark:bg-purple-950 dark:text-purple-300">
            Paid: {paidCount}
          </span>
        </div>
      </div>

      {/* FILTERS */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search student by name or email..."
          className="w-full rounded-xl border-2 border-slate-200 bg-white px-4 py-2 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white sm:w-72"
        />

        <div className="flex flex-wrap gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by account status"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="all">All Status</option>
            <option value="active">Active Only</option>
            <option value="suspended">Suspended Only</option>
          </select>

          <select
            value={planFilter}
            onChange={(e) => setPlanFilter(e.target.value)}
            aria-label="Filter by plan"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="all">All Plans</option>
            <option value="paid">Paid Plan</option>
            <option value="free">Free Plan</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </div>
      )}

      {actionMessage && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
          ✓ {actionMessage}
        </div>
      )}

      {/* STUDENT TABLE */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {loading ? (
          <div className="p-10 text-center text-sm font-semibold text-slate-500">
            Loading registered students...
          </div>
        ) : students.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No students match your filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3.5">Student</th>
                  <th className="px-4 py-3.5">Registered</th>
                  <th className="px-4 py-3.5">Progress</th>
                  <th className="px-4 py-3.5">Quizzes</th>
                  <th className="px-4 py-3.5">Plan</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {students.map((s) => (
                  <tr
                    key={s.id}
                    className="hover:bg-blue-50/30 dark:hover:bg-slate-800/30"
                  >
                    <td className="px-4 py-3.5">
                      <p className="font-extrabold text-[#10234d] dark:text-white">
                        {s.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {s.email}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                      {new Date(s.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="font-bold text-[#10234d] dark:text-white">
                        {s.completedLessonsCount}/10 Lessons · {s.completedDaysCount}/100 Days
                      </p>
                      <p className="text-slate-500 dark:text-slate-400">
                        {s.wordsLearned} words learned • {s.streak}d streak
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="font-bold text-purple-700 dark:text-purple-400">
                        {s.overallScore}% avg
                      </p>
                      <p className="text-slate-500 dark:text-slate-400">
                        {s.completedQuizCount}/10 done
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          s.hasPaid
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                            : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        }`}
                      >
                        {s.hasPaid ? "👑 Paid" : "Free"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          s.isSuspended
                            ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"
                            : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                        }`}
                      >
                        {s.isSuspended ? "Suspended" : "Active"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openDetails(s.id)}
                          className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300"
                        >
                          Details
                        </button>

                        {s.isSuspended ? (
                          <button
                            type="button"
                            disabled={updatingId === s.id}
                            onClick={() => toggleStudentStatus(s.id, false)}
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                          >
                            Reactivate
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={updatingId === s.id}
                            onClick={() => {
                              setSuspendTarget(s);
                              setSuspendReason("");
                            }}
                            className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-600 transition hover:bg-red-100 disabled:opacity-50 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                          >
                            Suspend
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* SUSPEND CONFIRMATION MODAL */}
      {suspendTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4 backdrop-blur-xs"
          onClick={() => setSuspendTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-red-200 bg-white p-6 shadow-2xl dark:border-red-900 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-extrabold text-[#10234d] dark:text-white">
              Suspend {suspendTarget.name}?
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {suspendTarget.email} will immediately lose access to login and all
              student APIs until reactivated.
            </p>

            <label
              htmlFor="suspendReason"
              className="mt-4 block text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              Reason (optional)
            </label>
            <input
              id="suspendReason"
              type="text"
              value={suspendReason}
              onChange={(e) => setSuspendReason(e.target.value)}
              placeholder="e.g. Policy violation or payment dispute"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-red-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />

            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSuspendTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={updatingId === suspendTarget.id}
                onClick={() =>
                  toggleStudentStatus(suspendTarget.id, true, suspendReason)
                }
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {updatingId === suspendTarget.id
                  ? "Suspending..."
                  : "Confirm Suspend"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STUDENT DETAILS MODAL */}
      {detailOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/55 px-4 py-8 backdrop-blur-xs"
          onClick={() => setDetailOpen(false)}
        >
          <div
            className="w-full max-w-4xl rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            {detailLoading || !detailData ? (
              <div className="py-12 text-center text-sm font-semibold text-slate-500">
                Loading student details...
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-2xl font-extrabold text-[#10234d] dark:text-white">
                        {detailData.student.name}
                      </h2>
                      <span
                        className={`rounded-full px-3 py-0.5 text-xs font-bold ${
                          detailData.student.isSuspended
                            ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"
                            : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                        }`}
                      >
                        {detailData.student.isSuspended ? "Suspended" : "Active"}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                      {detailData.student.email} • Joined{" "}
                      {new Date(detailData.student.createdAt).toLocaleString()}
                    </p>
                    {detailData.student.isSuspended &&
                      detailData.student.suspendedReason && (
                        <p className="mt-1 text-xs font-semibold text-red-600 dark:text-red-400">
                          Reason: {detailData.student.suspendedReason}
                        </p>
                      )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setDetailOpen(false)}
                    className="rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                  >
                    Close ✕
                  </button>
                </div>

                {/* Progress summary */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-2xl bg-blue-50 p-3.5 dark:bg-slate-800">
                    <p className="text-[11px] font-bold text-slate-500">
                      Words Learned
                    </p>
                    <p className="mt-1 text-lg font-extrabold">
                      {detailData.progress.wordsLearned}/1000 (
                      {detailData.progress.overallWordPercent}%)
                    </p>
                  </div>
                  <div className="rounded-2xl bg-emerald-50 p-3.5 dark:bg-slate-800">
                    <p className="text-[11px] font-bold text-slate-500">
                      Lessons &amp; Days
                    </p>
                    <p className="mt-1 text-lg font-extrabold">
                      {detailData.progress.completedLessonsCount}/10 ·{" "}
                      {detailData.progress.completedDaysCount}/100d
                    </p>
                  </div>
                  <div className="rounded-2xl bg-purple-50 p-3.5 dark:bg-slate-800">
                    <p className="text-[11px] font-bold text-slate-500">
                      Quiz Aggregate
                    </p>
                    <p className="mt-1 text-lg font-extrabold text-purple-700 dark:text-purple-400">
                      {detailData.progress.overallScore}% (
                      {detailData.progress.totalObtainedMarks}/
                      {detailData.progress.totalFullMarks})
                    </p>
                  </div>
                  <div className="rounded-2xl bg-orange-50 p-3.5 dark:bg-slate-800">
                    <p className="text-[11px] font-bold text-slate-500">
                      AI Practice
                    </p>
                    <p className="mt-1 text-sm font-extrabold">
                      {detailData.progress.storiesReadCount} stories ·{" "}
                      {detailData.progress.writingsEvaluatedCount} writings
                    </p>
                  </div>
                </div>

                {/* Lesson-by-lesson & Quiz scores */}
                <div>
                  <h3 className="mb-2.5 text-sm font-extrabold text-[#10234d] dark:text-white">
                    Lesson Completion &amp; Quiz Scores
                  </h3>
                  <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 font-bold text-slate-500 dark:bg-slate-800/60">
                        <tr>
                          <th className="px-3.5 py-2.5">Lesson</th>
                          <th className="px-3.5 py-2.5">Access</th>
                          <th className="px-3.5 py-2.5">Days Done</th>
                          <th className="px-3.5 py-2.5">Quiz Score</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {detailData.lessons.map((l) => (
                          <tr key={l.lessonNumber}>
                            <td className="px-3.5 py-2 font-bold">
                              Lesson {l.lessonNumber}: {l.title}
                            </td>
                            <td className="px-3.5 py-2">
                              {l.isUnlocked ? "Unlocked" : "Locked"}
                            </td>
                            <td className="px-3.5 py-2">
                              {l.completedDays}/10{" "}
                              {l.isLessonCompleted ? "✓" : ""}
                            </td>
                            <td className="px-3.5 py-2 font-bold">
                              {l.quizCompleted
                                ? `${l.quizScore}/${l.quizTotal} (${l.quizPercentage}%)`
                                : "Not taken"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Payments */}
                {detailData.payments.length > 0 && (
                  <div>
                    <h3 className="mb-2 text-sm font-extrabold text-[#10234d] dark:text-white">
                      Payment History
                    </h3>
                    <div className="space-y-2">
                      {detailData.payments.map((p) => (
                        <div
                          key={p._id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/60"
                        >
                          <span className="font-mono font-bold">
                            {p.transactionId}
                          </span>
                          <span>
                            {p.method.toUpperCase()} • ৳{p.amount} {p.currency}
                          </span>
                          <span className="font-bold capitalize text-emerald-700 dark:text-emerald-400">
                            {p.verificationStatus}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
