"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import ThemeToggle from "@/components/theme-toggle";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

interface UserInfo {
  _id?: string;
  id?: string;
  name: string;
  email: string;
  role: "student" | "admin";
  createdAt?: string;
}

interface ProfileStats {
  streak: number;
  wordsLearned: number;
  totalWords: number;
  weakWordsCount: number;
  completedDaysCount: number;
  totalDays: number;
  completedQuizCount: number;
  totalObtainedMarks: number;
  totalFullMarks: number;
  overallScore: number;
  currentLesson: number;
  currentDay: number;
  courseCompleted: boolean;
  certificateEligible: boolean;
  hasPaid: boolean;
  paidAt: string | null;
}

interface WeakWordItem {
  wordId: string;
  word: string;
  banglaMeaning: string;
  lessonNumber: number;
  dayNumber: number;
}

interface PaymentRecord {
  transactionId: string;
  amount: number;
  currency: string;
  method: "bkash" | "nagad" | "card";
  accountLast4: string;
  status: string;
  paidAt: string;
}

const methodLabel = (method: PaymentRecord["method"]) => {
  if (method === "bkash") return "bKash";
  if (method === "nagad") return "Nagad";
  return "Card";
};

const getInitials = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "EJ";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export default function ProfilePage() {
  const [profileOpen, setProfileOpen] = useState(false);

  const [user, setUser] = useState<UserInfo | null>(null);
  const [stats, setStats] = useState<ProfileStats | null>(null);
  const [weakWords, setWeakWords] = useState<WeakWordItem[]>([]);
  const [payment, setPayment] = useState<PaymentRecord | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Edit profile form
  const [nameInput, setNameInput] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState("");
  const [profileErr, setProfileErr] = useState("");

  // Password form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState("");
  const [passwordErr, setPasswordErr] = useState("");

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          window.location.href = "/login";
          return;
        }

        const response = await fetch(`${API_URL}/users/profile`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        });

        const data = await response.json().catch(() => ({}));

        if (response.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          window.location.href = "/login";
          return;
        }

        if (!response.ok || !data.user) {
          throw new Error(data.message || "Failed to load profile.");
        }

        setUser(data.user);
        setNameInput(data.user.name || "");
        setStats(data.stats || null);
        setWeakWords(Array.isArray(data.weakWords) ? data.weakWords : []);
        setPayment(data.payment || null);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/";
  };

  const handleUpdateProfile = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setProfileMsg("");
    setProfileErr("");

    const trimmed = nameInput.trim();
    if (trimmed.length < 2) {
      setProfileErr("Name must be at least 2 characters.");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      window.location.href = "/login";
      return;
    }

    setSavingProfile(true);
    try {
      const response = await fetch(`${API_URL}/users/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: trimmed }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.user) {
        throw new Error(data.message || "Failed to update profile.");
      }

      setUser(data.user);
      setNameInput(data.user.name);
      localStorage.setItem(
        "user",
        JSON.stringify({
          id: data.user._id || data.user.id,
          name: data.user.name,
          email: data.user.email,
          role: data.user.role,
        })
      );
      setProfileMsg("Profile name updated successfully!");
    } catch (err) {
      setProfileErr(
        err instanceof Error ? err.message : "Unable to update profile."
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPasswordMsg("");
    setPasswordErr("");

    if (newPassword.length < 6) {
      setPasswordErr("New password must be at least 6 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordErr("New passwords do not match.");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      window.location.href = "/login";
      return;
    }

    setSavingPassword(true);
    try {
      const response = await fetch(`${API_URL}/users/password`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Failed to change password.");
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordMsg("Password changed successfully!");
    } catch (err) {
      setPasswordErr(
        err instanceof Error ? err.message : "Unable to change password."
      );
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-white dark:bg-slate-950">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
          <p className="mt-4 font-semibold text-slate-600 dark:text-slate-300">
            Loading your profile...
          </p>
        </div>
      </main>
    );
  }

  if (error || !user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-white px-5 dark:bg-slate-950">
        <div className="max-w-md rounded-2xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-900 dark:bg-red-950/30">
          <p className="text-lg font-bold text-red-600 dark:text-red-400">
            Unable to load your profile
          </p>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            {error || "Please log in and try again."}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 rounded-full bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
          >
            Try Again
          </button>
        </div>
      </main>
    );
  }

  const wordsLearned = stats?.wordsLearned ?? 0;
  const totalWords = stats?.totalWords ?? 1000;
  const completedQuizCount = stats?.completedQuizCount ?? 0;
  const joinedDate = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : null;

  return (
    <main className="min-h-screen bg-gradient-to-br from-white via-blue-50/30 to-indigo-50/40 text-slate-900 transition-colors duration-300 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 dark:text-white">
      {/* NAVBAR */}
      <header className="border-b border-slate-100 bg-white transition-colors duration-300 dark:border-slate-800 dark:bg-slate-900">
        <nav className="mx-auto flex max-w-[1500px] items-center justify-between gap-4 px-5 py-3 md:px-10 lg:px-14">
          <Link href="/dashboard" className="shrink-0">
            <Image
              src="/images/logo.png"
              alt="English Janala"
              width={550}
              height={183}
              priority
              className="h-auto w-[210px] sm:w-[280px] lg:w-[390px]"
            />
          </Link>

          <div className="flex items-center gap-2 sm:gap-4 lg:gap-6">
            <Link
              href="/dashboard"
              className="rounded-xl border-2 border-blue-600 px-4 py-2.5 text-sm font-bold text-blue-600 transition hover:bg-blue-50 dark:border-blue-400 dark:text-blue-400 dark:hover:bg-slate-800 sm:px-6 sm:text-base"
            >
              Dashboard
            </Link>

            <Link
              href="/lessons"
              className="rounded-xl border-2 border-blue-600 px-4 py-2.5 text-sm font-bold text-blue-600 transition hover:bg-blue-50 dark:border-blue-400 dark:text-blue-400 dark:hover:bg-slate-800 sm:px-6 sm:text-base"
            >
              Lessons
            </Link>

            <Link
              href="/quizzes"
              className="rounded-xl border-2 border-blue-600 px-4 py-2.5 text-sm font-bold text-blue-600 transition hover:bg-blue-50 dark:border-blue-400 dark:text-blue-400 dark:hover:bg-slate-800 sm:px-6 sm:text-base"
            >
              Quizzes
            </Link>

            <ThemeToggle />

            {/* Profile Dropdown (Active) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen(!profileOpen)}
                aria-label="Profile menu"
                className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-blue-600 bg-blue-600 text-xl text-white shadow-sm transition hover:bg-blue-700"
              >
                👤
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-14 z-50 w-48 rounded-xl border border-slate-100 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                  <Link
                    href="/profile"
                    onClick={() => setProfileOpen(false)}
                    className="block rounded-lg bg-blue-50 px-4 py-3 text-sm font-bold text-blue-700 dark:bg-slate-800 dark:text-blue-300"
                  >
                    My Profile
                  </Link>

                  <div className="my-1 border-t border-slate-100 dark:border-slate-700" />

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full rounded-lg px-4 py-3 text-left text-sm font-bold text-red-600 transition hover:bg-red-50 dark:hover:bg-slate-800"
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </nav>
      </header>

      {/* MAIN CONTENT */}
      <section className="mx-auto max-w-[1400px] px-5 py-8 md:px-10 lg:px-14">
        {/* PROFILE HERO BANNER */}
        <div className="mb-8 flex flex-col justify-between gap-6 rounded-3xl border border-blue-100 bg-gradient-to-r from-blue-50 via-white to-indigo-50 p-6 shadow-sm dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800 sm:flex-row sm:items-center sm:p-8">
          <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-600 text-2xl font-extrabold text-white shadow-lg shadow-blue-200 dark:shadow-none sm:h-24 sm:w-24 sm:text-3xl">
              {getInitials(user.name)}
            </div>

            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-blue-100 px-3 py-0.5 text-xs font-bold capitalize text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                  {user.role}
                </span>

                {stats?.hasPaid ? (
                  <span className="rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                    👑 Full Access (Lessons 1–10)
                  </span>
                ) : (
                  <span className="rounded-full bg-amber-100 px-3 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                    Free Plan (Lessons 1–5)
                  </span>
                )}
              </div>

              <h1 className="text-2xl font-extrabold text-[#10234d] dark:text-white sm:text-3xl">
                {user.name}
              </h1>
              <p className="mt-1 text-sm font-medium text-slate-600 dark:text-slate-300">
                {user.email}
              </p>
              {joinedDate && (
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Member since {joinedDate}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap gap-3">
            <Link
              href="/lessons"
              className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700"
            >
              Continue Learning →
            </Link>
            <Link
              href="/quizzes"
              className="rounded-xl border-2 border-blue-600 px-5 py-3 text-sm font-bold text-blue-600 transition hover:bg-blue-50 dark:border-blue-400 dark:text-blue-400 dark:hover:bg-slate-800"
            >
              View Quizzes
            </Link>
          </div>
        </div>

        {/* 4 REAL STAT CARDS */}
        <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="flex items-center justify-between rounded-2xl border border-blue-100 bg-blue-50/80 p-5 dark:border-blue-900/60 dark:bg-slate-900">
            <div>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 sm:text-sm">
                Learning Streak
              </p>
              <h2 className="mt-1 text-2xl font-extrabold text-[#10234d] dark:text-white">
                {stats?.streak ?? 0} {stats?.streak === 1 ? "Day" : "Days"}
              </h2>
            </div>
            <span className="text-3xl">🔥</span>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-emerald-100 bg-emerald-50/80 p-5 dark:border-emerald-900/60 dark:bg-slate-900">
            <div>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 sm:text-sm">
                Words Learned
              </p>
              <h2 className="mt-1 text-2xl font-extrabold text-[#10234d] dark:text-white">
                {wordsLearned}
                <span className="text-sm font-semibold text-slate-400">
                  /{totalWords}
                </span>
              </h2>
            </div>
            <span className="text-3xl">📖</span>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-purple-100 bg-purple-50/80 p-5 dark:border-purple-900/60 dark:bg-slate-900">
            <div>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 sm:text-sm">
                Days Completed
              </p>
              <h2 className="mt-1 text-2xl font-extrabold text-[#10234d] dark:text-white">
                {stats?.completedDaysCount ?? 0}
                <span className="text-sm font-semibold text-slate-400">
                  /100
                </span>
              </h2>
            </div>
            <span className="text-3xl">📅</span>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-orange-100 bg-orange-50/80 p-5 dark:border-orange-900/60 dark:bg-slate-900">
            <div>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 sm:text-sm">
                Quiz Score
              </p>
              <h2 className="mt-1 text-2xl font-extrabold text-[#10234d] dark:text-white">
                {stats?.overallScore ?? 0}%
              </h2>
              <p className="text-[11px] font-semibold text-orange-600 dark:text-orange-400">
                {completedQuizCount}/10 quizzes done
              </p>
            </div>
            <span className="text-3xl">🏆</span>
          </div>
        </div>

        {/* 2-COLUMN PROFILE WORKSPACE */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          {/* LEFT COLUMN: ACCOUNT SETTINGS */}
          <div className="space-y-6">
            {/* Edit Profile Card */}
            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-7">
              <h2 className="text-xl font-extrabold text-[#10234d] dark:text-white">
                Account Information
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Update your display name shown across English Janala.
              </p>

              <form onSubmit={handleUpdateProfile} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="profileName"
                    className="mb-1.5 block text-sm font-bold text-[#10234d] dark:text-white"
                  >
                    Full Name
                  </label>
                  <input
                    id="profileName"
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    className="w-full rounded-xl border-2 border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profileEmail"
                    className="mb-1.5 block text-sm font-bold text-[#10234d] dark:text-white"
                  >
                    Email Address
                  </label>
                  <input
                    id="profileEmail"
                    type="email"
                    value={user.email}
                    disabled
                    className="w-full cursor-not-allowed rounded-xl border-2 border-slate-100 bg-slate-50 px-4 py-3 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400"
                  />
                  <p className="mt-1 text-xs text-slate-400">
                    Email cannot be changed.
                  </p>
                </div>

                {profileErr && (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                    {profileErr}
                  </div>
                )}

                {profileMsg && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
                    ✓ {profileMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={savingProfile || nameInput.trim() === user.name}
                  className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {savingProfile ? "Saving..." : "Save Changes"}
                </button>
              </form>
            </div>

            {/* Change Password Card */}
            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-7">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-xl font-extrabold text-[#10234d] dark:text-white">
                    Change Password
                  </h2>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Use at least 6 characters to keep your account secure.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowPasswords((prev) => !prev)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {showPasswords ? "Hide" : "Show"}
                </button>
              </div>

              <form onSubmit={handleChangePassword} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="currentPassword"
                    className="mb-1.5 block text-sm font-bold text-[#10234d] dark:text-white"
                  >
                    Current Password
                  </label>
                  <input
                    id="currentPassword"
                    type={showPasswords ? "text" : "password"}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    className="w-full rounded-xl border-2 border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="newPassword"
                      className="mb-1.5 block text-sm font-bold text-[#10234d] dark:text-white"
                    >
                      New Password
                    </label>
                    <input
                      id="newPassword"
                      type={showPasswords ? "text" : "password"}
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Min 6 characters"
                      className="w-full rounded-xl border-2 border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="confirmPassword"
                      className="mb-1.5 block text-sm font-bold text-[#10234d] dark:text-white"
                    >
                      Confirm New Password
                    </label>
                    <input
                      id="confirmPassword"
                      type={showPasswords ? "text" : "password"}
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat new password"
                      className="w-full rounded-xl border-2 border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                  </div>
                </div>

                {passwordErr && (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                    {passwordErr}
                  </div>
                )}

                {passwordMsg && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
                    ✓ {passwordMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={savingPassword}
                  className="rounded-xl bg-[#10234d] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-700"
                >
                  {savingPassword ? "Updating..." : "Update Password"}
                </button>
              </form>
            </div>
          </div>

          {/* RIGHT COLUMN: PROGRESS, PAYMENT, WEAK WORDS */}
          <div className="space-y-6">
            {/* Course Progress moved to Dashboard */}
            <div className="flex flex-col justify-between gap-4 rounded-3xl border border-purple-100 bg-gradient-to-r from-purple-50/80 to-blue-50/70 p-6 shadow-sm dark:border-slate-800 dark:from-slate-900 dark:to-slate-800 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-extrabold text-[#10234d] dark:text-white">
                  Course Progress &amp; Weekly Activity
                </h2>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  Track your vocabulary bars, quiz score target, and 7-day activity directly from your Dashboard.
                </p>
              </div>
              <Link
                href="/dashboard#course-progress"
                className="w-fit shrink-0 rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-purple-700"
              >
                View on Dashboard →
              </Link>
            </div>

            {/* Subscription & Payment Card */}
            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-7">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="text-xl font-extrabold text-[#10234d] dark:text-white">
                  Subscription &amp; Payment
                </h2>
                {stats?.hasPaid ? (
                  <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                    ✓ Paid
                  </span>
                ) : (
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                    Free Plan
                  </span>
                )}
              </div>

              {stats?.hasPaid ? (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4 text-sm dark:border-emerald-900/60 dark:bg-emerald-950/30">
                    <p className="font-bold text-emerald-800 dark:text-emerald-300">
                      Full Course Access Active (Lessons 1–10)
                    </p>
                    {payment && (
                      <div className="mt-3 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                        <p>
                          <span className="font-semibold">Transaction ID:</span>{" "}
                          <span className="font-mono font-bold">
                            {payment.transactionId}
                          </span>
                        </p>
                        <p>
                          <span className="font-semibold">Method:</span>{" "}
                          {methodLabel(payment.method)}
                          {payment.accountLast4
                            ? ` (•••• ${payment.accountLast4})`
                            : ""}
                        </p>
                        <p>
                          <span className="font-semibold">Amount:</span> ৳
                          {payment.amount} {payment.currency}
                        </p>
                      </div>
                    )}
                  </div>

                  <Link
                    href="/payment"
                    className="inline-block text-sm font-bold text-blue-600 hover:underline dark:text-blue-400"
                  >
                    View Full Payment Receipt →
                  </Link>
                </div>
              ) : (
                <div>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    You currently have free access to Lessons 1–5. Unlock
                    Lessons 6–10 anytime with a one-time payment of{" "}
                    <span className="font-extrabold text-[#10234d] dark:text-white">
                      ৳499
                    </span>
                    .
                  </p>
                  <Link
                    href="/payment"
                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-pink-600 to-blue-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:opacity-95"
                  >
                    👑 Unlock Lessons 6–10 →
                  </Link>
                </div>
              )}
            </div>

            {/* Weak Words Card */}
            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-7">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-xl font-extrabold text-[#10234d] dark:text-white">
                  Weak Words to Review
                </h2>
                <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-orange-700 dark:bg-orange-950 dark:text-orange-300">
                  {stats?.weakWordsCount ?? 0} total
                </span>
              </div>

              {weakWords.length > 0 ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  {weakWords.map((item) => (
                    <Link
                      key={item.wordId}
                      href={`/lessons/day/${item.dayNumber}?lesson=${item.lessonNumber}`}
                      title={`${item.banglaMeaning} (Lesson ${item.lessonNumber}, Day ${item.dayNumber})`}
                      className="rounded-full border border-orange-200 bg-orange-50 px-3.5 py-1.5 text-xs font-bold text-orange-800 transition hover:bg-orange-100 dark:border-orange-900 dark:bg-orange-950/50 dark:text-orange-200 dark:hover:bg-orange-900/60"
                    >
                      {item.word}
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                  No words marked for review yet. Tap &ldquo;Need Review&rdquo;
                  on any flashcard to track difficult words here.
                </p>
              )}
            </div>

            {/* Logout Card */}
            <div className="flex items-center justify-between rounded-3xl border border-red-100 bg-red-50/60 p-5 dark:border-red-900/50 dark:bg-red-950/20">
              <div>
                <h3 className="text-sm font-extrabold text-red-700 dark:text-red-400">
                  Sign Out
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Log out of your account on this browser.
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-xl border-2 border-red-500 px-5 py-2 text-sm font-bold text-red-600 transition hover:bg-red-600 hover:text-white dark:border-red-400 dark:text-red-400 dark:hover:bg-red-600 dark:hover:text-white"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="mt-10 border-t border-slate-100 py-6 text-center text-sm text-slate-500 dark:border-slate-800">
        © 2026 English Janala. All rights reserved.
      </footer>
    </main>
  );
}

