"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import ThemeToggle from "@/components/theme-toggle";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: "admin";
}

const navItems = [
  { href: "/admin", label: "Overview & Activity", icon: "📊" },
  { href: "/admin/curriculum", label: "Lessons & Words", icon: "📖" },
  { href: "/admin/quizzes", label: "Quiz Management", icon: "❓" },
  { href: "/admin/students", label: "Students", icon: "👥" },
  { href: "/admin/payments", label: "Payments", icon: "💳" },
  { href: "/admin/certificates", label: "Certificates", icon: "🎓" },
  { href: "/admin/reports", label: "Reports", icon: "📈" },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const isLoginRoute = pathname === "/admin/login";

  const [verifiedPath, setVerifiedPath] = useState<string | null>(null);
  const [authorized, setAuthorized] = useState(false);
  const [unauthorizedMsg, setUnauthorizedMsg] = useState("");
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const checking = !isLoginRoute && verifiedPath !== pathname;

  useEffect(() => {
    if (isLoginRoute) return;

    let cancelled = false;

    const verifyAdmin = async () => {
      const adminToken = localStorage.getItem("adminToken");

      if (!adminToken) {
        if (!cancelled) {
          setAuthorized(false);
          setAdmin(null);
          setUnauthorizedMsg(
            "Authentication required. Please sign in with an Admin account."
          );
          setVerifiedPath(pathname);
          router.replace("/admin/login");
        }
        return;
      }

      try {
        const response = await fetch(`${API_URL}/admin/me`, {
          headers: {
            Authorization: `Bearer ${adminToken}`,
          },
          cache: "no-store",
        });

        const data = await response.json().catch(() => ({}));

        if (
          !response.ok ||
          !data.success ||
          data.admin?.role !== "admin"
        ) {
          localStorage.removeItem("adminToken");
          localStorage.removeItem("adminUser");

          if (!cancelled) {
            setAuthorized(false);
            setAdmin(null);
            setUnauthorizedMsg(
              data.message ||
                "Unauthorized access. Only Admins can view this panel."
            );
          }
          return;
        }

        localStorage.setItem("adminUser", JSON.stringify(data.admin));

        if (!cancelled) {
          setAdmin(data.admin);
          setUnauthorizedMsg("");
          setAuthorized(true);
        }
      } catch {
        if (!cancelled) {
          setAuthorized(false);
          setAdmin(null);
          setUnauthorizedMsg(
            "Unable to verify admin authorization with the server."
          );
        }
      } finally {
        if (!cancelled) {
          setVerifiedPath(pathname);
        }
      }
    };

    verifyAdmin();

    return () => {
      cancelled = true;
    };
  }, [isLoginRoute, pathname, router]);

  const handleLogout = async () => {
    setLoggingOut(true);
    const adminToken = localStorage.getItem("adminToken");

    try {
      if (adminToken) {
        await fetch(`${API_URL}/admin/logout`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${adminToken}`,
          },
        });
      }
    } catch {
      // Proceed with local session cleanup regardless of network state
    } finally {
      localStorage.removeItem("adminToken");
      localStorage.removeItem("adminUser");
      setAdmin(null);
      setAuthorized(false);
      setLoggingOut(false);
      router.replace("/admin/login");
    }
  };

  // Render login page without protected admin shell
  if (isLoginRoute) {
    return <>{children}</>;
  }

  // Block any flash of admin content while verifying JWT + role
  if (checking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
          <p className="mt-4 text-sm font-bold text-slate-600 dark:text-slate-300">
            Verifying Admin Authorization...
          </p>
        </div>
      </main>
    );
  }

  // Unauthorized access screen (no admin shell/data exposed)
  if (!authorized || !admin) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 via-white to-red-50/40 px-5 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
        <div className="w-full max-w-md rounded-3xl border border-red-200 bg-white p-8 text-center shadow-xl dark:border-red-900/70 dark:bg-slate-900">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-100 text-3xl dark:bg-red-950">
            🚫
          </div>
          <h1 className="text-2xl font-extrabold text-[#10234d] dark:text-white">
            Access Denied
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            {unauthorizedMsg ||
              "You do not have permission to access the Admin Panel."}
          </p>

          <div className="mt-6 flex flex-col gap-3">
            <Link
              href="/admin/login"
              className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-blue-700"
            >
              Go to Admin Login →
            </Link>
            <Link
              href="/"
              className="rounded-xl border border-slate-200 px-6 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // Authorized Admin Shell
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors duration-300 dark:bg-slate-950 dark:text-white">
      {/* TOP BAR */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-5 py-3 md:px-8">
          <div className="flex items-center gap-3">
            <Link href="/admin" className="shrink-0">
              <Image
                src="/images/logo.png"
                alt="English Janala"
                width={550}
                height={183}
                priority
                className="h-auto w-[165px] sm:w-[210px]"
              />
            </Link>
            <span className="rounded-full bg-[#10234d] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white dark:bg-blue-600">
              Admin Panel
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-extrabold text-[#10234d] dark:text-white">
                {admin.name}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {admin.email}
              </p>
            </div>

            <ThemeToggle />

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="rounded-xl border-2 border-red-500 px-4 py-2 text-xs font-bold text-red-600 transition hover:bg-red-600 hover:text-white disabled:opacity-50 dark:border-red-400 dark:text-red-400 dark:hover:bg-red-600 dark:hover:text-white sm:text-sm"
            >
              {loggingOut ? "Logging out..." : "Logout"}
            </button>
          </div>
        </div>
      </header>

      {/* BODY: SIDEBAR + MAIN */}
      <div className="mx-auto grid max-w-[1600px] grid-cols-1 gap-6 px-5 py-6 md:grid-cols-[240px_minmax(0,1fr)] md:px-8">
        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-3 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="mb-2 px-3 pt-1 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
            Navigation
          </p>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-bold transition ${
                    active
                      ? "bg-blue-600 text-white shadow-xs"
                      : "text-slate-700 hover:bg-blue-50 dark:text-slate-200 dark:hover:bg-slate-800"
                  }`}
                >
                  <span>{item.icon}</span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50/70 p-3 text-xs dark:border-emerald-900/60 dark:bg-emerald-950/30">
            <p className="font-extrabold text-emerald-700 dark:text-emerald-300">
              ✓ Role: {admin.role.toUpperCase()}
            </p>
            <p className="mt-1 text-slate-600 dark:text-slate-400">
              Protected session verified via server token check.
            </p>
          </div>
        </aside>

        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
