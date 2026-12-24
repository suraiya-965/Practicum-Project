"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import ThemeToggle from "@/components/theme-toggle";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export default function AdminLoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [error, setError] = useState("");

  // If already logged in as a valid admin, redirect to /admin
  useEffect(() => {
    const verifyExistingSession = async () => {
      const adminToken = localStorage.getItem("adminToken");
      if (!adminToken) {
        setCheckingSession(false);
        return;
      }

      try {
        const res = await fetch(`${API_URL}/admin/me`, {
          headers: { Authorization: `Bearer ${adminToken}` },
          cache: "no-store",
        });

        const data = await res.json().catch(() => ({}));

        if (res.ok && data.success && data.admin?.role === "admin") {
          router.replace("/admin");
          return;
        }

        localStorage.removeItem("adminToken");
        localStorage.removeItem("adminUser");
      } catch {
        // Ignore network errors while checking existing token
      } finally {
        setCheckingSession(false);
      }
    };

    verifyExistingSession();
  }, [router]);

  const handleAdminLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/admin/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Admin login failed. Please check your credentials."
        );
      }

      if (data.admin?.role !== "admin" || !data.token) {
        throw new Error("Access denied. Authorized Admin account required.");
      }

      localStorage.setItem("adminToken", data.token);
      localStorage.setItem("adminUser", JSON.stringify(data.admin));

      router.replace("/admin");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to sign in as Admin."
      );
    } finally {
      setLoading(false);
    }
  };

  if (checkingSession) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="text-center">
          <div className="mx-auto h-11 w-11 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
          <p className="mt-4 text-sm font-semibold text-slate-600 dark:text-slate-300">
            Checking admin session...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50 text-slate-900 transition-colors duration-300 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 dark:text-white">
      {/* HEADER */}
      <header className="border-b border-slate-100 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <nav className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-5 py-3 md:px-10">
          <Link href="/" className="shrink-0">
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
              href="/login"
              className="rounded-xl border-2 border-blue-600 px-4 py-2 text-sm font-bold text-blue-600 transition hover:bg-blue-50 dark:border-blue-400 dark:text-blue-400 dark:hover:bg-slate-800"
            >
              Student Login
            </Link>
            <ThemeToggle />
          </div>
        </nav>
      </header>

      {/* LOGIN CARD */}
      <section className="mx-auto flex min-h-[calc(100vh-88px)] max-w-[1200px] items-center justify-center px-5 py-10">
        <div className="w-full max-w-md rounded-3xl border border-blue-100 bg-white p-7 shadow-[0_18px_50px_rgba(16,35,77,0.1)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/40 sm:p-10">
          <div className="mb-7 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#10234d] text-2xl text-white shadow-md dark:bg-blue-600">
              🛡️
            </div>

            <span className="inline-block rounded-full bg-indigo-100 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
              Authorized Access Only
            </span>

            <h1 className="mt-3 text-3xl font-extrabold text-[#10234d] dark:text-white">
              Admin Portal
            </h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Sign in with your English Janala administrator account.
            </p>
          </div>

          <form onSubmit={handleAdminLogin} className="space-y-5">
            <div>
              <label
                htmlFor="adminEmail"
                className="mb-1.5 block text-sm font-bold text-[#10234d] dark:text-white"
              >
                Admin Email
              </label>
              <input
                id="adminEmail"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@englishjanala.com"
                className="w-full rounded-2xl border-2 border-slate-200 bg-white px-4 py-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="adminPassword"
                className="mb-1.5 block text-sm font-bold text-[#10234d] dark:text-white"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="adminPassword"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full rounded-2xl border-2 border-slate-200 bg-white px-4 py-3.5 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-lg text-slate-500 dark:text-slate-300"
                >
                  {showPassword ? "◉" : "◎"}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-gradient-to-r from-[#10234d] to-blue-700 py-3.5 text-base font-bold text-white shadow-lg transition hover:from-blue-800 hover:to-blue-700 disabled:cursor-not-allowed disabled:opacity-60 dark:from-blue-600 dark:to-indigo-600"
            >
              {loading ? "Verifying Admin..." : "Sign In to Admin Panel"}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-5 text-center dark:border-slate-800">
            <Link
              href="/"
              className="text-xs font-semibold text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400"
            >
              ← Return to English Janala Home
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
