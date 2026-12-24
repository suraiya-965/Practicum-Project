"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import ThemeToggle from "@/components/theme-toggle";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

type PaymentMethod = "bkash" | "nagad" | "card";

interface PaymentRecord {
  transactionId: string;
  amount: number;
  currency: string;
  method: PaymentMethod;
  accountLast4: string;
  status: string;
  paidAt: string;
}

interface PaymentStatusResponse {
  success: boolean;
  hasPaid: boolean;
  price: number;
  currency: string;
  lesson5Completed: boolean;
  lesson6Unlocked: boolean;
  payment: PaymentRecord | null;
}

const methodLabels: Record<PaymentMethod, { name: string; color: string }> = {
  bkash: { name: "bKash", color: "bg-pink-600" },
  nagad: { name: "Nagad", color: "bg-orange-500" },
  card: { name: "Card", color: "bg-blue-600" },
};

const includedFeatures = [
  "Unlock Lessons 6–10 (500 advanced vocabulary words)",
  "Full AI Story Reading & Bangla translations for Days 1–10",
  "AI Writing Evaluation with grammar & vocabulary feedback",
  "Final 20-question quizzes for Lessons 6–10",
  "Course completion certificate eligibility (≥70% overall score)",
];

export default function PaymentPage() {
  const [statusData, setStatusData] = useState<PaymentStatusResponse | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");

  const [method, setMethod] = useState<PaymentMethod>("bkash");
  const [accountNumber, setAccountNumber] = useState("");
  const [pinOrCvc, setPinOrCvc] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cardHolder, setCardHolder] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    const loadPaymentStatus = async () => {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          window.location.href = "/login";
          return;
        }

        const response = await fetch(`${API_URL}/payment/status`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Failed to load payment details.");
        }

        setStatusData(data);
      } catch (err) {
        setFetchError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    };

    loadPaymentStatus();
  }, []);

  const handleMethodChange = (nextMethod: PaymentMethod) => {
    setMethod(nextMethod);
    setAccountNumber("");
    setPinOrCvc("");
    setExpiry("");
    setCardHolder("");
    setFormError("");
  };

  const handleCheckout = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError("");
    setSuccessMessage("");

    const token = localStorage.getItem("token");
    if (!token) {
      window.location.href = "/login";
      return;
    }

    setSubmitting(true);

    try {
      // Short simulated gateway delay for realistic demo experience
      await new Promise((resolve) => setTimeout(resolve, 900));

      const response = await fetch(`${API_URL}/payment/checkout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          method,
          accountNumber: accountNumber.replace(/\s|-/g, ""),
          pinOrCvc,
          expiry,
          cardHolder,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Payment failed. Please try again.");
      }

      setStatusData((prev) => ({
        success: true,
        hasPaid: true,
        price: data.payment?.amount ?? prev?.price ?? 499,
        currency: data.payment?.currency ?? prev?.currency ?? "BDT",
        lesson5Completed: Boolean(data.lesson5Completed),
        lesson6Unlocked: Boolean(data.lesson6Unlocked),
        payment: data.payment,
      }));

      setSuccessMessage(data.message || "Payment completed successfully!");
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Unable to complete payment."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const price = statusData?.price ?? 499;
  const payment = statusData?.payment;

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-white via-blue-50/40 to-indigo-50/60 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
          <p className="mt-4 font-semibold text-slate-600 dark:text-slate-300">
            Loading checkout...
          </p>
        </div>
      </main>
    );
  }

  if (fetchError || !statusData) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-white px-5 dark:bg-slate-950">
        <div className="max-w-md rounded-2xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-900 dark:bg-red-950/30">
          <p className="text-lg font-bold text-red-600 dark:text-red-400">
            Unable to load payment page
          </p>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            {fetchError || "Please log in and try again."}
          </p>
          <Link
            href="/lessons"
            className="mt-5 inline-block rounded-full bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
          >
            Back to Lessons
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-white via-blue-50/40 to-indigo-50/60 text-slate-900 transition-colors duration-300 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 dark:text-white">
      {/* NAVBAR */}
      <header className="border-b border-slate-100 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <nav className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-5 py-3 md:px-10 lg:px-14">
          <Link href="/dashboard" className="shrink-0">
            <Image
              src="/images/logo.png"
              alt="English Janala"
              width={550}
              height={183}
              priority
              className="h-auto w-[190px] sm:w-[250px] lg:w-[310px]"
            />
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/lessons"
              className="rounded-xl border-2 border-blue-600 px-4 py-2 text-sm font-bold text-blue-600 transition hover:bg-blue-50 dark:border-blue-400 dark:text-blue-400 dark:hover:bg-slate-800"
            >
              ← Lessons
            </Link>
            <ThemeToggle />
          </div>
        </nav>
      </header>

      <section className="mx-auto max-w-[1150px] px-5 py-8 md:px-10 md:py-12">
        {/* DEMO MODE BADGE */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-3.5 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
              🧪 Demo Payment Gateway — No real money is charged
            </span>
            <h1 className="mt-3 text-3xl font-extrabold text-[#10234d] dark:text-white">
              {statusData.hasPaid
                ? "Payment Completed"
                : "Unlock Lessons 6–10"}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 sm:text-base">
              {statusData.hasPaid
                ? "Your premium course access is active."
                : "Complete a one-time payment to continue your journey through Lesson 10."}
            </p>
          </div>
        </div>

        {/* ALREADY PAID / RECEIPT VIEW */}
        {statusData.hasPaid ? (
          <div className="rounded-3xl border border-emerald-200 bg-white p-6 shadow-lg dark:border-emerald-900/70 dark:bg-slate-900 sm:p-10">
            <div className="mb-6 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-3xl dark:bg-emerald-950">
                ✅
              </div>
              <h2 className="text-2xl font-extrabold text-[#10234d] dark:text-white">
                {successMessage || "Thank you! Your payment is verified."}
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                {statusData.lesson6Unlocked
                  ? "Lesson 6 is unlocked! Complete each lesson's 10 days and quiz to unlock Lessons 7–10 one by one."
                  : "Finish all 10 days and the final quiz of Lesson 5 to automatically unlock Lesson 6."}
              </p>
            </div>

            {payment && (
              <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-800/60">
                <h3 className="mb-4 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Payment Receipt
                </h3>
                <dl className="space-y-3 text-sm">
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500 dark:text-slate-400">
                      Transaction ID
                    </dt>
                    <dd className="font-mono font-bold text-[#10234d] dark:text-white">
                      {payment.transactionId}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500 dark:text-slate-400">
                      Method
                    </dt>
                    <dd className="font-bold text-[#10234d] dark:text-white">
                      {methodLabels[payment.method]?.name || payment.method}{" "}
                      {payment.accountLast4
                        ? `(•••• ${payment.accountLast4})`
                        : ""}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500 dark:text-slate-400">
                      Amount Paid
                    </dt>
                    <dd className="font-extrabold text-emerald-700 dark:text-emerald-400">
                      ৳{payment.amount} {payment.currency}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500 dark:text-slate-400">
                      Status
                    </dt>
                    <dd className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold capitalize text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                      {payment.status}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500 dark:text-slate-400">Date</dt>
                    <dd className="font-medium text-slate-700 dark:text-slate-200">
                      {new Date(payment.paidAt).toLocaleString()}
                    </dd>
                  </div>
                </dl>
              </div>
            )}

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                href="/lessons"
                className="rounded-xl bg-blue-600 px-7 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700"
              >
                {statusData.lesson6Unlocked
                  ? "Go to Lesson 6 →"
                  : "Continue Lesson 5 →"}
              </Link>
              <Link
                href="/quizzes"
                className="rounded-xl border-2 border-blue-600 px-7 py-3.5 text-sm font-bold text-blue-600 transition hover:bg-blue-50 dark:border-blue-400 dark:text-blue-400 dark:hover:bg-slate-800"
              >
                View Quizzes
              </Link>
            </div>
          </div>
        ) : (
          /* CHECKOUT GRID */
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
            {/* LEFT: ORDER SUMMARY */}
            <div className="rounded-3xl border border-blue-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-blue-50 px-3.5 py-1.5 text-xs font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                👑 One-Time Course Unlock
              </div>

              <h2 className="text-xl font-extrabold text-[#10234d] dark:text-white">
                English Janala — Full Access
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Lessons 1–5 are free. Unlock Lessons 6–10 permanently.
              </p>

              <div className="my-6 rounded-2xl bg-gradient-to-r from-blue-50 to-indigo-50 p-5 dark:from-slate-800 dark:to-slate-800/80">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Total Payable
                </p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-4xl font-extrabold text-[#10234d] dark:text-white">
                    ৳{price}
                  </span>
                  <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                    BDT • One-time
                  </span>
                </div>
              </div>

              <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                What&apos;s Included
              </h3>
              <ul className="space-y-3 text-sm text-slate-700 dark:text-slate-200">
                {includedFeatures.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                      ✓
                    </span>
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              {/* Lesson 5 status callout */}
              <div
                className={`mt-6 rounded-2xl border p-4 text-xs font-semibold ${
                  statusData.lesson5Completed
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
                    : "border-blue-100 bg-blue-50 text-blue-800 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-300"
                }`}
              >
                {statusData.lesson5Completed
                  ? "✓ Lesson 5 quiz completed! Lesson 6 will unlock immediately after payment."
                  : "Note: After payment, Lesson 6 unlocks as soon as you finish Lesson 5 (all 10 days + quiz). Lessons 7–10 continue unlocking one by one."}
              </div>
            </div>

            {/* RIGHT: PAYMENT FORM */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-lg dark:border-slate-800 dark:bg-slate-900 sm:p-8">
              <h2 className="text-xl font-extrabold text-[#10234d] dark:text-white">
                Select Payment Method
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Use any valid format test number/card &amp; demo PIN. Nothing real is charged.
              </p>

              {/* Method Tabs */}
              <div className="mt-5 grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleMethodChange("bkash")}
                  className={`rounded-2xl border-2 p-3 text-center text-sm font-extrabold transition ${
                    method === "bkash"
                      ? "border-pink-500 bg-pink-50 text-pink-700 shadow-sm dark:border-pink-500 dark:bg-pink-950/40 dark:text-pink-300"
                      : "border-slate-200 bg-white text-slate-600 hover:border-pink-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  }`}
                >
                  bKash
                </button>

                <button
                  type="button"
                  onClick={() => handleMethodChange("nagad")}
                  className={`rounded-2xl border-2 p-3 text-center text-sm font-extrabold transition ${
                    method === "nagad"
                      ? "border-orange-500 bg-orange-50 text-orange-700 shadow-sm dark:border-orange-500 dark:bg-orange-950/40 dark:text-orange-300"
                      : "border-slate-200 bg-white text-slate-600 hover:border-orange-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  }`}
                >
                  Nagad
                </button>

                <button
                  type="button"
                  onClick={() => handleMethodChange("card")}
                  className={`rounded-2xl border-2 p-3 text-center text-sm font-extrabold transition ${
                    method === "card"
                      ? "border-blue-600 bg-blue-50 text-blue-700 shadow-sm dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-300"
                      : "border-slate-200 bg-white text-slate-600 hover:border-blue-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  }`}
                >
                  💳 Card
                </button>
              </div>

              <form onSubmit={handleCheckout} className="mt-6 space-y-4">
                {(method === "bkash" || method === "nagad") && (
                  <>
                    <div>
                      <label
                        htmlFor="mobileNumber"
                        className="mb-1.5 block text-sm font-bold text-[#10234d] dark:text-white"
                      >
                        {method === "bkash" ? "bKash" : "Nagad"} Account Number
                      </label>
                      <input
                        id="mobileNumber"
                        type="tel"
                        required
                        maxLength={11}
                        value={accountNumber}
                        onChange={(e) => setAccountNumber(e.target.value)}
                        placeholder="01712345678"
                        className="w-full rounded-xl border-2 border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="pin"
                        className="mb-1.5 block text-sm font-bold text-[#10234d] dark:text-white"
                      >
                        Demo PIN (4–6 digits)
                      </label>
                      <input
                        id="pin"
                        type="password"
                        required
                        maxLength={6}
                        value={pinOrCvc}
                        onChange={(e) => setPinOrCvc(e.target.value)}
                        placeholder="1234"
                        className="w-full rounded-xl border-2 border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      />
                    </div>
                  </>
                )}

                {method === "card" && (
                  <>
                    <div>
                      <label
                        htmlFor="cardHolder"
                        className="mb-1.5 block text-sm font-bold text-[#10234d] dark:text-white"
                      >
                        Cardholder Name
                      </label>
                      <input
                        id="cardHolder"
                        type="text"
                        required
                        value={cardHolder}
                        onChange={(e) => setCardHolder(e.target.value)}
                        placeholder="e.g. Suraiya Rahman"
                        className="w-full rounded-xl border-2 border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="cardNumber"
                        className="mb-1.5 block text-sm font-bold text-[#10234d] dark:text-white"
                      >
                        Card Number (16 digits)
                      </label>
                      <input
                        id="cardNumber"
                        type="text"
                        required
                        maxLength={19}
                        value={accountNumber}
                        onChange={(e) => setAccountNumber(e.target.value)}
                        placeholder="4242 4242 4242 4242"
                        className="w-full rounded-xl border-2 border-slate-200 bg-white px-4 py-3 font-mono text-sm outline-none transition focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="expiry"
                          className="mb-1.5 block text-sm font-bold text-[#10234d] dark:text-white"
                        >
                          Expiry (MM/YY)
                        </label>
                        <input
                          id="expiry"
                          type="text"
                          required
                          maxLength={5}
                          value={expiry}
                          onChange={(e) => setExpiry(e.target.value)}
                          placeholder="12/28"
                          className="w-full rounded-xl border-2 border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="cvc"
                          className="mb-1.5 block text-sm font-bold text-[#10234d] dark:text-white"
                        >
                          CVC
                        </label>
                        <input
                          id="cvc"
                          type="password"
                          required
                          maxLength={4}
                          value={pinOrCvc}
                          onChange={(e) => setPinOrCvc(e.target.value)}
                          placeholder="123"
                          className="w-full rounded-xl border-2 border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                      </div>
                    </div>
                  </>
                )}

                {formError && (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                    {formError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className={`mt-2 w-full rounded-2xl py-4 text-base font-bold text-white shadow-md transition disabled:cursor-not-allowed disabled:opacity-60 ${
                    method === "bkash"
                      ? "bg-pink-600 hover:bg-pink-700"
                      : method === "nagad"
                        ? "bg-orange-500 hover:bg-orange-600"
                        : "bg-blue-600 hover:bg-blue-700"
                  }`}
                >
                  {submitting
                    ? "Processing Payment..."
                    : `Pay ৳${price} with ${methodLabels[method].name}`}
                </button>

                <p className="text-center text-[11px] text-slate-400 dark:text-slate-500">
                  Simulated checkout for English Janala practicum. Only the last 4 digits and a generated transaction ID are saved.
                </p>
              </form>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

