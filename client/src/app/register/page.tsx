
"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import ThemeToggle from "@/components/theme-toggle";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        "http://localhost:5000/api/auth/register",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, password }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Registration failed.");
      }

      if (data.token) {
        localStorage.setItem("token", data.token);
      }

      if (data.user) {
        localStorage.setItem("user", JSON.stringify(data.user));
      }

      setSuccess("Account created successfully!");

      setTimeout(() => {
        window.location.href = "/dashboard";
      }, 1200);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen overflow-hidden bg-gradient-to-br from-white via-white to-blue-50 text-[#10264F] transition-colors duration-300 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 dark:text-white">

     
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
        priority
        className="h-auto w-[210px] sm:w-[280px] lg:w-[390px]"
      />
    </Link>

    {/* Navigation */}
    <div className="flex items-center gap-2 sm:gap-4 lg:gap-6">

      {/* Home - Inactive */}
      <Link
        href="/"
        className="hidden rounded-full border-2 border-blue-600 px-5 py-2.5 text-sm font-bold text-blue-600 transition hover:bg-blue-50 dark:border-blue-400 dark:text-blue-400 dark:hover:bg-slate-800 md:block sm:px-7 sm:text-base"
      >
        Home
      </Link>

      {/* Login - Inactive */}
      <Link
        href="/login"
        className="rounded-xl border-2 border-blue-600 px-4 py-2.5 text-sm font-bold text-blue-600 transition hover:bg-blue-50 dark:border-blue-400 dark:text-blue-400 dark:hover:bg-slate-800 sm:px-8 sm:text-base"
      >
        Login
      </Link>

      {/* Register - Active */}
      <Link
        href="/register"
        className="rounded-xl border-2 border-blue-600 bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-blue-700 dark:border-blue-500 dark:bg-blue-500 sm:px-8 sm:text-base"
      >
        Register
      </Link>

      {/* Global Theme Toggle */}
      <ThemeToggle />

    </div>
  </nav>
</header>


      {/* Main Content */}
      <section className="relative z-10 mx-auto grid min-h-[calc(100vh-95px)] max-w-[1600px] items-center gap-8 px-6 py-10 md:px-12 lg:grid-cols-2 lg:gap-12 lg:px-16">

        {/* Left Illustration */}
        <div className="flex items-center justify-center">
          <Image
            src="/images/hero-illustration.png"
            alt="Student learning English with English Janala"
            width={800}
            height={650}
            priority
            className="h-auto w-full max-w-[650px] object-contain"
          />
        </div>

        {/* Registration Form */}
        <div className="flex justify-center">
          <div className="w-full max-w-[735px] rounded-[28px] border border-blue-100 bg-white/90 px-6 py-8 shadow-xl shadow-blue-100/70 transition-colors duration-300 dark:border-slate-700 dark:bg-slate-800 dark:shadow-black/20 sm:px-10 sm:py-10 lg:px-14 lg:py-10">

            <div className="mb-7 text-center">
              <h1 className="text-3xl font-extrabold text-[#10264F] dark:text-white sm:text-4xl">
                Create Your Account
              </h1>

              <p className="mx-auto mt-3 max-w-md text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-xl">
                Join English Janala and start your English vocabulary
                learning journey today!
              </p>
            </div>

            <form onSubmit={handleRegister} className="space-y-5">

              {/* Full Name */}
              <div className="relative">
                <span className="absolute left-5 top-1/2 -translate-y-1/2 text-2xl text-slate-500 dark:text-slate-400">
                  ♙
                </span>

                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full Name"
                  required
                  autoComplete="name"
                  className="w-full rounded-2xl border-2 border-slate-200 bg-white py-4 pl-16 pr-5 text-lg text-[#10264F] outline-none transition placeholder:text-slate-500 focus:border-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-400"
                />
              </div>

              {/* Email */}
              <div className="relative">
                <span className="absolute left-5 top-1/2 -translate-y-1/2 text-2xl text-slate-500 dark:text-slate-400">
                  ✉
                </span>

                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address"
                  required
                  autoComplete="email"
                  className="w-full rounded-2xl border-2 border-slate-200 bg-white py-4 pl-16 pr-5 text-lg text-[#10264F] outline-none transition placeholder:text-slate-500 focus:border-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-400"
                />
              </div>

              {/* Password */}
              <div className="relative">
                <span className="absolute left-5 top-1/2 -translate-y-1/2 text-2xl text-slate-500 dark:text-slate-400">
                  ♙
                </span>

                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  className="w-full rounded-2xl border-2 border-slate-200 bg-white py-4 pl-16 pr-16 text-lg text-[#10264F] outline-none transition placeholder:text-slate-500 focus:border-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-400"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password visibility"
                  className="absolute right-5 top-1/2 -translate-y-1/2 text-xl text-slate-500 dark:text-slate-400"
                >
                  {showPassword ? "◉" : "◎"}
                </button>
              </div>

              {/* Confirm Password */}
              <div className="relative">
                <span className="absolute left-5 top-1/2 -translate-y-1/2 text-2xl text-slate-500 dark:text-slate-400">
                  ♙
                </span>

                <input
                  type={showPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm Password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  className="w-full rounded-2xl border-2 border-slate-200 bg-white py-4 pl-16 pr-16 text-lg text-[#10264F] outline-none transition placeholder:text-slate-500 focus:border-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-400"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password visibility"
                  className="absolute right-5 top-1/2 -translate-y-1/2 text-xl text-slate-500 dark:text-slate-400"
                >
                  {showPassword ? "◉" : "◎"}
                </button>
              </div>

              {/* Messages */}
              {error && (
                <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600 dark:bg-red-950 dark:text-red-300">
                  {error}
                </p>
              )}

              {success && (
                <p className="rounded-xl bg-green-50 p-3 text-sm text-green-700 dark:bg-green-950 dark:text-green-300">
                  {success}
                </p>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-2xl bg-blue-600 py-4 text-xl font-bold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-blue-500 dark:shadow-none dark:hover:bg-blue-600"
              >
                {loading ? "Creating Account..." : "Register"}
              </button>
            </form>

            <p className="mt-6 text-center text-base text-slate-600 dark:text-slate-300 sm:text-lg">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-bold text-blue-600 underline hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
              >
                Log In
              </Link>
            </p>

          </div>
        </div>
      </section>

      {/* Bottom Wave */}
      <div className="pointer-events-none fixed bottom-0 left-0 z-0 w-full overflow-hidden">
        <svg
          viewBox="0 0 1440 180"
          className="h-24 w-full sm:h-36"
          preserveAspectRatio="none"
        >
          <path
            d="M0,45 C260,110 390,145 720,120 C1050,95 1200,20 1440,55 L1440,180 L0,180 Z"
            className="fill-blue-100 dark:fill-slate-800"
          />
        </svg>
      </div>

    </main>
  );
}
