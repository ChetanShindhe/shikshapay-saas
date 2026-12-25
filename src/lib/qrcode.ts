/**
 * Pure TypeScript ISO/IEC 18004 QR Code encoder (Byte mode, ECC Level M, Versions 1–12).
 * Zero external dependencies — encodes UTF-8 strings up to 287 bytes into a boolean matrix.
 */

interface VersionSpec {
  version: number;
  maxBytes: number;
  totalDataCodewords: number;
  ecPerBlock: number;
  g1Blocks: number;
  g1Data: number;
  g2Blocks: number;
  g2Data: number;
  remainderBits: number;
  alignCoords: number[];
}

const VERSION_SPECS_M: VersionSpec[] = [
  { version: 1, maxBytes: 14, totalDataCodewords: 16, ecPerBlock: 10, g1Blocks: 1, g1Data: 16, g2Blocks: 0, g2Data: 0, remainderBits: 0, alignCoords: [] },
  { version: 2, maxBytes: 26, totalDataCodewords: 28, ecPerBlock: 16, g1Blocks: 1, g1Data: 28, g2Blocks: 0, g2Data: 0, remainderBits: 7, alignCoords: [6, 18] },
  { version: 3, maxBytes: 42, totalDataCodewords: 44, ecPerBlock: 26, g1Blocks: 1, g1Data: 44, g2Blocks: 0, g2Data: 0, remainderBits: 7, alignCoords: [6, 22] },
  { version: 4, maxBytes: 62, totalDataCodewords: 64, ecPerBlock: 18, g1Blocks: 2, g1Data: 32, g2Blocks: 0, g2Data: 0, remainderBits: 7, alignCoords: [6, 26] },
  { version: 5, maxBytes: 84, totalDataCodewords: 86, ecPerBlock: 24, g1Blocks: 2, g1Data: 43, g2Blocks: 0, g2Data: 0, remainderBits: 7, alignCoords: [6, 30] },
  { version: 6, maxBytes: 106, totalDataCodewords: 108, ecPerBlock: 16, g1Blocks: 4, g1Data: 27, g2Blocks: 0, g2Data: 0, remainderBits: 7, alignCoords: [6, 34] },
  { version: 7, maxBytes: 122, totalDataCodewords: 124, ecPerBlock: 18, g1Blocks: 4, g1Data: 31, g2Blocks: 0, g2Data: 0, remainderBits: 0, alignCoords: [6, 22, 38] },
  { version: 8, maxBytes: 152, totalDataCodewords: 154, ecPerBlock: 22, g1Blocks: 2, g1Data: 38, g2Blocks: 2, g2Data: 39, remainderBits: 0, alignCoords: [6, 24, 42] },
  { version: 9, maxBytes: 180, totalDataCodewords: 182, ecPerBlock: 22, g1Blocks: 3, g1Data: 36, g2Blocks: 2, g2Data: 37, remainderBits: 0, alignCoords: [6, 26, 46] },
  { version: 10, maxBytes: 213, totalDataCodewords: 216, ecPerBlock: 26, g1Blocks: 4, g1Data: 43, g2Blocks: 1, g2Data: 44, remainderBits: 0, alignCoords: [6, 28, 50] },
  { version: 11, maxBytes: 251, totalDataCodewords: 254, ecPerBlock: 30, g1Blocks: 1, g1Data: 50, g2Blocks: 4, g2Data: 51, remainderBits: 0, alignCoords: [6, 30, 54] },
  { version: 12, maxBytes: 287, totalDataCodewords: 290, ecPerBlock: 22, g1Blocks: 6, g1Data: 36, g2Blocks: 2, g2Data: 37, remainderBits: 0, alignCoords: [6, 32, 58] },
];

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_EXP[i + 255] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function buildRsGenerator(ecCount: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < ecCount; i++) {
    const next = new Uint8Array(poly.length + 1);
    const root = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
  }
  return poly;
}

function computeEcBytes(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = buildRsGenerator(ecCount);
  const msg = new Uint8Array(data.length + ecCount);
  msg.set(data, 0);
  for (let i = 0; i < data.length; i++) {
    const factor = msg[i];
    if (factor !== 0) {
      for (let j = 0; j < gen.length; j++) {
        msg[i + j] ^= gfMul(gen[j], factor);
      }
    }
  }
  return msg.slice(data.length);
}

