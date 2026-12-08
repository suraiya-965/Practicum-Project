const fs = require("fs");

const file = "src/app/lessons/day/[dayNumber]/page.tsx";
let code = fs.readFileSync(file, "utf8");

function replaceOnce(oldText, newText) {
  if (!code.includes(oldText)) {
    throw new Error("Could not find: " + oldText);
  }
  code = code.replace(oldText, newText);
}

replaceOnce(
  'import { useEffect, useState } from "react";',
  'import { useEffect, useState } from "react";' + "\n" +
  'import { useParams } from "next/navigation";'
);

replaceOnce(
  "export default function DayOnePage() {",
  'export default function DayPage() {' + "\n" +
  '  const params = useParams<{ dayNumber: string }>();' + "\n" +
  '  const dayNumber = Number(params.dayNumber);'
);

replaceOnce(
  '${API_URL}/lesson/1/day/1',
  '${API_URL}/lesson/1/day/${dayNumber}'
);

replaceOnce(
  '${API_URL}/progress/lesson/1/day/1',
  '${API_URL}/progress/lesson/1/day/${dayNumber}'
);

replaceOnce(
  '        LESSON 1 · DAY 1',
  '        LESSON 1 · DAY {dayNumber}'
);

replaceOnce(
  '  }, []);',
  '  }, [dayNumber]);'
);

fs.writeFileSync(file, code, "utf8");

console.log("Dynamic Day route updated successfully!");