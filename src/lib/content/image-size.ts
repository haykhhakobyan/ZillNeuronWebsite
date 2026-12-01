/**
 * Reads the pixel size of PNG, WebP and JPEG files from their headers — no image
 * library, no decoding. Used by content validation to confirm that the width and
 * height declared in game.json match the actual file (W06). AVIF and unknown
 * formats return null (size not verified).
 */
import fs from "node:fs";

export interface ImageSize {
  format: "png" | "webp" | "jpeg";
  width: number;
  height: number;
}

export function readImageSize(file: string): ImageSize | null {
  const fd = fs.openSync(file, "r");
  try {
    const head = Buffer.alloc(64);
    fs.readSync(fd, head, 0, 64, 0);
    // PNG: signature + IHDR width/height (big-endian).
    if (head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
      return { format: "png", width: head.readUInt32BE(16), height: head.readUInt32BE(20) };
    }
    // WebP: RIFF....WEBP + VP8 / VP8L / VP8X chunk.
    if (head.toString("ascii", 0, 4) === "RIFF" && head.toString("ascii", 8, 12) === "WEBP") {
      const chunk = head.toString("ascii", 12, 16);
      if (chunk === "VP8X") {
        return { format: "webp", width: 1 + head.readUIntLE(24, 3), height: 1 + head.readUIntLE(27, 3) };
      }
      if (chunk === "VP8L") {
        const bits = head.readUInt32LE(21);
        return { format: "webp", width: 1 + (bits & 0x3fff), height: 1 + ((bits >> 14) & 0x3fff) };
      }
      if (chunk === "VP8 ") {
        return {
          format: "webp",
          width: head.readUInt16LE(26) & 0x3fff,
          height: head.readUInt16LE(28) & 0x3fff,
        };
      }
      return null;
    }
    // JPEG: walk markers to the first start-of-frame segment.
    if (head[0] === 0xff && head[1] === 0xd8) {
      const size = fs.fstatSync(fd).size;
      const buf = Buffer.alloc(Math.min(size, 1024 * 1024));
      fs.readSync(fd, buf, 0, buf.length, 0);
      let offset = 2;
      while (offset + 9 < buf.length) {
        if (buf[offset] !== 0xff) return null;
        const marker = buf[offset + 1] ?? 0;
        const length = buf.readUInt16BE(offset + 2);
        const isSof = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
        if (isSof)
          return {
            format: "jpeg",
            height: buf.readUInt16BE(offset + 5),
            width: buf.readUInt16BE(offset + 7),
          };
        offset += 2 + length;
      }
    }
    return null;
  } finally {
    fs.closeSync(fd);
  }
}