function encodeDataCodewords(bytes: Uint8Array, spec: VersionSpec): Uint8Array {
  const bits: number[] = [];
  const pushBits = (val: number, count: number) => {
    for (let i = count - 1; i >= 0; i--) {
      bits.push((val >> i) & 1);
    }
  };

  pushBits(0b0100, 4);
  pushBits(bytes.length, spec.version <= 9 ? 8 : 16);
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    pushBits(b, 8);
  }

  const maxBits = spec.totalDataCodewords * 8;
  const terminatorLen = Math.min(4, maxBits - bits.length);
  for (let i = 0; i < terminatorLen; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const codewords = new Uint8Array(spec.totalDataCodewords);
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let b = 0; b < 8; b++) {
      byte = (byte << 1) | bits[i + b];
    }
    codewords[i >> 3] = byte;
  }

  let padIndex = bits.length >> 3;
  let padToggle = 0;
  while (padIndex < spec.totalDataCodewords) {
    codewords[padIndex++] = padToggle === 0 ? 0xec : 0x11;
    padToggle ^= 1;
  }
  return codewords;
}

function interleaveCodewords(dataCodewords: Uint8Array, spec: VersionSpec): Uint8Array {
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  let offset = 0;

  for (let i = 0; i < spec.g1Blocks; i++) {
    const block = dataCodewords.slice(offset, offset + spec.g1Data);
    offset += spec.g1Data;
    dataBlocks.push(block);
    ecBlocks.push(computeEcBytes(block, spec.ecPerBlock));
  }
  for (let i = 0; i < spec.g2Blocks; i++) {
    const block = dataCodewords.slice(offset, offset + spec.g2Data);
    offset += spec.g2Data;
    dataBlocks.push(block);
    ecBlocks.push(computeEcBytes(block, spec.ecPerBlock));
  }

  const totalCodewords = spec.totalDataCodewords + (spec.g1Blocks + spec.g2Blocks) * spec.ecPerBlock;
  const out = new Uint8Array(totalCodewords);
  let idx = 0;
  const maxDataLen = Math.max(spec.g1Data, spec.g2Blocks > 0 ? spec.g2Data : 0);

  for (let col = 0; col < maxDataLen; col++) {
    for (const block of dataBlocks) {
      if (col < block.length) out[idx++] = block[col];
    }
  }
  for (let col = 0; col < spec.ecPerBlock; col++) {
    for (const block of ecBlocks) {
      out[idx++] = block[col];
    }
  }
  return out;
}

