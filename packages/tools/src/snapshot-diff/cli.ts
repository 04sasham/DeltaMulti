import { readFile } from "node:fs/promises";

import { diffSnapshots } from "./diffSnapshots.js";
import { type DiffWidth, type SnapshotDiffOptions } from "./types.js";

interface CliArgs {
  readonly beforePath: string;
  readonly afterPath: string;
  readonly width: DiffWidth;
  readonly maxChanges?: number;
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const [before, after] = await Promise.all([readFile(args.beforePath), readFile(args.afterPath)]);
  const changes = diffSnapshots(before, after, toDiffOptions(args));

  console.log(JSON.stringify({ changes, count: changes.length }, null, 2));
}

function parseArgs(args: readonly string[]): CliArgs {
  const beforePath = args[0];
  const afterPath = args[1];

  if (beforePath === undefined || afterPath === undefined) {
    throw new Error("Usage: snapshot-diff <before.bin> <after.bin> [--width u8|u16le|u32le] [--max N]");
  }

  const maxChanges = parseOptionalInteger(readOption(args, "--max"));
  const width = parseWidth(readOption(args, "--width") ?? "u8");

  if (maxChanges === undefined) {
    return { afterPath, beforePath, width };
  }

  return { afterPath, beforePath, maxChanges, width };
}

function toDiffOptions(args: CliArgs): SnapshotDiffOptions {
  if (args.maxChanges === undefined) {
    return { width: args.width };
  }

  return { maxChanges: args.maxChanges, width: args.width };
}

function readOption(args: readonly string[], name: string): string | undefined {
  const index = args.indexOf(name);
  if (index === -1) {
    return undefined;
  }

  return args[index + 1];
}

function parseWidth(value: string): DiffWidth {
  if (value === "u8" || value === "u16le" || value === "u32le") {
    return value;
  }

  throw new Error(`Unsupported width: ${value}`);
}

function parseOptionalInteger(value: string | undefined): number | undefined {
  if (value === undefined) {
    return undefined;
  }

  const parsed = Number.parseInt(value, 10);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    throw new Error(`Expected positive integer for --max, received ${value}`);
  }

  return parsed;
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(message);
  process.exitCode = 1;
});
