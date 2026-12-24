// A minimal zip writer (deflate, no folders), so a release needs no extra tool or library.
import { deflateRawSync } from "node:zlib";

const record = (...fields: [size: 2 | 4, value: number][]) => {
  const out = Buffer.alloc(fields.reduce((sum, [size]) => sum + size, 0));
  let at = 0;
  for (const [size, value] of fields) at = size === 2 ? out.writeUInt16LE(value, at) : out.writeUInt32LE(value >>> 0, at);
  return out;
};

export function zip(files: Record<string, Uint8Array>, when = new Date()): Uint8Array {
  const time = (when.getHours() << 11) | (when.getMinutes() << 5) | (when.getSeconds() >> 1);
  const date = ((when.getFullYear() - 1980) << 9) | ((when.getMonth() + 1) << 5) | when.getDate();
  const body: Buffer[] = [];
  const index: Buffer[] = [];
  let offset = 0;
  for (const [name, bytes] of Object.entries(files)) {
    const label = Buffer.from(name);
    const packed = deflateRawSync(bytes);
    // Version, UTF-8 flag, method 8 (deflate), time, date, checksum, sizes, name length, no extra field.
    const shared: [2 | 4, number][] = [[2, 20], [2, 0x800], [2, 8], [2, time], [2, date], [4, Bun.hash.crc32(bytes)], [4, packed.length], [4, bytes.length], [2, label.length], [2, 0]];
    const local = Buffer.concat([record([4, 0x04034b50], ...shared), label, packed]);
    index.push(Buffer.concat([record([4, 0x02014b50], [2, 20], ...shared, [2, 0], [2, 0], [2, 0], [4, 0], [4, offset]), label]));
    body.push(local);
    offset += local.length;
  }
  const directory = Buffer.concat(index);
  const end = record([4, 0x06054b50], [2, 0], [2, 0], [2, index.length], [2, index.length], [4, directory.length], [4, offset], [2, 0]);
  return Buffer.concat([...body, directory, end]);
}
