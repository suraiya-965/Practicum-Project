
"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import ThemeToggle from "@/components/theme-toggle";

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("http://localhost:5000/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed. Please try again.");
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      window.location.href = "/dashboard";
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-white via-white to-blue-50 text-slate-900 transition-colors duration-300 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 dark:text-white">

     
{/* Navbar */}
<header className="border-b border-slate-100 bg-white transition-colors duration-300 dark:border-slate-800 dark:bg-slate-900">
  <nav className="mx-auto flex max-w-[1500px] items-center justify-between gap-3 px-5 py-3 md:px-10 lg:px-14">

    {/* Logo */}
    <Link href="/" className="shrink-0">
      <Image
        src="/images/logo.png"
        alt="English Janala"
        width={550}
        height={183}
        className="h-auto w-[210px] sm:w-[280px] lg:w-[390px]"
        priority
      />
    </Link>

    {/* Navigation */}
    <div className="flex items-center gap-2 sm:gap-4 lg:gap-6">

      {/* Home - Inactive */}
      <Link
        href="/"
        className="rounded-full border-2 border-blue-600 px-4 py-2.5 text-sm font-bold text-blue-600 transition hover:bg-blue-50 dark:border-blue-400 dark:text-blue-400 dark:hover:bg-slate-800 sm:px-7 sm:text-base"
      >
        Home
      </Link>

      {/* Login - Active */}
      <Link
        href="/login"
        className="rounded-xl border-2 border-blue-600 bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-blue-700 dark:border-blue-500 dark:bg-blue-500 dark:hover:bg-blue-600 sm:px-8 sm:text-base"
      >
        Login
      </Link>

      {/* Register - Inactive */}
      <Link
        href="/register"
        className="rounded-xl border-2 border-blue-600 px-4 py-2.5 text-sm font-bold text-blue-600 transition hover:bg-blue-50 dark:border-blue-400 dark:text-blue-400 dark:hover:bg-slate-800 sm:px-8 sm:text-base"
      >
        Register
      </Link>

      <ThemeToggle />
    </div>
  </nav>
</header>


      {/* Login Content */}
      <section className="mx-auto grid max-w-[1450px] items-center gap-10 px-5 py-12 md:grid-cols-2 md:px-10 lg:gap-16 lg:py-16">

        {/* Left Section */}
        <div className="flex flex-col justify-center">
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-[#10234d] dark:text-white sm:text-5xl">
            Welcome Back to
            <span className="mt-1 block text-blue-600 dark:text-blue-400">
              English Janala
            </span>
          </h1>

          <div className="mt-3 h-1 w-32 rounded-full bg-blue-400" />

          <p className="mt-6 max-w-md text-lg leading-relaxed text-slate-600 dark:text-slate-300">
            Log in to continue your English vocabulary learning journey.
          </p>

          <div className="mt-6">
            <Image
              src="/images/hero-illustration.png"
              alt="Student learning English with English Janala"
              width={900}
              height={900}
              className="h-auto w-full max-w-[650px] object-contain"
              priority
            />
          </div>
        </div>

        {/* Right Section - Login Form */}
        <div className="w-full">
          <div className="rounded-[28px] border border-blue-100 bg-white p-6 shadow-[0_12px_40px_rgba(30,64,175,0.08)] transition-colors duration-300 dark:border-slate-700 dark:bg-slate-800 dark:shadow-black/20 sm:p-10 lg:p-12">

            <div className="mb-9 text-center">
              <h2 className="text-4xl font-extrabold text-[#10234d] dark:text-white">
                Log In
              </h2>
              <p className="mt-3 text-base text-slate-600 dark:text-slate-300 sm:text-lg">
                Access your English Janala account
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-6">

              {/* Email */}
              <div>
                <label
                  htmlFor="email"
                  className="mb-3 flex items-center gap-3 text-lg font-bold text-[#10234d] dark:text-white"
                >
                  <span className="text-xl text-blue-600 dark:text-blue-400">✉</span>
                  Email
                </label>

                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  required
                  autoComplete="email"
                  className="w-full rounded-2xl border-2 border-slate-200 bg-white px-5 py-4 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-50 dark:border-slate-600 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-400 dark:focus:ring-blue-950"
                />
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="password"
                  className="mb-3 flex items-center gap-3 text-lg font-bold text-[#10234d] dark:text-white"
                >
                  <span className="text-xl text-blue-600 dark:text-blue-400">🔒</span>
                  Password
                </label>

                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                    autoComplete="current-password"
                    className="w-full rounded-2xl border-2 border-slate-200 bg-white px-5 py-4 pr-14 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-50 dark:border-slate-600 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-400 dark:focus:ring-blue-950"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-5 top-1/2 -translate-y-1/2 text-xl text-slate-600 dark:text-slate-300"
                  >
                    {showPassword ? "◉" : "◎"}
                  </button>
                </div>

                <div className="mt-3 text-right">
                  <Link
                    href="/forgot-password"
                    className="font-semibold text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                  >
                    Forgot Password?
                  </Link>
                </div>
              </div>

              {/* Error Message */}
              {error && (
                <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600 dark:bg-red-950 dark:text-red-300">
                  {error}
                </p>
              )}

              {/* Login Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-gradient-to-r from-blue-600 to-blue-700 py-4 text-lg font-bold text-white shadow-lg shadow-blue-100 transition hover:from-blue-700 hover:to-blue-800 disabled:cursor-not-allowed disabled:opacity-60 dark:from-blue-500 dark:to-blue-600 dark:shadow-none dark:hover:from-blue-600 dark:hover:to-blue-700"
              >
                {loading ? "Logging in..." : "Log In"}
              </button>

            </form>

            <div className="my-7 border-t border-slate-200 dark:border-slate-700" />

            <p className="text-center text-base text-[#10234d] dark:text-slate-200">
              Don’t have an account?{" "}
              <Link
                href="/register"
                className="font-bold text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
              >
                Register now
              </Link>
            </p>

            <p className="mt-3 text-center text-xs text-slate-500 dark:text-slate-400">
              Are you an administrator?{" "}
              <Link
                href="/admin/login"
                className="font-bold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Admin Portal →
              </Link>
            </p>

          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-100 bg-white py-6 text-center text-sm text-slate-500 transition-colors duration-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        © 2026 English Janala. All rights reserved by SURAIYA.
      </footer>

    </main>
  );
}
