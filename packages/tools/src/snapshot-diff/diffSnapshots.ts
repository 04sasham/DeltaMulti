import { type DiffWidth, type SnapshotChange, SnapshotDiffError, type SnapshotDiffOptions } from "./types.js";

export function diffSnapshots(
  before: Uint8Array,
  after: Uint8Array,
  options: SnapshotDiffOptions,
): readonly SnapshotChange[] {
  if (before.byteLength !== after.byteLength) {
    throw new SnapshotDiffError(
      `snapshot sizes differ: before=${before.byteLength}, after=${after.byteLength}`,
    );
  }

  const widthBytes = widthToBytes(options.width);
  const changes: SnapshotChange[] = [];
  const maxChanges = options.maxChanges ?? Number.POSITIVE_INFINITY;

  for (let offset = 0; offset + widthBytes <= before.byteLength; offset += widthBytes) {
    const beforeValue = readValue(before, offset, options.width);
    const afterValue = readValue(after, offset, options.width);

    if (beforeValue !== afterValue) {
      changes.push({
        after: afterValue,
        before: beforeValue,
        delta: afterValue - beforeValue,
        offset,
        width: options.width,
      });

      if (changes.length >= maxChanges) {
        break;
      }
    }
  }

  return changes;
}

export function widthToBytes(width: DiffWidth): number {
  switch (width) {
    case "u8":
      return 1;
    case "u16le":
      return 2;
    case "u32le":
      return 4;
  }
}

function readValue(bytes: Uint8Array, offset: number, width: DiffWidth): number {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  switch (width) {
    case "u8":
      return view.getUint8(offset);
    case "u16le":
      return view.getUint16(offset, true);
    case "u32le":
      return view.getUint32(offset, true);
  }
}
