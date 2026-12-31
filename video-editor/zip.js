// A ZIP of files that are small already (pictures, films): nothing is pressed together, so it takes no time. files: [{ name, blob }] -> Blob.
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
export const crcOf = (bytes) => { let c = 0xffffffff; for (const b of bytes) c = TABLE[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
export async function zip(files, now = new Date()) {
  const out = []; const list = []; let at = 0; const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1); const day = ((Math.max(1980, now.getFullYear()) - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate(); const used = new Set();
  for (const { name, blob } of files) {
    let own = name; for (let i = 2; used.has(own); i++) own = name.replace(/(\.[^.]*)?$/, (end) => `-${i}${end}`); used.add(own);
    const title = new TextEncoder().encode(own); const crc = crcOf(new Uint8Array(await blob.arrayBuffer())); const same = [20, 0x0800, 0, time, day]; const head = new DataView(new ArrayBuffer(30)); head.setUint32(0, 0x04034b50, true); same.forEach((v, i) => head.setUint16(4 + i * 2, v, true)); head.setUint32(14, crc, true); head.setUint32(18, blob.size, true); head.setUint32(22, blob.size, true); head.setUint16(26, title.length, true);
    const row = new DataView(new ArrayBuffer(46)); row.setUint32(0, 0x02014b50, true); row.setUint16(4, 20, true); same.forEach((v, i) => row.setUint16(6 + i * 2, v, true)); row.setUint32(16, crc, true); row.setUint32(20, blob.size, true); row.setUint32(24, blob.size, true); row.setUint16(28, title.length, true); row.setUint32(42, at, true); list.push(row.buffer, title); out.push(head.buffer, title, blob); at += 30 + title.length + blob.size;
  }
  const long = list.reduce((n, p) => n + p.byteLength, 0); const end = new DataView(new ArrayBuffer(22)); end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, long, true); end.setUint32(16, at, true); return new Blob([...out, ...list, end.buffer], { type: 'application/zip' });
}
