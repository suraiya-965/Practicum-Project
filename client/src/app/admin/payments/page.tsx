"use client";

import { useCallback, useEffect, useState } from "react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

interface PaymentItem {
  _id: string;
  transactionId: string;
  amount: number;
  currency: string;
  method: "bkash" | "nagad" | "card";
  accountLast4: string;
  status: string;
  verificationStatus: "pending" | "verified" | "rejected";
  paidAt: string;
  user?: {
    _id: string;
    name: string;
    email: string;
    isSuspended?: boolean;
  };
}

interface PaymentSummary {
  totalCount: number;
  verifiedCount: number;
  pendingCount: number;
  rejectedCount: number;
  totalRevenue: number;
  currency: string;
}

export default function AdminPaymentsPage() {
  const [summary, setSummary] = useState<PaymentSummary | null>(null);
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [statusFilter, setStatusFilter] = useState("all");
  const [methodFilter, setMethodFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadPayments = useCallback(async () => {
    try {
      const token = localStorage.getItem("adminToken");
      if (!token) return;

      const res = await fetch(`${API_URL}/admin/payments`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to load payments.");
      }

      setSummary(data.summary);
      setPayments(data.payments || []);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(loadPayments);
  }, [loadPayments]);

  const handleVerify = async (
    paymentId: string,
    verificationStatus: "verified" | "pending" | "rejected"
  ) => {
    setBusyId(paymentId);
    setError("");
    setMessage("");

    try {
      const token = localStorage.getItem("adminToken");
      const res = await fetch(`${API_URL}/admin/payments/${paymentId}/verify`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ verificationStatus }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to update payment.");
      }

      setMessage(data.message);
      await loadPayments();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusyId(null);
    }
  };

  const filtered = payments.filter((p) => {
    if (statusFilter !== "all" && p.verificationStatus !== statusFilter) {
      return false;
    }
    if (methodFilter !== "all" && p.method !== methodFilter) {
      return false;
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const matchTx = p.transactionId.toLowerCase().includes(q);
      const matchName = (p.user?.name || "").toLowerCase().includes(q);
      const matchEmail = (p.user?.email || "").toLowerCase().includes(q);
      if (!matchTx && !matchName && !matchEmail) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="rounded-3xl border border-pink-100 bg-gradient-to-r from-pink-50 via-white to-blue-50 p-6 dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800">
        <h1 className="text-2xl font-extrabold text-[#10234d] dark:text-white">
          Payment Management
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Review student transactions (bKash, Nagad, Card) and verify or reject
          course unlocks for Lessons 6–10.
        </p>
      </div>

      {/* SUMMARY CARDS */}
      {summary && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-emerald-100 bg-emerald-50/80 p-5 dark:border-emerald-900/60 dark:bg-slate-900">
            <p className="text-xs font-bold text-slate-500">Total Revenue</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-700 dark:text-emerald-400">
              ৳{summary.totalRevenue}
            </p>
          </div>
          <div className="rounded-2xl border border-blue-100 bg-blue-50/80 p-5 dark:border-blue-900/60 dark:bg-slate-900">
            <p className="text-xs font-bold text-slate-500">Verified</p>
            <p className="mt-1 text-2xl font-extrabold text-[#10234d] dark:text-white">
              {summary.verifiedCount}
            </p>
          </div>
          <div className="rounded-2xl border border-amber-100 bg-amber-50/80 p-5 dark:border-amber-900/60 dark:bg-slate-900">
            <p className="text-xs font-bold text-slate-500">Pending</p>
            <p className="mt-1 text-2xl font-extrabold text-amber-700 dark:text-amber-400">
              {summary.pendingCount}
            </p>
          </div>
          <div className="rounded-2xl border border-red-100 bg-red-50/80 p-5 dark:border-red-900/60 dark:bg-slate-900">
            <p className="text-xs font-bold text-slate-500">Rejected</p>
            <p className="mt-1 text-2xl font-extrabold text-red-600 dark:text-red-400">
              {summary.rejectedCount}
            </p>
          </div>
        </div>
      )}

      {/* FILTERS */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search Transaction ID, student name or email..."
          className="w-full rounded-xl border-2 border-slate-200 bg-white px-4 py-2 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white sm:w-80"
        />

        <div className="flex flex-wrap gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by verification status"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="all">All Status</option>
            <option value="verified">Verified</option>
            <option value="pending">Pending</option>
            <option value="rejected">Rejected</option>
          </select>

          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            aria-label="Filter by payment method"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="all">All Methods</option>
            <option value="bkash">bKash</option>
            <option value="nagad">Nagad</option>
            <option value="card">Card</option>
          </select>
        </div>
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
            Loading payments...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No payment transactions found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3.5">Transaction</th>
                  <th className="px-4 py-3.5">Student</th>
                  <th className="px-4 py-3.5">Method</th>
                  <th className="px-4 py-3.5">Amount</th>
                  <th className="px-4 py-3.5">Verification</th>
                  <th className="px-4 py-3.5 text-right">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((p) => (
                  <tr
                    key={p._id}
                    className="hover:bg-blue-50/30 dark:hover:bg-slate-800/30"
                  >
                    <td className="px-4 py-3.5">
                      <p className="font-mono text-xs font-bold text-[#10234d] dark:text-white">
                        {p.transactionId}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {new Date(p.paidAt).toLocaleString()}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-[#10234d] dark:text-white">
                        {p.user?.name || "Unknown"}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {p.user?.email || ""}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-bold uppercase">
                      {p.method}{" "}
                      {p.accountLast4 ? `(•••• ${p.accountLast4})` : ""}
                    </td>
                    <td className="px-4 py-3.5 font-extrabold text-emerald-700 dark:text-emerald-400">
                      ৳{p.amount} {p.currency}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold capitalize ${
                          p.verificationStatus === "verified"
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                            : p.verificationStatus === "pending"
                              ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                              : "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"
                        }`}
                      >
                        {p.verificationStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex justify-end gap-1.5">
                        {p.verificationStatus !== "verified" && (
                          <button
                            type="button"
                            disabled={busyId === p._id}
                            onClick={() => handleVerify(p._id, "verified")}
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                          >
                            Verify
                          </button>
                        )}
                        {p.verificationStatus !== "pending" && (
                          <button
                            type="button"
                            disabled={busyId === p._id}
                            onClick={() => handleVerify(p._id, "pending")}
                            className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-50 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                          >
                            Pending
                          </button>
                        )}
                        {p.verificationStatus !== "rejected" && (
                          <button
                            type="button"
                            disabled={busyId === p._id}
                            onClick={() => handleVerify(p._id, "rejected")}
                            className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-100 disabled:opacity-50 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                          >
                            Reject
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
