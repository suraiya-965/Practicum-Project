"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import ThemeToggle from "@/components/theme-toggle";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

interface ProgressCertificateData {
  userName?: string;
  completedQuizCount: number;
  totalObtainedMarks: number;
  totalFullMarks: number;
  overallScore: number;
  wordsLearned: number;
  totalWords: number;
  hasPaid: boolean;
  courseCompleted: boolean;
  certificateEligible: boolean;
  certificateId: string | null;
  certificateIssuedAt: string | null;
}

export default function CertificatePage() {
  const [data, setData] = useState<ProgressCertificateData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) {
          window.location.href = "/login";
          return;
        }

        const response = await fetch(`${API_URL}/users/progress`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });

        const payload = await response.json().catch(() => ({}));

        if (response.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          window.location.href = "/login";
          return;
        }

        if (!response.ok) {
          throw new Error(payload.message || "Failed to load certificate.");
        }

        setData(payload);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
          <p className="mt-4 font-semibold text-slate-600 dark:text-slate-300">
            Loading certificate...
          </p>
        </div>
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 dark:bg-slate-950">
        <div className="max-w-md rounded-2xl border border-red-200 bg-white p-8 text-center shadow-lg dark:border-red-900 dark:bg-slate-900">
          <p className="text-lg font-bold text-red-600 dark:text-red-400">
            Unable to load certificate
          </p>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            {error || "Please login and try again."}
          </p>
          <Link
            href="/dashboard"
            className="mt-5 inline-block rounded-full bg-blue-600 px-6 py-2.5 text-sm font-bold text-white"
          >
            Back to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  const learnerName = data.userName?.trim() || "English Janala Learner";
  const issuedDate = data.certificateIssuedAt
    ? new Date(data.certificateIssuedAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : new Date().toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/40 to-indigo-50/50 text-slate-900 transition-colors duration-300 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 dark:text-white print:min-h-0 print:bg-white print:p-0">
      {/* NAVBAR (hidden when printing) */}
      <header className="border-b border-slate-100 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 print:hidden">
        <nav className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-5 py-3 md:px-10">
          <Link href="/dashboard" className="shrink-0">
            <Image
              src="/images/logo.png"
              alt="English Janala"
              width={550}
              height={183}
              priority
              className="h-auto w-[190px] sm:w-[250px] lg:w-[300px]"
            />
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/dashboard"
              className="rounded-xl border-2 border-blue-600 px-4 py-2 text-sm font-bold text-blue-600 transition hover:bg-blue-50 dark:border-blue-400 dark:text-blue-400 dark:hover:bg-slate-800"
            >
              ← Dashboard
            </Link>

            {data.certificateEligible && (
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-full bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700"
              >
                🖨️ Download PDF / Print
              </button>
            )}

            <ThemeToggle />
          </div>
        </nav>
      </header>

      <section className="mx-auto max-w-[1050px] px-5 py-8 md:py-12 print:max-w-none print:p-0">
        {/* STATE 1: ELIGIBLE — FULL PRINTABLE CERTIFICATE */}
        {data.certificateEligible && (
          <>
            <div className="relative mx-auto overflow-hidden rounded-3xl border-[10px] border-double border-amber-500/80 bg-white p-8 text-[#10234d] shadow-2xl sm:p-12 md:p-14 print:rounded-none print:border-[8px] print:shadow-none">
              {/* Subtle decorative corners */}
              <div className="pointer-events-none absolute left-4 top-4 h-12 w-12 rounded-tl-xl border-l-4 border-t-4 border-blue-600/40" />
              <div className="pointer-events-none absolute right-4 top-4 h-12 w-12 rounded-tr-xl border-r-4 border-t-4 border-blue-600/40" />
              <div className="pointer-events-none absolute bottom-4 left-4 h-12 w-12 rounded-bl-xl border-b-4 border-l-4 border-blue-600/40" />
              <div className="pointer-events-none absolute bottom-4 right-4 h-12 w-12 rounded-br-xl border-b-4 border-r-4 border-blue-600/40" />

              {/* Soft background radial glow */}
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(59,130,246,0.06),_transparent_60%)]" />

              <div className="relative text-center">
                {/* Brand Logo */}
                <div className="mx-auto mb-5 flex justify-center">
                  <Image
                    src="/images/logo.png"
                    alt="English Janala"
                    width={550}
                    height={183}
                    className="h-auto w-[220px] sm:w-[270px]"
                  />
                </div>

                <p className="text-xs font-extrabold uppercase tracking-[0.28em] text-amber-600 sm:text-sm">
                  Certificate of Completion
                </p>

                <h1 className="mt-4 font-serif text-3xl font-extrabold tracking-tight text-[#10234d] sm:text-5xl">
                  Certificate of Achievement
                </h1>

                <p className="mt-6 text-sm font-medium text-slate-600 sm:text-base">
                  This is proudly presented to
                </p>

                <div className="mx-auto mt-3 max-w-2xl border-b-2 border-amber-400/80 pb-3">
                  <h2 className="font-serif text-3xl font-extrabold text-blue-700 sm:text-5xl">
                    {learnerName}
                  </h2>
                </div>

                <p className="mx-auto mt-6 max-w-2xl text-sm leading-relaxed text-slate-700 sm:text-base">
                  for successfully completing the{" "}
                  <span className="font-extrabold text-[#10234d]">
                    English Janala 1,000-Word Vocabulary Mastery Program
                  </span>{" "}
                  comprising all 10 structured lessons, daily AI-assisted story
                  and writing exercises, and 10 final assessment quizzes with an
                  overall score of{" "}
                  <span className="font-extrabold text-emerald-700">
                    {data.overallScore}%
                  </span>
                  .
                </p>

                {/* Highlights Row */}
                <div className="mx-auto mt-8 grid max-w-xl grid-cols-3 gap-4 rounded-2xl border border-blue-100 bg-blue-50/60 p-4">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Lessons
                    </p>
                    <p className="mt-1 text-lg font-extrabold text-[#10234d] sm:text-xl">
                      10 / 10
                    </p>
                  </div>
                  <div className="border-x border-blue-200/70">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Overall Score
                    </p>
                    <p className="mt-1 text-lg font-extrabold text-emerald-700 sm:text-xl">
                      {data.overallScore}%
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Total Marks
                    </p>
                    <p className="mt-1 text-lg font-extrabold text-[#10234d] sm:text-xl">
                      {data.totalObtainedMarks}/{data.totalFullMarks}
                    </p>
                  </div>
                </div>

                {/* Footer Signature / Date / Seal / ID */}
                <div className="mt-10 grid grid-cols-1 items-end gap-6 sm:grid-cols-3">
                  <div className="text-center sm:text-left">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Date Issued
                    </p>
                    <p className="mt-1 font-bold text-[#10234d]">
                      {issuedDate}
                    </p>
                  </div>

                  <div className="flex flex-col items-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-amber-400 bg-amber-50 text-3xl shadow-inner">
                      🏅
                    </div>
                    <p className="mt-2 font-mono text-[11px] font-bold text-slate-600">
                      ID: {data.certificateId || "EJ-CERT-VERIFIED"}
                    </p>
                  </div>

                  <div className="text-center sm:text-right">
                    <div className="inline-block border-t-2 border-slate-400 pt-1">
                      <p className="font-serif text-base font-bold text-[#10234d]">
                        English Janala
                      </p>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Authorized Platform
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap justify-center gap-3 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-full bg-blue-600 px-8 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-blue-700"
              >
                🖨️ Download PDF / Print Certificate
              </button>
              <Link
                href="/dashboard"
                className="rounded-full border-2 border-blue-600 px-7 py-3.5 text-sm font-bold text-blue-600 transition hover:bg-blue-50 dark:border-blue-400 dark:text-blue-400 dark:hover:bg-slate-800"
              >
                Back to Dashboard
              </Link>
            </div>
          </>
        )}

        {/* STATE 2: COURSE COMPLETED BUT SCORE < 70% — ENCOURAGING MESSAGE */}
        {!data.certificateEligible && data.courseCompleted && (
          <div className="mx-auto max-w-2xl rounded-3xl border border-pink-200 bg-white p-8 shadow-xl dark:border-pink-900/60 dark:bg-slate-900 sm:p-10">
            <div className="text-center">
              <p className="text-sm font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Course Completed!
              </p>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                You have completed all 10 Lessons and all 10 Quizzes.
              </p>

              <p className="mt-5 text-5xl font-extrabold text-[#10234d] dark:text-white">
                {data.overallScore}%
              </p>
              <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                Your Overall Score ({data.totalObtainedMarks}/
                {data.totalFullMarks}) • Minimum 70% required for certificate
              </p>
            </div>

            <div className="mt-8 rounded-2xl border border-slate-100 bg-slate-50 p-6 dark:border-slate-800 dark:bg-slate-800/60">
              <h2 className="text-lg font-extrabold text-[#10234d] dark:text-white">
                A Message for You
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                <p>Dear {learnerName},</p>
                <p>
                  Don&apos;t be disappointed by your score. Completing this
                  journey is already a meaningful achievement.
                </p>
                <p>
                  A certificate is not the greatest achievement in life. The
                  real achievement is learning something properly, gaining
                  confidence, and using that knowledge to make a difference in
                  your everyday life.
                </p>
                <p>
                  You can always begin again. Review what you have learned,
                  strengthen your skills, and come back even more confident.
                </p>
                <p className="font-extrabold text-[#10234d] dark:text-white">
                  Keep learning. Keep growing. Your journey is bigger than a
                  score! ❤️
                </p>
              </div>
            </div>

            <div className="mt-6 rounded-2xl border border-blue-100 bg-blue-50/70 p-5 dark:border-blue-900/50 dark:bg-blue-950/30">
              <h3 className="text-sm font-extrabold text-[#10234d] dark:text-white">
                Your Next Step
              </h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                You can review completed lessons anytime, or register with a new
                email address to start the course fresh from Lesson 1.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Link
                  href="/register"
                  className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700"
                >
                  Start Fresh (New Email) →
                </Link>
                <Link
                  href="/lessons"
                  className="rounded-xl border border-blue-600 px-5 py-2.5 text-sm font-bold text-blue-600 transition hover:bg-blue-50 dark:border-blue-400 dark:text-blue-400 dark:hover:bg-slate-800"
                >
                  Review Lessons
                </Link>
                <span className="rounded-full bg-orange-100 px-3.5 py-1.5 text-xs font-bold text-orange-700 dark:bg-orange-950 dark:text-orange-300">
                  Certificate requires ≥70% overall score
                </span>
              </div>
            </div>
          </div>
        )}

        {/* STATE 3: STILL LOCKED */}
        {!data.certificateEligible && !data.courseCompleted && (
          <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-lg dark:border-slate-800 dark:bg-slate-900 sm:p-10">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-3xl dark:bg-slate-800">
              🔒
            </div>
            <h1 className="text-2xl font-extrabold text-[#10234d] dark:text-white">
              Certificate Locked
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Complete all 10 lesson quizzes to unlock your certificate section.
            </p>

            <div className="mt-6 space-y-3 text-left">
              <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3.5 text-sm dark:bg-slate-800">
                <span className="font-semibold">
                  {data.completedQuizCount === 10 ? "✅" : "○"} Complete 10 Lesson Quizzes
                </span>
                <span className="font-bold text-blue-600 dark:text-blue-400">
                  {data.completedQuizCount}/10
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3.5 text-sm dark:bg-slate-800">
                <span className="font-semibold">
                  {data.overallScore >= 70 ? "✅" : "○"} Overall Score ≥ 70%
                </span>
                <span className="font-bold text-purple-600 dark:text-purple-400">
                  {data.overallScore}%
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3.5 text-sm dark:bg-slate-800">
                <span className="font-semibold">
                  {data.hasPaid ? "✅" : "○"} Course Payment (Lessons 6–10)
                </span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  {data.hasPaid ? "Paid" : "Pending"}
                </span>
              </div>
            </div>

            <Link
              href="/dashboard"
              className="mt-7 inline-block rounded-full bg-blue-600 px-7 py-3 text-sm font-bold text-white transition hover:bg-blue-700"
            >
              Continue Learning on Dashboard →
            </Link>
          </div>
        )}
      </section>
    </main>
  );
}
