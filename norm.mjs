// One-pass byte-level E.164 phone normalizer (seven-step spec, 46 codes).
// Reads the single file in the input dir, writes the matching .out file.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

// [calling code, trunk-0 flag, allowed national lengths]
const ROWS = [
  [1, 0, [10]], [20, 1, [8, 9, 10]], [27, 1, [9]], [30, 0, [10]],
  [31, 1, [9]], [32, 1, [8, 9]], [33, 1, [9]], [34, 0, [9]],
  [39, 0, [6, 7, 8, 9, 10, 11]], [40, 1, [9]], [41, 1, [9]],
  [44, 1, [9, 10]], [45, 0, [8]], [46, 1, [7, 8, 9]], [47, 0, [8]],
  [48, 0, [9]], [49, 1, [6, 7, 8, 9, 10, 11]], [51, 1, [8, 9]],
  [52, 0, [10]], [55, 1, [10, 11]], [56, 0, [9]], [60, 1, [8, 9, 10]],
  [61, 1, [9]], [64, 1, [8, 9, 10]], [65, 0, [8]], [66, 1, [8, 9]],
  [81, 1, [9, 10]], [82, 1, [8, 9, 10]], [84, 1, [9, 10]],
  [86, 1, [10, 11]], [90, 1, [10]], [91, 1, [10]], [92, 1, [9, 10]],
  [94, 1, [9]], [212, 1, [9]], [234, 1, [8, 10]], [254, 1, [9]],
  [351, 0, [9]], [353, 1, [7, 8, 9]], [380, 1, [9]], [420, 0, [9]],
  [852, 0, [8]], [886, 1, [8, 9]], [966, 1, [9]], [971, 1, [8, 9]],
  [972, 1, [8, 9]],
];

// Lookup by the first three digits (zero-padded): packed
// codeLen | trunk << 2 | lengthMask << 3 | code << 16. No calling code is a
// prefix of another, so filling every completion of a shorter code is safe.
const TABLE = new Int32Array(1000);
for (let r = 0; r < ROWS.length; r++) {
  const code = ROWS[r][0], trunk = ROWS[r][1], lengths = ROWS[r][2];
  const codeLen = code < 10 ? 1 : code < 100 ? 2 : 3;
  let mask = 0;
  for (let i = 0; i < lengths.length; i++) mask |= 1 << lengths[i];
  const packed = codeLen | (trunk << 2) | (mask << 3) | (code << 16);
  const span = codeLen === 1 ? 100 : codeLen === 2 ? 10 : 1;
  const base = code * span;
  for (let i = 0; i < span; i++) TABLE[base + i] = packed;
}

const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const files = readdirSync(inDir);
let name = "";
for (let i = 0; i < files.length; i++) if (files[i].endsWith(".in")) { name = files[i]; break; }
const buf = readFileSync(inDir + "/" + name);
const out = Buffer.allocUnsafe(buf.length * 8 + 64);
const digits = new Uint8Array(64);
let op = 0;

function invalid() {
  out[op++] = 73; out[op++] = 78; out[op++] = 86; out[op++] = 65;
  out[op++] = 76; out[op++] = 73; out[op++] = 68; out[op++] = 10;
}

// Extension tail at buf[i..end): marker, blanks, 1-6 digits, blanks, end.
function isExtension(i, end) {
  if (buf[i] === 35) i++; // #
  else if ((buf[i] | 32) === 120) i++; // x
  else if ((buf[i] | 32) === 101 && i + 2 < end &&
           (buf[i + 1] | 32) === 120 && (buf[i + 2] | 32) === 116) {
    if (i + 8 < end && (buf[i + 3] | 32) === 101 && (buf[i + 4] | 32) === 110 &&
        (buf[i + 5] | 32) === 115 && (buf[i + 6] | 32) === 105 &&
        (buf[i + 7] | 32) === 111 && (buf[i + 8] | 32) === 110) i += 9; // extension
    else if (i + 3 < end && buf[i + 3] === 46) i += 4; // ext.
    else i += 3; // ext
  } else return false;
  while (i < end && (buf[i] === 32 || buf[i] === 9)) i++;
  let n = 0;
  while (i < end && buf[i] >= 48 && buf[i] <= 57) { i++; n++; }
  if (n < 1 || n > 6) return false;
  while (i < end && (buf[i] === 32 || buf[i] === 9)) i++;
  return i === end;
}

function line(start, end) {
  let nd = 0;
  let plus = false;
  for (let i = start; i < end; i++) {
    const c = buf[i];
    if (c >= 48 && c <= 57) digits[nd++] = c - 48;
    else if (c === 43) { // +
      if (plus || nd > 0) return invalid();
      plus = true;
    } else if (c === 32 || c === 9 || c === 45 || c === 46 || c === 47 || c === 40 || c === 41) {
      // noise
    } else if (c === 35 || (c >= 65 && c <= 90) || (c >= 97 && c <= 122)) {
      if (!isExtension(i, end)) return invalid();
      break;
    } else return invalid();
  }
  if (nd === 0) return invalid();

  let s = 0;
  if (!plus) {
    if (digits[0] === 0 && nd > 1 && digits[1] === 0) s = 2; // 00
    else if (digits[0] === 0 && nd > 2 && digits[1] === 1 && digits[2] === 1) s = 3; // 011
    else if (digits[0] === 0) return invalid();
    else if (nd === 10 && digits[0] >= 2) { // North American national
      out[op++] = 43; out[op++] = 49;
      for (let i = 0; i < 10; i++) out[op++] = digits[i] + 48;
      out[op++] = 10;
      return;
    }
  }
  const packed = TABLE[digits[s] * 100 +
    (s + 1 < nd ? digits[s + 1] * 10 : 0) + (s + 2 < nd ? digits[s + 2] : 0)];
  if (packed === 0) return invalid();
  const codeLen = packed & 3;
  let ns = s + codeLen;
  if ((packed & 4) !== 0 && ns < nd && digits[ns] === 0) ns++; // trunk 0
  const natLen = nd - ns;
  if (natLen < 6 || natLen > 11 || ((packed >> 3) & (1 << natLen)) === 0) return invalid();
  const code = packed >> 16;
  if (code !== 39 && digits[ns] === 0) return invalid();
  if (code === 1 && digits[ns] < 2) return invalid();

  out[op++] = 43;
  for (let i = s; i < s + codeLen; i++) out[op++] = digits[i] + 48;
  for (let i = ns; i < nd; i++) out[op++] = digits[i] + 48;
  out[op++] = 10;
}

let start = 0;
for (let i = 0; i < buf.length; i++) {
  if (buf[i] === 10) {
    let end = i;
    if (end > start && buf[end - 1] === 13) end--;
    line(start, end);
    start = i + 1;
  }
}
if (start < buf.length) {
  let end = buf.length;
  if (buf[end - 1] === 13) end--;
  line(start, end);
}

writeFileSync(outDir + "/" + name.slice(0, -3) + ".out", out.subarray(0, op));
