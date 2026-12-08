const fs = require("fs");

const file = "src/app/lessons/day/[dayNumber]/page.tsx";
let code = fs.readFileSync(file, "utf8");

const validationStart = code.indexOf(
  "  if (!Number.isInteger(dayNumber)"
);

const hooksStart = code.indexOf(
  "  const [words, setWords]"
);

if (validationStart === -1 || hooksStart === -1 || validationStart > hooksStart) {
  throw new Error("Could not safely locate validation block. File unchanged.");
}

// Remove validation block from before useState
code =
  code.slice(0, validationStart) +
  code.slice(hooksStart);

// Insert validation inside useEffect
const effectStart = code.indexOf("  useEffect(() => {");

if (effectStart === -1) {
  throw new Error("useEffect not found. File unchanged.");
}

const insertPosition = effectStart + "  useEffect(() => {".length;

const validation = `
    if (!Number.isInteger(dayNumber) || dayNumber < 1 || dayNumber > 10) {
      setError("Invalid Day. Please select a day between 1 and 10.");
      setLoading(false);
      return;
    }
`;

code =
  code.slice(0, insertPosition) +
  validation +
  code.slice(insertPosition);

fs.writeFileSync(file, code, "utf8");

console.log("React Hooks validation fixed successfully!");