function computeFormatBitsM(mask: number): number {
  const data = mask & 0b111; // ECC Level M = 00
  let rem = data << 10;
  for (let bit = 14; bit >= 10; bit--) {
    if ((rem >> bit) & 1) {
      rem ^= 0x537 << (bit - 10);
    }
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function computeVersionBits(version: number): number {
  let rem = version << 12;
  for (let bit = 17; bit >= 12; bit--) {
    if ((rem >> bit) & 1) {
      rem ^= 0x1f25 << (bit - 12);
    }
  }
  return (version << 12) | rem;
}

function isMaskBit(mask: number, r: number, c: number): boolean {
  switch (mask) {
    case 0:
      return (r + c) % 2 === 0;
    case 1:
      return r % 2 === 0;
    case 2:
      return c % 3 === 0;
    case 3:
      return (r + c) % 3 === 0;
    case 4:
      return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5:
      return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6:
      return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    default:
      return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
  }
}

function evaluatePenalty(grid: boolean[][]): number {
  const n = grid.length;
  let penalty = 0;

  const scoreLine = (getter: (i: number) => boolean) => {
    let runColor = getter(0);
    let runLen = 1;
    for (let i = 1; i < n; i++) {
      const cur = getter(i);
      if (cur === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = cur;
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);

    for (let i = 0; i <= n - 11; i++) {
      const p1 =
        getter(i) &&
        !getter(i + 1) &&
        getter(i + 2) &&
        getter(i + 3) &&
        getter(i + 4) &&
        !getter(i + 5) &&
        getter(i + 6) &&
        !getter(i + 7) &&
        !getter(i + 8) &&
        !getter(i + 9) &&
        !getter(i + 10);
      const p2 =
        !getter(i) &&
        !getter(i + 1) &&
        !getter(i + 2) &&
        !getter(i + 3) &&
        getter(i + 4) &&
        !getter(i + 5) &&
        getter(i + 6) &&
        getter(i + 7) &&
        getter(i + 8) &&
        !getter(i + 9) &&
        getter(i + 10);
      if (p1 || p2) penalty += 40;
    }
  };

  for (let r = 0; r < n; r++) scoreLine((c) => grid[r][c]);
  for (let c = 0; c < n; c++) scoreLine((r) => grid[r][c]);

  let darkCount = 0;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (grid[r][c]) darkCount++;
      if (
        r < n - 1 &&
        c < n - 1 &&
        grid[r][c] === grid[r][c + 1] &&
        grid[r][c] === grid[r + 1][c] &&
        grid[r][c] === grid[r + 1][c + 1]
      ) {
        penalty += 3;
      }
    }
  }

  const darkPct = (darkCount * 100) / (n * n);
  penalty += Math.floor(Math.abs(darkPct - 50) / 5) * 10;
  return penalty;
}

/** Generates a QR boolean matrix (`true` = dark module) for the input text, or `null` if over capacity. */
export function generateQrMatrix(text: string): boolean[][] | null {
  const bytes = new TextEncoder().encode(text);
  const spec = VERSION_SPECS_M.find((v) => bytes.length <= v.maxBytes);
  if (!spec) return null;

  const size = 17 + 4 * spec.version;
  const dataCodewords = encodeDataCodewords(bytes, spec);
  const fullCodewords = interleaveCodewords(dataCodewords, spec);
  const totalBits = fullCodewords.length * 8 + spec.remainderBits;

  const modules: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
  const reserved: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const setModule = (r: number, c: number, dark: boolean) => {
    modules[r][c] = dark;
    reserved[r][c] = true;
  };

  // Finder patterns + 1-module white separators
  const placeFinder = (top: number, left: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const dark =
          dr >= 0 &&
          dr <= 6 &&
          dc >= 0 &&
          dc <= 6 &&
          (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setModule(r, c, dark);
      }
    }
  };
  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i <= size - 9; i++) {
    const dark = i % 2 === 0;
    setModule(6, i, dark);
    setModule(i, 6, dark);
  }

  // Alignment patterns (skipping corners overlapping finder patterns)
  for (const cr of spec.alignCoords) {
    for (const cc of spec.alignCoords) {
      const overlapsFinder =
        (cr <= 8 && cc <= 8) ||
        (cr <= 8 && cc >= size - 9) ||
        (cr >= size - 9 && cc <= 8);
      if (overlapsFinder) continue;

      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
          setModule(cr + dr, cc + dc, dark);
        }
      }
    }
  }

  // Dark module
  setModule(size - 8, 8, true);

  // Reserve format info cells
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      reserved[8][i] = true;
      reserved[i][8] = true;
    }
  }
  for (let i = size - 8; i < size; i++) {
    reserved[8][i] = true;
    if (i >= size - 7) reserved[i][8] = true;
  }

  // Version info (Versions 7+)
  if (spec.version >= 7) {
    const verBits = computeVersionBits(spec.version);
    for (let i = 0; i < 18; i++) {
      const dark = ((verBits >> i) & 1) === 1;
      const a = Math.floor(i / 3);
      const b = size - 11 + (i % 3);
      setModule(a, b, dark);
      setModule(b, a, dark);
    }
  }

  // Zig-zag data bit placement
  let bitIdx = 0;
  let upward = true;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (const dc of [0, -1]) {
        const c = col + dc;
        if (!reserved[r][c]) {
          const byteIdx = bitIdx >> 3;
          const bit =
            bitIdx < totalBits && byteIdx < fullCodewords.length
              ? ((fullCodewords[byteIdx] >> (7 - (bitIdx & 7))) & 1) === 1
              : false;
          modules[r][c] = bit;
          bitIdx++;
        }
      }
    }
    upward = !upward;
  }

  // Evaluate all 8 masks and pick lowest penalty
  const writeFormat = (grid: boolean[][], mask: number) => {
    const fmt = computeFormatBitsM(mask);
    const tlCoords: [number, number][] = [
      [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
      [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
    ];
    for (let i = 0; i < 15; i++) {
      const dark = ((fmt >> (14 - i)) & 1) === 1;
      const [r1, c1] = tlCoords[i];
      grid[r1][c1] = dark;

      const r2 = i < 7 ? size - 1 - i : 8;
      const c2 = i < 7 ? 8 : size - 15 + i;
      grid[r2][c2] = dark;
    }
  };

  let bestGrid = modules;
  let bestPenalty = Number.POSITIVE_INFINITY;

  for (let mask = 0; mask < 8; mask++) {
    const candidate = modules.map((row, r) =>
      row.map((val, c) => (reserved[r][c] ? val : isMaskBit(mask, r, c) ? !val : val))
    );
    writeFormat(candidate, mask);
    const penalty = evaluatePenalty(candidate);
    if (penalty < bestPenalty) {
      bestPenalty = penalty;
      bestGrid = candidate;
    }
  }

  return bestGrid;
}
