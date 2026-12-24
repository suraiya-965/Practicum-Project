"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

interface OverviewTotals {
  totalStudents: number;
  activeStudents: number;
  suspendedStudents: number;
  paidStudents: number;
  activeLast7Days: number;
  totalLessons: number;
  totalDays: number;
  totalWords: number;
  totalWordsLearned: number;
  totalCompletedQuizzes: number;
  totalRevenue: number;
  verifiedPaymentsCount: number;
  courseCompletedCount: number;
  certificatesIssuedCount: number;
}

interface ActivityEvent {
  type:
    | "registration"
    | "day_completed"
    | "quiz_completed"
    | "payment"
    | "ai_writing"
    | "ai_story";
  studentId: string;
  studentName: string;
  studentEmail: string;
  title: string;
  detail: string;
  timestamp: string;
}

const activityBadge: Record<
  ActivityEvent["type"],
  { icon: string; label: string; badgeClass: string }
> = {
  registration: {
    icon: "🆕",
    label: "Registration",
    badgeClass:
      "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  },
  day_completed: {
    icon: "✅",
    label: "Day Completed",
    badgeClass:
      "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
  },
  quiz_completed: {
    icon: "📝",
    label: "Quiz",
    badgeClass:
      "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300",
  },
  payment: {
    icon: "💳",
    label: "Payment",
    badgeClass:
      "bg-pink-100 text-pink-700 dark:bg-pink-950 dark:text-pink-300",
  },
  ai_story: {
    icon: "✨",
    label: "AI Story",
    badgeClass:
      "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300",
  },
  ai_writing: {
    icon: "✍️",
    label: "AI Writing",
    badgeClass:
      "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  },
};

export default function AdminOverviewPage() {
  const [totals, setTotals] = useState<OverviewTotals | null>(null);
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  const [activityFilter, setActivityFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchOverview = async () => {
      try {
        const token = localStorage.getItem("adminToken");
        if (!token) return;

        const res = await fetch(`${API_URL}/admin/overview`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.success) {
          throw new Error(data.message || "Failed to load overview.");
        }

        setTotals(data.totals);
        setActivity(Array.isArray(data.recentActivity) ? data.recentActivity : []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      } finally {
        setLoading(false);
      }
    };

    fetchOverview();
  }, []);

  if (loading) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
        <p className="mt-4 text-sm font-semibold text-slate-500 dark:text-slate-400">
          Loading platform metrics...
        </p>
      </div>
    );
  }

  if (error || !totals) {
    return (
      <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
        {error || "Unable to load admin overview."}
      </div>
    );
  }

  const filteredActivity =
    activityFilter === "all"
      ? activity
      : activity.filter((item) => item.type === activityFilter);

  return (
    <div className="space-y-6">
      {/* HERO */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-blue-100 bg-gradient-to-r from-[#10234d] via-blue-800 to-indigo-700 p-6 text-white shadow-lg sm:flex-row sm:items-center sm:p-7">
        <div>
          <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-bold">
            📊 Platform Control Center
          </span>
          <h1 className="mt-2.5 text-2xl font-extrabold sm:text-3xl">
            Admin Dashboard Overview
          </h1>
          <p className="mt-1 text-sm text-blue-100">
            Monitor registered students, open curriculum ({totals.totalLessons}{" "}
            lessons · {totals.totalWords} words), live activity, payments, and certificates.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2.5">
          <Link
            href="/admin/curriculum"
            className="rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold text-[#10234d] shadow-sm transition hover:bg-blue-50 sm:text-sm"
          >
            📖 Open All Lessons &amp; Words
          </Link>
          <Link
            href="/admin/reports"
            className="rounded-xl border border-white/40 bg-white/10 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-white/20 sm:text-sm"
          >
            📈 View Reports
          </Link>
        </div>
      </div>

      {/* KPI STAT CARDS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-blue-100 bg-blue-50/80 p-5 dark:border-blue-900/60 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">
              Registered Students
            </p>
            <span className="text-2xl">👥</span>
          </div>
          <h2 className="mt-2 text-3xl font-extrabold text-[#10234d] dark:text-white">
            {totals.totalStudents}
          </h2>
          <p className="mt-1 text-xs font-semibold text-blue-700 dark:text-blue-400">
            {totals.activeStudents} active • {totals.suspendedStudents} suspended
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-100 bg-emerald-50/80 p-5 dark:border-emerald-900/60 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">
              Lessons &amp; Words (Open)
            </p>
            <span className="text-2xl">📖</span>
          </div>
          <h2 className="mt-2 text-3xl font-extrabold text-[#10234d] dark:text-white">
            {totals.totalLessons}{" "}
            <span className="text-base font-bold text-slate-500">
              / {totals.totalWords} words
            </span>
          </h2>
          <p className="mt-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            All {totals.totalDays} days accessible
          </p>
        </div>

        <div className="rounded-2xl border border-purple-100 bg-purple-50/80 p-5 dark:border-purple-900/60 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">
              Payment Revenue
            </p>
            <span className="text-2xl">💳</span>
          </div>
          <h2 className="mt-2 text-3xl font-extrabold text-[#10234d] dark:text-white">
            ৳{totals.totalRevenue}
          </h2>
          <p className="mt-1 text-xs font-semibold text-purple-700 dark:text-purple-400">
            {totals.verifiedPaymentsCount} verified • {totals.paidStudents} paid students
          </p>
        </div>

        <div className="rounded-2xl border border-orange-100 bg-orange-50/80 p-5 dark:border-orange-900/60 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">
              Certificates &amp; Activity
            </p>
            <span className="text-2xl">🎓</span>
          </div>
          <h2 className="mt-2 text-3xl font-extrabold text-[#10234d] dark:text-white">
            {totals.certificatesIssuedCount}{" "}
            <span className="text-base font-bold text-slate-500">issued</span>
          </h2>
          <p className="mt-1 text-xs font-semibold text-orange-700 dark:text-orange-400">
            {totals.activeLast7Days} active in 7d • {totals.totalCompletedQuizzes} quizzes done
          </p>
        </div>
      </div>

      {/* QUICK ACCESS ROW */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { href: "/admin/curriculum", icon: "📚", label: "All 10 Lessons & Words", sub: "Everything open" },
          { href: "/admin/quizzes", icon: "❓", label: "Quiz Management", sub: "Add, edit, delete MCQs" },
          { href: "/admin/students", icon: "🧑‍🎓", label: "Student Management", sub: `${totals.totalStudents} students` },
          { href: "/admin/payments", icon: "💳", label: "Payment Management", sub: `৳${totals.totalRevenue} verified` },
          { href: "/admin/certificates", icon: "🏅", label: "Certificates", sub: `${totals.courseCompletedCount} finished` },
          { href: "/admin/reports", icon: "📈", label: "Analytics & Reports", sub: "Quiz & date reports" },
        ].map((card) => (
          <Link
            key={card.href}
            href={card.href}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-600"
          >
            <span className="text-2xl">{card.icon}</span>
            <p className="mt-2 text-sm font-extrabold text-[#10234d] dark:text-white">
              {card.label}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {card.sub}
            </p>
          </Link>
        ))}
      </div>

      {/* STUDENT ACTIVITY MONITOR */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-[#10234d] dark:text-white">
              Student Activity Monitor
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Real-time stream of registrations, day completions, quizzes, AI practice, and payments ({totals.totalWordsLearned} total words learned)
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { key: "all", label: "All" },
              { key: "registration", label: "Registrations" },
              { key: "day_completed", label: "Days" },
              { key: "quiz_completed", label: "Quizzes" },
              { key: "ai_story", label: "AI Story" },
              { key: "ai_writing", label: "AI Writing" },
              { key: "payment", label: "Payments" },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActivityFilter(tab.key)}
                className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                  activityFilter === tab.key
                    ? "bg-blue-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-blue-50 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredActivity.length === 0 ? (
          <div className="rounded-2xl bg-slate-50 p-10 text-center text-sm text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
            No student activity recorded for this filter yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredActivity.map((item, idx) => {
              const meta = activityBadge[item.type];
              return (
                <div
                  key={`${item.type}-${item.studentId}-${item.timestamp}-${idx}`}
                  className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-lg dark:bg-slate-800">
                      {meta.icon}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                        <p className="text-sm font-extrabold text-[#10234d] dark:text-white">
                          {item.title}
                        </p>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                        <span className="font-bold">{item.studentName}</span> (
                        {item.studentEmail}) — {item.detail}
                      </p>
                    </div>
                  </div>

                  <span className="shrink-0 text-xs font-medium text-slate-400">
                    {new Date(item.timestamp).toLocaleString()}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
