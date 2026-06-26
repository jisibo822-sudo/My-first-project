import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const requiredFiles = [
  "AI客服项目开发约束.txt",
  "阶段路线图.txt",
  "数据模型草案.txt",
  "Harness流程.txt",
  "MVP验收标准.txt",
  "package.json",
  "README.md",
  "public/index.html",
  "public/styles.css",
  "src/app/main.js",
  "src/domain/boundaries.js",
  "src/domain/mockDataStore.js",
  "src/domain/security.js",
  "tests/security.test.mjs",
];

const requiredDirectories = [
  "src/app",
  "src/domain",
  "src/adapters",
  "src/harness",
  "src/hooks",
  "src/billing",
  "scripts",
];

const sourceRoots = ["public", "src", "scripts", "tests"];
const forbiddenSecretPatterns = [
  /api[_-]?key\s*[:=]\s*["'][^"']+/i,
  /secret\s*[:=]\s*["'][^"']+/i,
  /password\s*[:=]\s*["'][^"']+/i,
  /token\s*[:=]\s*["'][^"']+/i,
];

const failures = [];

for (const file of requiredFiles) {
  if (!existsSync(file)) {
    failures.push(`Missing required file: ${file}`);
  }
}

for (const directory of requiredDirectories) {
  if (!existsSync(directory) || !statSync(directory).isDirectory()) {
    failures.push(`Missing required directory: ${directory}`);
  }
}

const collectTextFiles = (directory, files = []) => {
  if (!existsSync(directory)) {
    return files;
  }

  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const fullPath = join(directory, entry.name);

    if (entry.isDirectory()) {
      collectTextFiles(fullPath, files);
      continue;
    }

    if (entry.isFile() && /\.(html|css|js|mjs|md|json)$/.test(entry.name)) {
      files.push(fullPath);
    }
  }

  return files;
};

for (const file of sourceRoots.flatMap((root) => collectTextFiles(root))) {
  const content = readFileSync(file, "utf8");

  for (const pattern of forbiddenSecretPatterns) {
    if (pattern.test(content)) {
      failures.push(`Potential hard-coded secret pattern in ${file}`);
    }
  }
}

const packageJson = JSON.parse(readFileSync("package.json", "utf8"));
const requiredScripts = ["dev", "lint", "typecheck", "build", "check"];

for (const scriptName of requiredScripts) {
  if (!packageJson.scripts?.[scriptName]) {
    failures.push(`Missing package script: ${scriptName}`);
  }
}

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exit(1);
}

console.log("Project scaffold lint passed.");
