export type Brand<TValue, TBrand extends string> = TValue & { readonly __brand: TBrand };

export type MemoryAddress = Brand<number, "MemoryAddress">;

export type Byte = Brand<number, "Byte">;

export type Uint16 = Brand<number, "Uint16">;

export type Uint32 = Brand<number, "Uint32">;

export const enum AddressSpace {
  RawMainRamOffset = "rawMainRamOffset",
  Arm9Bus = "arm9Bus",
  Arm7Bus = "arm7Bus",
}

export const enum MemoryAccess {
  ReadOnly = "readOnly",
  ReadWrite = "readWrite",
}

export interface MemoryRegion {
  readonly name: string;
  readonly addressSpace: AddressSpace;
  readonly start: MemoryAddress;
  readonly size: number;
  readonly access: MemoryAccess;
}

export interface MemoryProvider {
  readonly addressSpace: AddressSpace;
  readonly region: MemoryRegion;

  read8(address: MemoryAddress): Byte;
  read16(address: MemoryAddress): Uint16;
  read32(address: MemoryAddress): Uint32;

  write8(address: MemoryAddress, value: Byte): void;
  write16(address: MemoryAddress, value: Uint16): void;
  write32(address: MemoryAddress, value: Uint32): void;

  snapshot(): Uint8Array;
}

export class MemoryAccessError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = "MemoryAccessError";
  }
}

export function memoryAddress(value: number): MemoryAddress {
  assertUnsignedInteger(value, "memory address");
  return value as MemoryAddress;
}

export function byte(value: number): Byte {
  assertUnsignedInteger(value, "byte");
  if (value > 0xff) {
    throw new RangeError(`byte must be <= 0xff, received ${value}`);
  }

  return value as Byte;
}

export function uint16(value: number): Uint16 {
  assertUnsignedInteger(value, "uint16");
  if (value > 0xffff) {
    throw new RangeError(`uint16 must be <= 0xffff, received ${value}`);
  }

  return value as Uint16;
}

export function uint32(value: number): Uint32 {
  assertUnsignedInteger(value, "uint32");
  if (value > 0xffffffff) {
    throw new RangeError(`uint32 must be <= 0xffffffff, received ${value}`);
  }

  return value as Uint32;
}

function assertUnsignedInteger(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${label} must be a non-negative safe integer, received ${value}`);
  }
}
