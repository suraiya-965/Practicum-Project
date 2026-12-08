const fs = require("fs");
const file = "src/app/lessons/day/[dayNumber]/page.tsx";
let code = fs.readFileSync(file, "utf8");

const oldCode = '  const dayNumber = Number(params.dayNumber);';
const newCode = `  const dayNumber = Number(params.dayNumber);

  if (!Number.isInteger(dayNumber) || dayNumber < 1 || dayNumber > 10) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold">Invalid Day</h1>
          <Link href="/lessons" className="mt-4 inline-block text-blue-600">
            Back to Lessons
          </Link>
        </div>
      </main>
    );
  }`;

if (!code.includes(oldCode)) throw new Error("Target code not found.");

code = code.replace(oldCode, newCode);
fs.writeFileSync(file, code, "utf8");

console.log("Day number validation added!");