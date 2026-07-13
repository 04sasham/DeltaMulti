import { readFile } from "node:fs/promises";

import { analyzeCandidateManifest, parseCandidateAnalyzeManifest } from "./candidateAnalyzeManifest.js";

async function main(): Promise<void> {
  const manifestPath = process.argv[2];
  if (manifestPath === undefined) {
    throw new Error("Usage: candidate-analyze <manifest.json>");
  }

  const manifestJson = (await readFile(manifestPath, "utf8")).replace(/^\uFEFF/, "");
  const manifest = parseCandidateAnalyzeManifest(manifestJson);
  const result = await analyzeCandidateManifest(manifestPath, manifest, async (path) => readFile(path));

  console.log(JSON.stringify(result, null, 2));
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(message);
  process.exitCode = 1;
});

