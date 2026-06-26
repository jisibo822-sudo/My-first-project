import {
  existsSync,
  copyFileSync,
  mkdirSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";

const distDirectory = "dist";

const copyDirectory = (source, destination) => {
  mkdirSync(destination, { recursive: true });

  for (const entry of readdirSync(source, { withFileTypes: true })) {
    const sourcePath = join(source, entry.name);
    const destinationPath = join(destination, entry.name);

    if (entry.isDirectory()) {
      copyDirectory(sourcePath, destinationPath);
      continue;
    }

    if (entry.isFile()) {
      mkdirSync(dirname(destinationPath), { recursive: true });
      copyFileSync(sourcePath, destinationPath);
    }
  }
};

if (existsSync(distDirectory)) {
  rmSync(distDirectory, { recursive: true, force: true });
}

mkdirSync(distDirectory, { recursive: true });
copyDirectory("public", distDirectory);
copyDirectory("src", join(distDirectory, "src"));

writeFileSync(
  join(distDirectory, "BUILD_INFO.txt"),
  [
    "Phase 2.17 learning evidence package and audit timeline read-model build",
    `Built at: ${new Date().toISOString()}`,
    "Contains UI shell, module boundaries, simulated login context, authenticated tenant reads, RBAC checks, mock channels, WeCom mock inbound conversion, mock manual reply writes, merchant material mock retrieval context, mock AI suggestion drafts, local Mock Hooks safety results, learning proposal reviews, application-before change previews, final-confirmation apply requests, final confirmation audit locks, learning evidence packages, block reasons, usage summaries, audit entries, and tenant security tests.",
  ].join("\n"),
);

console.log(`Build complete: ${distDirectory}`);
