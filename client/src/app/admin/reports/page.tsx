"use client";

import { useCallback, useEffect, useState } from "react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

interface LessonStat {
  lessonNumber: number;
  title: string;
  unlockedCount: number;
  allDaysCompletedCount: number;
  quizCompletedCount: number;
  averageScore: number;
  averagePercentage: number;
  highestScore: number;
  lowestScore: number;
  pass70Count: number;
}

interface StudentPerfRow {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  isSuspended: boolean;
  wordsLearned: number;
  completedDaysCount: number;
  completedLessonsCount: number;
  completedQuizCount: number;
  overallScore: number;
  hasPaid: boolean;
  courseCompleted: boolean;
  certificateStatus: string;
}

interface RegistrationPoint {
  date: string;
  count: number;
  cumulative: number;
}

interface ReportsResponse {
  totals: {
    totalRegisteredStudents: number;
    activeStudents: number;
    suspendedStudents: number;
    paidStudents: number;
  };
  lessonCompletionStats: LessonStat[];
  certificateStats: {
    courseCompletedCount: number;
    eligibleCount: number;
    issuedCount: number;
    revokedCount: number;
    below70Count: number;
  };
  studentPerformanceReport: StudentPerfRow[];
  registrationReport: RegistrationPoint[];
}

export default function AdminReportsPage() {
  const [report, setReport] = useState<ReportsResponse | null>(null);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchReports = useCallback(async () => {
    try {
      const token = localStorage.getItem("adminToken");
      if (!token) return;

      const params = new URLSearchParams();
      if (fromDate) params.set("from", fromDate);
      if (toDate) params.set("to", toDate);

      const res = await fetch(`${API_URL}/admin/reports?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to load reports.");
      }

      setReport(data);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate]);

  useEffect(() => {
    void Promise.resolve().then(fetchReports);
  }, [fetchReports]);

  const downloadCsv = (filename: string, headers: string[], rows: string[][]) => {
    const escape = (v: string) => `"${String(v).replace(/"/g, '""')}"`;
    const csv = [
      headers.map(escape).join(","),
      ...rows.map((r) => r.map(escape).join(",")),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (loading && !report) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
        <p className="mt-4 text-sm font-semibold text-slate-500">
          Generating analytics &amp; reports...
        </p>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
        {error || "Unable to load reports."}
      </div>
    );
  }

  const maxRegCount = Math.max(
    1,
    ...report.registrationReport.map((r) => r.count)
  );

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="rounded-3xl border border-indigo-100 bg-gradient-to-r from-indigo-50 via-white to-purple-50 p-6 dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800">
        <h1 className="text-2xl font-extrabold text-[#10234d] dark:text-white">
          Reports &amp; Analytics
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Registered student totals, lesson completion, quiz-wise averages,
          certificate statistics, performance, and date-wise registrations.
        </p>
      </div>

      {/* TOP TOTALS + CERTIFICATE STATS */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-blue-100 bg-blue-50/80 p-5 dark:border-blue-900/60 dark:bg-slate-900">
          <p className="text-xs font-bold text-slate-500">
            Total Registered Students
          </p>
          <p className="mt-1 text-3xl font-extrabold text-[#10234d] dark:text-white">
            {report.totals.totalRegisteredStudents}
          </p>
          <p className="mt-1 text-xs font-semibold text-blue-700 dark:text-blue-400">
            {report.totals.activeStudents} active • {report.totals.paidStudents} paid
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-100 bg-emerald-50/80 p-5 dark:border-emerald-900/60 dark:bg-slate-900">
          <p className="text-xs font-bold text-slate-500">Certificates Issued</p>
          <p className="mt-1 text-3xl font-extrabold text-emerald-700 dark:text-emerald-400">
            {report.certificateStats.issuedCount}
          </p>
          <p className="mt-1 text-xs font-semibold text-slate-500">
            {report.certificateStats.eligibleCount} eligible (≥70%)
          </p>
        </div>

        <div className="rounded-2xl border border-purple-100 bg-purple-50/80 p-5 dark:border-purple-900/60 dark:bg-slate-900">
          <p className="text-xs font-bold text-slate-500">
            Course Completed (10/10)
          </p>
          <p className="mt-1 text-3xl font-extrabold text-purple-700 dark:text-purple-400">
            {report.certificateStats.courseCompletedCount}
          </p>
          <p className="mt-1 text-xs font-semibold text-slate-500">
            {report.certificateStats.below70Count} below 70%
          </p>
        </div>

        <div className="rounded-2xl border border-red-100 bg-red-50/80 p-5 dark:border-red-900/60 dark:bg-slate-900">
          <p className="text-xs font-bold text-slate-500">
            Suspended / Revoked
          </p>
          <p className="mt-1 text-3xl font-extrabold text-red-600 dark:text-red-400">
            {report.totals.suspendedStudents} /{" "}
            {report.certificateStats.revokedCount}
          </p>
          <p className="mt-1 text-xs font-semibold text-slate-500">
            Accounts / Certificates
          </p>
        </div>
      </div>

      {/* LESSON COMPLETION & QUIZ-WISE AVERAGE SCORE */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-[#10234d] dark:text-white">
              Lesson Completion &amp; Quiz-Wise Average Score
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Breakdown across all 10 lessons and 20-question lesson review quizzes
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60">
              <tr>
                <th className="px-4 py-3">Lesson</th>
                <th className="px-4 py-3">Unlocked</th>
                <th className="px-4 py-3">All 10 Days Done</th>
                <th className="px-4 py-3">Quiz Attempts</th>
                <th className="px-4 py-3">Avg Score</th>
                <th className="px-4 py-3">High / Low</th>
                <th className="px-4 py-3">≥70% Count</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {report.lessonCompletionStats.map((l) => (
                <tr key={l.lessonNumber}>
                  <td className="px-4 py-3 font-bold text-[#10234d] dark:text-white">
                    L{l.lessonNumber}: {l.title}
                  </td>
                  <td className="px-4 py-3">{l.unlockedCount}</td>
                  <td className="px-4 py-3 font-bold text-emerald-600 dark:text-emerald-400">
                    {l.allDaysCompletedCount}
                  </td>
                  <td className="px-4 py-3">{l.quizCompletedCount}</td>
                  <td className="px-4 py-3 font-extrabold text-purple-700 dark:text-purple-400">
                    {l.quizCompletedCount > 0
                      ? `${l.averageScore}/20 (${l.averagePercentage}%)`
                      : "—"}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {l.quizCompletedCount > 0
                      ? `${l.highestScore} / ${l.lowestScore}`
                      : "—"}
                  </td>
                  <td className="px-4 py-3 font-bold">{l.pass70Count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* DATE-WISE STUDENT REGISTRATION REPORT */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-[#10234d] dark:text-white">
              Date-Wise Student Registration Report
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Daily signups and cumulative growth
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              aria-label="From date"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
            />
            <span className="text-xs text-slate-400">to</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              aria-label="To date"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
            />
            {(fromDate || toDate) && (
              <button
                type="button"
                onClick={() => {
                  setFromDate("");
                  setToDate("");
                }}
                className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300"
              >
                Reset
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                downloadCsv(
                  "student-registrations-by-date.csv",
                  ["Date", "New Registrations", "Cumulative Total"],
                  report.registrationReport.map((r) => [
                    r.date,
                    String(r.count),
                    String(r.cumulative),
                  ])
                )
              }
              className="rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-blue-700"
            >
              Export CSV
            </button>
          </div>
        </div>

        {report.registrationReport.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            No registrations in this date range.
          </p>
        ) : (
          <div className="space-y-4">
            {/* Simple visual bars */}
            <div className="flex h-36 items-end gap-2 overflow-x-auto rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/50">
              {report.registrationReport.map((r) => {
                const height = Math.max(
                  14,
                  Math.round((r.count / maxRegCount) * 100)
                );
                return (
                  <div
                    key={r.date}
                    className="flex h-full min-w-[44px] flex-1 flex-col items-center justify-end gap-1"
                    title={`${r.date}: ${r.count} signup(s)`}
                  >
                    <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400">
                      {r.count}
                    </span>
                    <div
                      className="w-full max-w-[32px] rounded-t-lg bg-blue-600"
                      style={{ height: `${height}%` }}
                    />
                    <span className="text-[10px] font-medium text-slate-500">
                      {r.date.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 font-bold text-slate-500 dark:bg-slate-800/60">
                  <tr>
                    <th className="px-4 py-2.5">Date</th>
                    <th className="px-4 py-2.5">New Students</th>
                    <th className="px-4 py-2.5">Cumulative Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {report.registrationReport.map((r) => (
                    <tr key={r.date}>
                      <td className="px-4 py-2 font-mono font-bold">{r.date}</td>
                      <td className="px-4 py-2 font-bold text-blue-600 dark:text-blue-400">
                        +{r.count}
                      </td>
                      <td className="px-4 py-2 font-semibold">{r.cumulative}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* STUDENT PERFORMANCE REPORT */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-[#10234d] dark:text-white">
              Student Performance Report
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Complete per-student learning, quiz, and certificate summary
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                "student-performance-report.csv",
                [
                  "Name",
                  "Email",
                  "Registered",
                  "Status",
                  "Words Learned",
                  "Days Completed",
                  "Lessons Completed",
                  "Quizzes Done",
                  "Overall Score (%)",
                  "Paid",
                  "Certificate",
                ],
                report.studentPerformanceReport.map((s) => [
                  s.name,
                  s.email,
                  new Date(s.createdAt).toISOString().slice(0, 10),
                  s.isSuspended ? "Suspended" : "Active",
                  String(s.wordsLearned),
                  String(s.completedDaysCount),
                  String(s.completedLessonsCount),
                  String(s.completedQuizCount),
                  String(s.overallScore),
                  s.hasPaid ? "Yes" : "No",
                  s.certificateStatus,
                ])
              )
            }
            className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
          >
            Export Performance CSV
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Words</th>
                <th className="px-4 py-3">Days / Lessons</th>
                <th className="px-4 py-3">Quizzes</th>
                <th className="px-4 py-3">Overall %</th>
                <th className="px-4 py-3">Certificate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {report.studentPerformanceReport.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3">
                    <p className="font-bold text-[#10234d] dark:text-white">
                      {s.name}
                    </p>
                    <p className="text-xs text-slate-500">{s.email}</p>
                  </td>
                  <td className="px-4 py-3 font-semibold">
                    {s.wordsLearned}/1000
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {s.completedDaysCount}/100d · {s.completedLessonsCount}/10L
                  </td>
                  <td className="px-4 py-3">{s.completedQuizCount}/10</td>
                  <td className="px-4 py-3 font-extrabold text-purple-700 dark:text-purple-400">
                    {s.overallScore}%
                  </td>
                  <td className="px-4 py-3 text-xs font-bold capitalize">
                    {s.certificateStatus.replace(/_/g, " ")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
