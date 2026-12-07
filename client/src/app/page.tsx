
import Image from "next/image";
import Link from "next/link";
import ThemeToggle from "@/components/theme-toggle";

const features = [
  {
    icon: "📖",
    title: "Structured Curriculum",
    description: "10 Lessons × 10 Days × 10 Words = 1,000 Words",
    color: "bg-blue-100 dark:bg-blue-950",
  },
  {
    icon: "📚",
    title: "Interactive Flashcards",
    description: "Two-sided cards with pronunciation and examples",
    color: "bg-violet-100 dark:bg-violet-950",
  },
  {
    icon: "🤖",
    title: "AI-Powered Learning",
    description: "Daily story with target words and AI writing checker",
    color: "bg-blue-100 dark:bg-blue-950",
  },
  {
    icon: "📊",
    title: "Progress & Certificates",
    description: "Track your progress, earn badges and get a certificate",
    color: "bg-emerald-100 dark:bg-emerald-950",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-white text-slate-900 transition-colors duration-300 dark:bg-slate-950 dark:text-white">

     
{/* NAVBAR */}
<header className="border-b border-slate-100 bg-white transition-colors duration-300 dark:border-slate-800 dark:bg-slate-900">
  <nav className="mx-auto flex max-w-[1500px] items-center justify-between gap-4 px-5 py-3 md:px-10 lg:px-14">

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

      {/* Home - Active */}
     <Link
  href="/"
  className="rounded-full border-2 border-blue-600 bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-blue-700 dark:border-blue-500 dark:bg-blue-500 dark:hover:bg-blue-600 sm:px-7 sm:text-base"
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


      {/* HERO SECTION */}
      <section className="relative bg-gradient-to-br from-white via-white to-blue-50 transition-colors duration-300 dark:from-slate-950 dark:via-slate-900 dark:to-slate-800">
        <div className="mx-auto grid max-w-[1500px] items-center gap-5 px-6 py-12 md:grid-cols-2 md:px-10 lg:px-14 lg:py-8">

          {/* Hero Text */}
          <div className="z-10 py-5 lg:py-10">

            <h1 className="max-w-2xl text-4xl font-extrabold leading-[1.15] tracking-tight text-[#10234d] dark:text-white sm:text-5xl lg:text-[58px]">
              Build Your English
              <br />
              Vocabulary, Step by Step
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg lg:text-[21px]">
              A structured, gamified platform for Bangla-speaking learners
              to learn and retain 1,000 essential English words with
              flashcards, quizzes, AI practice and more.
            </p>

            <Link
              href="/register"
              className="mt-7 inline-flex items-center gap-3 rounded-full bg-blue-600 px-8 py-4 text-lg font-bold text-white shadow-lg shadow-blue-200 transition hover:-translate-y-1 hover:bg-blue-700 dark:bg-blue-500 dark:shadow-none dark:hover:bg-blue-600"
            >
              Get Started Free
              <span className="text-2xl">→</span>
            </Link>
          </div>

          {/* Hero Image */}
          <div className="relative mx-auto w-full max-w-[800px]">
            <Image
              src="/images/hero-illustration.png"
              alt="A student learning English with English Janala"
              width={1536}
              height={1024}
              priority
              className="relative z-10 h-auto w-full object-contain"
              sizes="(max-width: 768px) 100vw, 50vw"
            />
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section
        id="features"
        className="relative bg-white px-5 pb-20 pt-5 transition-colors duration-300 dark:bg-slate-950 md:px-10"
      >

        <div className="mx-auto max-w-[1450px]">

          <div className="mb-8 flex items-center justify-center gap-5">
            <div className="h-[2px] w-16 bg-blue-500 sm:w-24" />

            <h2 className="text-3xl font-extrabold tracking-tight text-[#10234d] dark:text-white sm:text-4xl">
              Key Features
            </h2>

            <div className="h-[2px] w-16 bg-blue-500 sm:w-24" />
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

            {features.map((feature) => (
              <div
                key={feature.title}
                className="flex min-h-[170px] items-start gap-4 rounded-3xl border border-slate-100 bg-white p-5 shadow-[0_8px_20px_rgba(15,35,77,0.08)] transition duration-300 hover:-translate-y-1 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/20 sm:p-6"
              >

                <div
                  className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-3xl ${feature.color}`}
                >
                  {feature.icon}
                </div>

                <div>
                  <h3 className="text-lg font-extrabold leading-snug text-[#10234d] dark:text-white">
                    {feature.title}
                  </h3>

                  <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300 sm:text-base">
                    {feature.description}
                  </p>
                </div>

              </div>
            ))}

          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-slate-100 bg-white py-6 text-center text-sm text-slate-500 transition-colors duration-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        © 2026 English Janala. All rights reserved by SURAIYA.
      </footer>

    </main>
  );
}
