import { readFileSync } from "node:fs";

type WatchWidth = "u8" | "u16le" | "u32le";

interface WatchField {
  readonly label: string;
  readonly offset: number;
  readonly width: WatchWidth;
}

interface WatchOptions {
  readonly fields: readonly WatchField[];
  readonly intervalMs: number;
  readonly path: string;
}

const DEFAULT_INTERVAL_MS = 250;

function parseArgs(args: readonly string[]): WatchOptions {
  const path = args[0];
  if (path === undefined || path.length === 0) {
    throw new Error("usage: ram-watch <snapshot-path> <label:offset:width>... [--interval-ms <ms>]");
  }

  const fields: WatchField[] = [];
  let intervalMs = DEFAULT_INTERVAL_MS;

  for (let index = 1; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--interval-ms") {
      const raw = args[index + 1];
      if (raw === undefined) {
        throw new Error("--interval-ms requires a value");
      }

      intervalMs = parsePositiveInteger(raw, "--interval-ms");
      index += 1;
      continue;
    }

    if (arg === undefined) {
      continue;
    }

    fields.push(parseField(arg));
  }

  if (fields.length === 0) {
    throw new Error("at least one field is required, for example x:1942910:u16le");
  }

  return { fields, intervalMs, path };
}

function parseField(value: string): WatchField {
  const parts = value.split(":");
  if (parts.length !== 3) {
    throw new Error(`invalid field "${value}", expected label:offset:width`);
  }

  const [label, rawOffset, rawWidth] = parts;
  if (label === undefined || label.length === 0) {
    throw new Error(`field label is required: ${value}`);
  }

  if (rawOffset === undefined || rawWidth === undefined) {
    throw new Error(`invalid field "${value}", expected label:offset:width`);
  }

  const width = parseWidth(rawWidth);
  return {
    label,
    offset: parseNonNegativeInteger(rawOffset, `${label}.offset`),
    width,
  };
}

function parseWidth(value: string): WatchWidth {
  switch (value) {
    case "u8":
    case "u16le":
    case "u32le":
      return value;
    default:
      throw new Error(`unsupported width "${value}", expected u8, u16le, or u32le`);
  }
}

function parsePositiveInteger(value: string, label: string): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`${label} must be a positive integer`);
  }

  return parsed;
}

function parseNonNegativeInteger(value: string, label: string): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new Error(`${label} must be a non-negative integer`);
  }

  return parsed;
}

function readValue(bytes: Buffer, field: WatchField): number {
  assertInBounds(bytes, field);
  switch (field.width) {
    case "u8":
      return bytes.readUInt8(field.offset);
    case "u16le":
      return bytes.readUInt16LE(field.offset);
    case "u32le":
      return bytes.readUInt32LE(field.offset);
  }
}

function assertInBounds(bytes: Buffer, field: WatchField): void {
  const widthBytes = field.width === "u8" ? 1 : field.width === "u16le" ? 2 : 4;
  if (field.offset + widthBytes > bytes.length) {
    throw new Error(`${field.label} at ${field.offset} (${field.width}) exceeds snapshot size ${bytes.length}`);
  }
}

function readAll(options: WatchOptions): ReadonlyMap<string, number> {
  const bytes = readFileSync(options.path);
  return new Map(options.fields.map((field) => [field.label, readValue(bytes, field)]));
}

function formatValues(values: ReadonlyMap<string, number>): string {
  return [...values.entries()].map(([label, value]) => `${label}=${value}`).join(" ");
}

function hasChanges(previous: ReadonlyMap<string, number> | undefined, next: ReadonlyMap<string, number>): boolean {
  if (previous === undefined) {
    return true;
  }

  for (const [label, value] of next) {
    if (previous.get(label) !== value) {
      return true;
    }
  }

  return false;
}

function start(options: WatchOptions): void {
  let previous: ReadonlyMap<string, number> | undefined;

  const tick = (): void => {
    const next = readAll(options);
    if (hasChanges(previous, next)) {
      console.log(`${new Date().toISOString()} ${formatValues(next)}`);
      previous = next;
    }
  };

  tick();
  setInterval(tick, options.intervalMs);
}

try {
  start(parseArgs(process.argv.slice(2)));
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
