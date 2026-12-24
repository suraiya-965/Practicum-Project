"use client";

import { useCallback, useEffect, useState } from "react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

interface CertificateCandidate {
  userId: string;
  name: string;
  email: string;
  isSuspended: boolean;
  completedLessonsCount: number;
  completedQuizCount: number;
  totalObtainedMarks: number;
  totalFullMarks: number;
  overallScore: number;
  isScoreEligible: boolean;
  hasPaid: boolean;
  paymentVerificationStatus: string;
  transactionId: string | null;
  certificateEligible: boolean;
  certificateStatus: "pending" | "issued" | "revoked";
  certificateId: string | null;
  certificateIssuedAt: string | null;
}

interface CertificateSummary {
  completedCourseCount: number;
  scoreEligibleCount: number;
  below70Count: number;
  issuedCount: number;
  revokedCount: number;
}

export default function AdminCertificatesPage() {
  const [summary, setSummary] = useState<CertificateSummary | null>(null);
  const [items, setItems] = useState<CertificateCandidate[]>([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  const loadCertificates = useCallback(async () => {
    try {
      const token = localStorage.getItem("adminToken");
      if (!token) return;

      const res = await fetch(`${API_URL}/admin/certificates`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to load certificate records.");
      }

      setSummary(data.summary);
      setItems(data.certificates || []);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(loadCertificates);
  }, [loadCertificates]);

  const updateStatus = async (
    userId: string,
    status: "issued" | "revoked" | "pending"
  ) => {
    setBusyUserId(userId);
    setError("");
    setMessage("");

    try {
      const token = localStorage.getItem("adminToken");
      const res = await fetch(`${API_URL}/admin/certificates/${userId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to update certificate status.");
      }

      setMessage(data.message);
      await loadCertificates();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusyUserId(null);
    }
  };

  const filtered = items.filter((item) => {
    if (filter === "eligible") return item.isScoreEligible;
    if (filter === "below70") return !item.isScoreEligible;
    if (filter === "issued")
      return item.certificateEligible && item.certificateStatus === "issued";
    if (filter === "revoked") return item.certificateStatus === "revoked";
    return true;
  });

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="rounded-3xl border border-amber-200 bg-gradient-to-r from-amber-50 via-white to-emerald-50 p-6 dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800">
        <h1 className="text-2xl font-extrabold text-[#10234d] dark:text-white">
          Certificate Management
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Review students who completed all 10 lessons and 10 quizzes, check ≥70%
          aggregate score &amp; payment verification, and issue or revoke certificates.
        </p>
      </div>

      {/* SUMMARY */}
      {summary && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          <div className="rounded-2xl border border-blue-100 bg-blue-50/80 p-4 dark:border-blue-900/60 dark:bg-slate-900">
            <p className="text-xs font-bold text-slate-500">10/10 Completed</p>
            <p className="mt-1 text-2xl font-extrabold">{summary.completedCourseCount}</p>
          </div>
          <div className="rounded-2xl border border-emerald-100 bg-emerald-50/80 p-4 dark:border-emerald-900/60 dark:bg-slate-900">
            <p className="text-xs font-bold text-slate-500">Score ≥ 70%</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-700 dark:text-emerald-400">
              {summary.scoreEligibleCount}
            </p>
          </div>
          <div className="rounded-2xl border border-orange-100 bg-orange-50/80 p-4 dark:border-orange-900/60 dark:bg-slate-900">
            <p className="text-xs font-bold text-slate-500">Below 70%</p>
            <p className="mt-1 text-2xl font-extrabold text-orange-600 dark:text-orange-400">
              {summary.below70Count}
            </p>
          </div>
          <div className="rounded-2xl border border-purple-100 bg-purple-50/80 p-4 dark:border-purple-900/60 dark:bg-slate-900">
            <p className="text-xs font-bold text-slate-500">Issued</p>
            <p className="mt-1 text-2xl font-extrabold text-purple-700 dark:text-purple-400">
              {summary.issuedCount}
            </p>
          </div>
          <div className="rounded-2xl border border-red-100 bg-red-50/80 p-4 dark:border-red-900/60 dark:bg-slate-900">
            <p className="text-xs font-bold text-slate-500">Revoked</p>
            <p className="mt-1 text-2xl font-extrabold text-red-600 dark:text-red-400">
              {summary.revokedCount}
            </p>
          </div>
        </div>
      )}

      {/* FILTER TABS */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: "all", label: `All Completed (${items.length})` },
          { key: "eligible", label: "Eligible (≥70%)" },
          { key: "below70", label: "Below 70%" },
          { key: "issued", label: "Issued" },
          { key: "revoked", label: "Revoked" },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setFilter(t.key)}
            className={`rounded-full px-4 py-2 text-xs font-bold transition ${
              filter === t.key
                ? "bg-blue-600 text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            }`}
          >
            {t.label}
          </button>
        ))}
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

      {/* TABLE */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {loading ? (
          <div className="p-10 text-center text-sm font-semibold text-slate-500">
            Loading certificate candidates...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No students have completed all 10 lessons &amp; quizzes for this filter yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3.5">Student</th>
                  <th className="px-4 py-3.5">Aggregate Score</th>
                  <th className="px-4 py-3.5">Eligibility (≥70%)</th>
                  <th className="px-4 py-3.5">Payment</th>
                  <th className="px-4 py-3.5">Certificate</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((c) => (
                  <tr
                    key={c.userId}
                    className="hover:bg-blue-50/30 dark:hover:bg-slate-800/30"
                  >
                    <td className="px-4 py-3.5">
                      <p className="font-extrabold text-[#10234d] dark:text-white">
                        {c.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {c.email}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-extrabold text-[#10234d] dark:text-white">
                        {c.overallScore}%
                      </p>
                      <p className="text-xs text-slate-500">
                        {c.totalObtainedMarks}/{c.totalFullMarks} marks •{" "}
                        {c.completedQuizCount}/10 quizzes
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          c.isScoreEligible
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                            : "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300"
                        }`}
                      >
                        {c.isScoreEligible ? "Eligible ✓" : "Below 70%"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold capitalize ${
                          c.hasPaid
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                            : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                        }`}
                      >
                        {c.paymentVerificationStatus}
                      </span>
                      {c.transactionId && (
                        <p className="mt-1 font-mono text-[10px] text-slate-400">
                          {c.transactionId}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold capitalize ${
                          c.certificateStatus === "revoked"
                            ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"
                            : c.certificateEligible &&
                                c.certificateStatus === "issued"
                              ? "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300"
                              : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        }`}
                      >
                        {c.certificateStatus}
                      </span>
                      {c.certificateId && (
                        <p className="mt-1 font-mono text-[10px] text-slate-500">
                          {c.certificateId}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex justify-end gap-1.5">
                        {c.isScoreEligible &&
                          c.hasPaid &&
                          c.certificateStatus !== "issued" && (
                            <button
                              type="button"
                              disabled={busyUserId === c.userId}
                              onClick={() => updateStatus(c.userId, "issued")}
                              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                            >
                              Issue
                            </button>
                          )}
                        {c.certificateStatus !== "revoked" && (
                          <button
                            type="button"
                            disabled={busyUserId === c.userId}
                            onClick={() => updateStatus(c.userId, "revoked")}
                            className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-100 disabled:opacity-50 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                          >
                            Revoke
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
    </div>
  );
}
