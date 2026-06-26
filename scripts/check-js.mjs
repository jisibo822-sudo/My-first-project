import { readdirSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const roots = ["scripts", "src", "tests"];
const jsFiles = [];

const collectJavaScriptFiles = (directory) => {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const fullPath = join(directory, entry.name);

    if (entry.isDirectory()) {
      collectJavaScriptFiles(fullPath);
      continue;
    }

    if (entry.isFile() && /\.(mjs|js)$/.test(entry.name)) {
      jsFiles.push(fullPath);
    }
  }
};

roots.forEach(collectJavaScriptFiles);

let hasFailure = false;

for (const file of jsFiles) {
  const result = spawnSync(process.execPath, ["--check", file], {
    encoding: "utf8",
  });

  if (result.status !== 0) {
    hasFailure = true;
    process.stderr.write(result.stderr);
  }
}

if (hasFailure) {
  process.exit(1);
}

console.log(`JS syntax check passed for ${jsFiles.length} files.`);
