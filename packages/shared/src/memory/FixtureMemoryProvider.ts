import {
  AddressSpace,
  MemoryAccess,
  MemoryAccessError,
  type Byte,
  type MemoryAddress,
  type MemoryProvider,
  type MemoryRegion,
  type Uint16,
  type Uint32,
  byte,
  memoryAddress,
  uint16,
  uint32,
} from "./types.js";

export interface FixtureMemoryProviderOptions {
  readonly name: string;
  readonly addressSpace: AddressSpace;
  readonly start?: MemoryAddress;
  readonly access?: MemoryAccess;
  readonly bytes: Uint8Array;
}

export class FixtureMemoryProvider implements MemoryProvider {
  public readonly addressSpace: AddressSpace;
  public readonly region: MemoryRegion;

  private readonly memory: Uint8Array;

  public constructor(options: FixtureMemoryProviderOptions) {
    this.addressSpace = options.addressSpace;
    this.memory = new Uint8Array(options.bytes);

    this.region = {
      access: options.access ?? MemoryAccess.ReadWrite,
      addressSpace: options.addressSpace,
      name: options.name,
      size: this.memory.length,
      start: options.start ?? memoryAddress(0),
    };
  }

  public read8(address: MemoryAddress): Byte {
    const offset = this.offsetFor(address, 1);
    return byte(this.memory[offset] ?? 0);
  }

  public read16(address: MemoryAddress): Uint16 {
    const offset = this.offsetFor(address, 2);
    return uint16(this.dataView().getUint16(offset, true));
  }

  public read32(address: MemoryAddress): Uint32 {
    const offset = this.offsetFor(address, 4);
    return uint32(this.dataView().getUint32(offset, true));
  }

  public write8(address: MemoryAddress, value: Byte): void {
    this.assertWritable();
    const offset = this.offsetFor(address, 1);
    this.memory[offset] = value;
  }

  public write16(address: MemoryAddress, value: Uint16): void {
    this.assertWritable();
    const offset = this.offsetFor(address, 2);
    this.dataView().setUint16(offset, value, true);
  }

  public write32(address: MemoryAddress, value: Uint32): void {
    this.assertWritable();
    const offset = this.offsetFor(address, 4);
    this.dataView().setUint32(offset, value, true);
  }

  public snapshot(): Uint8Array {
    return new Uint8Array(this.memory);
  }

  private offsetFor(address: MemoryAddress, width: number): number {
    const relativeAddress = address - this.region.start;

    if (relativeAddress < 0 || relativeAddress + width > this.memory.length) {
      throw new MemoryAccessError(
        `memory access out of bounds: address=${address}, width=${width}, region=${this.region.name}`,
      );
    }

    return relativeAddress;
  }

  private assertWritable(): void {
    if (this.region.access === MemoryAccess.ReadOnly) {
      throw new MemoryAccessError(`memory region is read-only: ${this.region.name}`);
    }
  }

  private dataView(): DataView {
    return new DataView(this.memory.buffer, this.memory.byteOffset, this.memory.byteLength);
  }
}
