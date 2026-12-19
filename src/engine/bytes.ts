import type { PacketField, PacketLayer } from '../types/protocol';

/** Parse a space-separated hex string into a Uint8Array. */
export function parseHex(hex: string): Uint8Array {
  const clean = hex.replace(/[^0-9a-fA-F]/g, '');
  const len = Math.floor(clean.length / 2);
  const out = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

/** Format a Uint8Array as uppercase space-separated hex pairs. */
export function formatHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).toUpperCase().padStart(2, '0'))
    .join(' ');
}

/** Compute RFC 1071 16-bit one's complement Internet checksum. */
export function internetChecksum(bytes: Uint8Array): number {
  let sum = 0;
  for (let i = 0; i < bytes.length; i += 2) {
    const hi = bytes[i];
    const lo = i + 1 < bytes.length ? bytes[i + 1] : 0;
    sum += (hi << 8) | lo;
  }
  while (sum >> 16) {
    sum = (sum & 0xffff) + (sum >> 16);
  }
  return ~sum & 0xffff;
}

/** Format 16-bit integer as 0xXXXX. */
export function hex16(val: number): string {
  return '0x' + (val & 0xffff).toString(16).toUpperCase().padStart(4, '0');
}

/** Convert a field value into a deterministic byte-array slice for synthesis when rawHex is absent. */
function encodeFieldBits(field: PacketField): bigint {
  if (field.hexHint) {
    const cleaned = field.hexHint.replace(/[^0-9a-fA-F]/g, '');
    if (cleaned.length > 0) return BigInt('0x' + cleaned);
  }
  const v = field.value.trim();
  if (/^0x[0-9a-fA-F]+$/i.test(v)) return BigInt(v);
  if (/^\d+$/.test(v)) return BigInt(v);
  // IPv4
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(v)) {
    return v
      .split('.')
      .reduce((acc, part) => (acc << 8n) | BigInt(Math.min(255, Number(part))), 0n);
  }
  // MAC address
  if (/^[0-9a-fA-F]{2}(:[0-9a-fA-F]{2}){5}$/.test(v)) {
    return BigInt('0x' + v.replace(/:/g, ''));
  }
  // Fallback deterministic ASCII packing
  let acc = 0n;
  for (let i = 0; i < Math.min(v.length, 16); i++) {
    acc = (acc << 8n) | BigInt(v.charCodeAt(i) & 0xff);
  }
  return acc;
}

/** Synthesize layer bytes from its field bit layout when explicit rawHex is not provided. */
export function getLayerBytes(layer: PacketLayer): Uint8Array {
  if (layer.rawHex) return parseHex(layer.rawHex);
  const byteLen = Math.max(1, Math.ceil(layer.headerBits / 8));
  const buf = new Uint8Array(byteLen);
  for (const f of layer.fields) {
    const mask = (1n << BigInt(f.bitLength)) - 1n;
    const val = encodeFieldBits(f) & mask;
    for (let i = 0; i < f.bitLength; i++) {
      const bitIndexFromMsb = f.bitLength - 1 - i;
      const bit = Number((val >> BigInt(bitIndexFromMsb)) & 1n);
      const absBit = f.bitOffset + i;
      const byteIdx = Math.floor(absBit / 8);
      const bitInByte = 7 - (absBit % 8);
      if (byteIdx >= 0 && byteIdx < byteLen && bit === 1) {
        buf[byteIdx] |= 1 << bitInByte;
      }
    }
  }
  return buf;
}

/** Returns byte indices touched by a field relative to the layer start. */
export function fieldByteRange(field: PacketField): { start: number; end: number } {
  const start = Math.floor(field.bitOffset / 8);
  const end = Math.floor((field.bitOffset + field.bitLength - 1) / 8);
  return { start, end };
}

/** Format a single byte as 8-bit binary string grouped as 4-4. */
export function byteToBin(b: number): string {
  const s = (b & 0xff).toString(2).padStart(8, '0');
  return s.slice(0, 4) + ' ' + s.slice(4);
}
