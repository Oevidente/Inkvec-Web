import type {
  PaletteSwatch,
  TraceOptions,
  VectorLayer,
  VectorResult,
} from './types';

interface Point {
  x: number;
  y: number;
}

interface ColorBox {
  colors: Array<{ r: number; g: number; b: number; count: number }>;
  rMin: number;
  rMax: number;
  gMin: number;
  gMax: number;
  bMin: number;
  bMax: number;
  totalCount: number;
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((c) => c.toString(16).padStart(2, '0'))
      .join('')
  );
}

function colorDistSq(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return dr * dr + dg * dg + db * db;
}

function detectCornerBackground(
  data: Uint8ClampedArray,
  width: number,
  height: number
): { r: number; g: number; b: number } | null {
  const sampleCoords: Array<[number, number]> = [
    [0, 0],
    [1, 0],
    [0, 1],
    [width - 1, 0],
    [Math.max(0, width - 2), 0],
    [width - 1, Math.min(height - 1, 1)],
    [0, height - 1],
    [Math.min(width - 1, 1), height - 1],
    [0, Math.max(0, height - 2)],
    [width - 1, height - 1],
    [Math.max(0, width - 2), height - 1],
    [width - 1, Math.max(0, height - 2)],
  ];

  const samples: Array<{ r: number; g: number; b: number }> = [];
  for (const [x, y] of sampleCoords) {
    if (x < 0 || y < 0 || x >= width || y >= height) continue;
    const idx = (y * width + x) * 4;
    if (data[idx + 3] >= 128) {
      samples.push({ r: data[idx], g: data[idx + 1], b: data[idx + 2] });
    }
  }

  if (samples.length < 4) return null;

  // Check if at least 75% of corner samples agree within tolerance
  const ref = samples[0];
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let matches = 0;
  for (const s of samples) {
    if (colorDistSq(ref.r, ref.g, ref.b, s.r, s.g, s.b) <= 36 * 36) {
      sumR += s.r;
      sumG += s.g;
      sumB += s.b;
      matches++;
    }
  }

  if (matches >= Math.ceil(samples.length * 0.7)) {
    return {
      r: Math.round(sumR / matches),
      g: Math.round(sumG / matches),
      b: Math.round(sumB / matches),
    };
  }
  return null;
}

function makeColorBox(
  colors: Array<{ r: number; g: number; b: number; count: number }>
): ColorBox {
  let rMin = 255,
    rMax = 0,
    gMin = 255,
    gMax = 0,
    bMin = 255,
    bMax = 0,
    totalCount = 0;
  for (const c of colors) {
    if (c.r < rMin) rMin = c.r;
    if (c.r > rMax) rMax = c.r;
    if (c.g < gMin) gMin = c.g;
    if (c.g > gMax) gMax = c.g;
    if (c.b < bMin) bMin = c.b;
    if (c.b > bMax) bMax = c.b;
    totalCount += c.count;
  }
  return { colors, rMin, rMax, gMin, gMax, bMin, bMax, totalCount };
}

function medianCutPalette(
  data: Uint8ClampedArray,
  opaqueMask: Uint8Array,
  targetColors: number
): Array<{ r: number; g: number; b: number }> {
  // Quantize into 5-bit per channel histogram for ultra-fast deterministic clustering
  const hist = new Map<number, { r: number; g: number; b: number; count: number }>();
  const pixelCount = opaqueMask.length;

  for (let i = 0; i < pixelCount; i++) {
    if (!opaqueMask[i]) continue;
    const p = i * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    const entry = hist.get(key);
    if (entry) {
      entry.r += r;
      entry.g += g;
      entry.b += b;
      entry.count++;
    } else {
      hist.set(key, { r, g, b, count: 1 });
    }
  }

  if (hist.size === 0) return [];

  const distinct: Array<{ r: number; g: number; b: number; count: number }> = [];
  for (const entry of hist.values()) {
    distinct.push({
      r: Math.round(entry.r / entry.count),
      g: Math.round(entry.g / entry.count),
      b: Math.round(entry.b / entry.count),
      count: entry.count,
    });
  }

  if (distinct.length <= targetColors) {
    return distinct.map(({ r, g, b }) => ({ r, g, b }));
  }

  const boxes: ColorBox[] = [makeColorBox(distinct)];

  while (boxes.length < targetColors) {
    // Pick box with largest range weighted by pixel count
    let bestIdx = -1;
    let bestScore = -1;
    for (let i = 0; i < boxes.length; i++) {
      const box = boxes[i];
      if (box.colors.length < 2) continue;
      const range = Math.max(
        box.rMax - box.rMin,
        box.gMax - box.gMin,
        box.bMax - box.bMin
      );
      const score = range * Math.sqrt(box.totalCount);
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    if (bestIdx === -1) break;

    const box = boxes.splice(bestIdx, 1)[0];
    const rRange = box.rMax - box.rMin;
    const gRange = box.gMax - box.gMin;
    const bRange = box.bMax - box.bMin;

    const channel: 'r' | 'g' | 'b' =
      rRange >= gRange && rRange >= bRange
        ? 'r'
        : gRange >= bRange
        ? 'g'
        : 'b';

    box.colors.sort((a, b) => a[channel] - b[channel]);

    const halfCount = box.totalCount / 2;
    let running = 0;
    let splitIdx = 1;
    for (let i = 0; i < box.colors.length - 1; i++) {
      running += box.colors[i].count;
      splitIdx = i + 1;
      if (running >= halfCount) break;
    }

    const left = box.colors.slice(0, splitIdx);
    const right = box.colors.slice(splitIdx);
    if (left.length > 0) boxes.push(makeColorBox(left));
    if (right.length > 0) boxes.push(makeColorBox(right));
  }

  return boxes.map((box) => {
    let r = 0,
      g = 0,
      b = 0;
    for (const c of box.colors) {
      r += c.r * c.count;
      g += c.g * c.count;
      b += c.b * c.count;
    }
    return {
      r: Math.round(r / box.totalCount),
      g: Math.round(g / box.totalCount),
      b: Math.round(b / box.totalCount),
    };
  });
}

function removeSmallComponents(
  mask: Uint8Array,
  width: number,
  height: number,
  minArea: number
): void {
  if (minArea <= 1) return;
  const n = width * height;
  const visited = new Uint8Array(n);
  const queue = new Int32Array(n);

  for (let i = 0; i < n; i++) {
    if (!mask[i] || visited[i]) continue;
    let head = 0;
    let tail = 0;
    queue[tail++] = i;
    visited[i] = 1;

    while (head < tail) {
      const curr = queue[head++];
      const x = curr % width;
      const y = (curr / width) | 0;

      if (x > 0) {
        const next = curr - 1;
        if (mask[next] && !visited[next]) {
          visited[next] = 1;
          queue[tail++] = next;
        }
      }
      if (x + 1 < width) {
        const next = curr + 1;
        if (mask[next] && !visited[next]) {
          visited[next] = 1;
          queue[tail++] = next;
        }
      }
      if (y > 0) {
        const next = curr - width;
        if (mask[next] && !visited[next]) {
          visited[next] = 1;
          queue[tail++] = next;
        }
      }
      if (y + 1 < height) {
        const next = curr + width;
        if (mask[next] && !visited[next]) {
          visited[next] = 1;
          queue[tail++] = next;
        }
      }
    }

    if (tail < minArea) {
      for (let k = 0; k < tail; k++) {
        mask[queue[k]] = 0;
      }
    }
  }
}

/**
 * Exact directed boundary tracing on pixel grid corners (0..width, 0..height).
 * Produces simple closed loops for both outer boundaries and inner holes.
 */
function traceMaskContours(
  mask: Uint8Array,
  width: number,
  height: number
): Point[][] {
  // Direction encodings: 0=Right (+x), 1=Down (+y), 2=Left (-x), 3=Up (-y)
  const stride = width + 1;
  // Store outgoing directed edges per vertex as a 4-bit bitmask
  const outEdges = new Uint8Array((width + 1) * (height + 1));

  const isActive = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < width && y < height && mask[y * width + x] === 1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!isActive(x, y)) continue;
      // Top edge: (x, y) -> (x+1, y) [dir 0]
      if (!isActive(x, y - 1)) {
        outEdges[y * stride + x] |= 1 << 0;
      }
      // Right edge: (x+1, y) -> (x+1, y+1) [dir 1]
      if (!isActive(x + 1, y)) {
        outEdges[y * stride + (x + 1)] |= 1 << 1;
      }
      // Bottom edge: (x+1, y+1) -> (x, y+1) [dir 2]
      if (!isActive(x, y + 1)) {
        outEdges[(y + 1) * stride + (x + 1)] |= 1 << 2;
      }
      // Left edge: (x, y+1) -> (x, y) [dir 3]
      if (!isActive(x - 1, y)) {
        outEdges[(y + 1) * stride + x] |= 1 << 3;
      }
    }
  }

  const dx = [1, 0, -1, 0];
  const dy = [0, 1, 0, -1];
  const loops: Point[][] = [];

  for (let sy = 0; sy <= height; sy++) {
    for (let sx = 0; sx <= width; sx++) {
      const startKey = sy * stride + sx;
      while (outEdges[startKey] !== 0) {
        // Pick lowest available direction bit
        let dir = 0;
        while ((outEdges[startKey] & (1 << dir)) === 0) dir++;

        const rawLoop: Point[] = [];
        let vx = sx;
        let vy = sy;
        let currDir = dir;

        // Walk until we close back at start vertex & no more matching turn or closed
        const maxSteps = (width + 1) * (height + 1) * 4;
        let steps = 0;
        while (steps++ < maxSteps) {
          const vKey = vy * stride + vx;
          if ((outEdges[vKey] & (1 << currDir)) === 0) break;

          // Consume edge
          outEdges[vKey] &= ~(1 << currDir);
          rawLoop.push({ x: vx, y: vy });

          vx += dx[currDir];
          vy += dy[currDir];

          if (vx === sx && vy === sy) {
            // Check if there's an unvisited turn, wait—if we closed back to start and starting edge is consumed, loop is complete!
            // If vertex has another outgoing edge, that's a separate touching loop we'll visit in the outer while loop.
            const nextAvail = outEdges[vy * stride + vx];
            // Only continue if currDir-turn isn't back at start loop closure
            if ((nextAvail & (1 << ((currDir + 1) & 3))) === 0 &&
                (nextAvail & (1 << currDir)) === 0 &&
                (nextAvail & (1 << ((currDir + 3) & 3))) === 0) {
              break;
            }
            // If we returned to start with the initial direction available? No, initial edge is consumed.
            // Stop cleanly when returning to start vertex to avoid merging figure-8 saddles.
            break;
          }

          const nextKey = vy * stride + vx;
          const avail = outEdges[nextKey];
          // Prefer turning right (relative to active pixel on the right): (currDir + 1) -> currDir -> (currDir + 3) -> (currDir + 2)
          const rightTurn = (currDir + 1) & 3;
          const straight = currDir;
          const leftTurn = (currDir + 3) & 3;
          const uTurn = (currDir + 2) & 3;

          if (avail & (1 << rightTurn)) currDir = rightTurn;
          else if (avail & (1 << straight)) currDir = straight;
          else if (avail & (1 << leftTurn)) currDir = leftTurn;
          else if (avail & (1 << uTurn)) currDir = uTurn;
          else break;
        }

        if (rawLoop.length >= 4) {
          loops.push(collapseCollinear(rawLoop));
        }
      }
    }
  }

  return loops;
}

function collapseCollinear(pts: Point[]): Point[] {
  if (pts.length < 3) return pts;
  const out: Point[] = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const curr = pts[i];
    const next = pts[(i + 1) % n];
    const dx1 = curr.x - prev.x;
    const dy1 = curr.y - prev.y;
    const dx2 = next.x - curr.x;
    const dy2 = next.y - curr.y;
    if (dx1 * dy2 - dy1 * dx2 !== 0) {
      out.push(curr);
    }
  }
  return out.length >= 3 ? out : pts;
}

function pointLineDistSq(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    return (p.x - a.x) ** 2 + (p.y - a.y) ** 2;
  }
  const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
  const projX = a.x + t * dx;
  const projY = a.y + t * dy;
  return (p.x - projX) ** 2 + (p.y - projY) ** 2;
}

function douglasPeuckerOpen(pts: Point[], epsSq: number): Point[] {
  if (pts.length <= 2) return pts;
  let maxDistSq = 0;
  let index = 0;
  const first = pts[0];
  const last = pts[pts.length - 1];
  for (let i = 1; i < pts.length - 1; i++) {
    const d = pointLineDistSq(pts[i], first, last);
    if (d > maxDistSq) {
      maxDistSq = d;
      index = i;
    }
  }
  if (maxDistSq > epsSq) {
    const left = douglasPeuckerOpen(pts.slice(0, index + 1), epsSq);
    const right = douglasPeuckerOpen(pts.slice(index), epsSq);
    return left.slice(0, -1).concat(right);
  }
  return [first, last];
}

function simplifyClosedPolygon(pts: Point[], epsilon: number): Point[] {
  if (pts.length <= 4 || epsilon <= 0) return pts;
  // Find two farthest anchor points along loop to split cleanly
  let maxDistSq = -1;
  let splitIdx = 1;
  const anchor = pts[0];
  for (let i = 1; i < pts.length; i++) {
    const d = (pts[i].x - anchor.x) ** 2 + (pts[i].y - anchor.y) ** 2;
    if (d > maxDistSq) {
      maxDistSq = d;
      splitIdx = i;
    }
  }
  const epsSq = epsilon * epsilon;
  const half1 = douglasPeuckerOpen(pts.slice(0, splitIdx + 1), epsSq);
  const half2 = douglasPeuckerOpen(pts.slice(splitIdx).concat([anchor]), epsSq);
  const merged = half1.slice(0, -1).concat(half2.slice(0, -1));
  return merged.length >= 3 ? merged : pts;
}

function fmt(n: number): string {
  const r = Math.round(n * 100) / 100;
  return Number.isInteger(r) ? String(r) : r.toFixed(2).replace(/\.?0+$/, '');
}

function polygonToSvgPath(
  pts: Point[],
  smoothing: number,
  scaleX: number,
  scaleY: number
): { d: string; nodes: number } {
  const scaled = pts.map((p) => ({ x: p.x * scaleX, y: p.y * scaleY }));
  const n = scaled.length;
  if (n < 3) return { d: '', nodes: 0 };

  if (smoothing <= 8) {
    let d = `M ${fmt(scaled[0].x)} ${fmt(scaled[0].y)}`;
    for (let i = 1; i < n; i++) {
      d += ` L ${fmt(scaled[i].x)} ${fmt(scaled[i].y)}`;
    }
    d += ' Z';
    return { d, nodes: n };
  }

  // Smooth corner rounding via quadratic Bezier curves while preserving sharp corners
  const factor = Math.min(0.5, (smoothing / 100) * 0.5);
  // Sharp corner threshold: if cos(angle) > 0.45 (acute/right turn on long edge), keep crisper corner
  let d = '';
  let nodeCount = 0;

  const cornerSegments: Array<{
    inPt: Point;
    ctrl: Point;
    outPt: Point;
    sharp: boolean;
  }> = [];

  for (let i = 0; i < n; i++) {
    const prev = scaled[(i - 1 + n) % n];
    const curr = scaled[i];
    const next = scaled[(i + 1) % n];

    const v1x = prev.x - curr.x;
    const v1y = prev.y - curr.y;
    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const len1 = Math.hypot(v1x, v1y);
    const len2 = Math.hypot(v2x, v2y);

    if (len1 < 0.001 || len2 < 0.001) {
      cornerSegments.push({ inPt: curr, ctrl: curr, outPt: curr, sharp: true });
      continue;
    }

    const dot = (v1x * v2x + v1y * v2y) / (len1 * len2);
    // If angle is acute (< ~65 deg) and smoothing < 75, keep sharper corner
    const isVerySharp = dot > 0.42 && smoothing < 75;
    const t = isVerySharp ? Math.min(0.18, factor * 0.35) : factor;

    const inPt = {
      x: curr.x + (prev.x - curr.x) * t,
      y: curr.y + (prev.y - curr.y) * t,
    };
    const outPt = {
      x: curr.x + (next.x - curr.x) * t,
      y: curr.y + (next.y - curr.y) * t,
    };
    cornerSegments.push({ inPt, ctrl: curr, outPt, sharp: false });
  }

  const first = cornerSegments[0];
  d = `M ${fmt(first.inPt.x)} ${fmt(first.inPt.y)}`;
  nodeCount++;

  for (let i = 0; i < n; i++) {
    const seg = cornerSegments[i];
    if (seg.sharp) {
      d += ` L ${fmt(seg.ctrl.x)} ${fmt(seg.ctrl.y)}`;
      nodeCount++;
    } else {
      d += ` Q ${fmt(seg.ctrl.x)} ${fmt(seg.ctrl.y)} ${fmt(seg.outPt.x)} ${fmt(seg.outPt.y)}`;
      nodeCount += 2;
    }
    const nextSeg = cornerSegments[(i + 1) % n];
    if (
      Math.abs(seg.outPt.x - nextSeg.inPt.x) > 0.05 ||
      Math.abs(seg.outPt.y - nextSeg.inPt.y) > 0.05
    ) {
      d += ` L ${fmt(nextSeg.inPt.x)} ${fmt(nextSeg.inPt.y)}`;
      nodeCount++;
    }
  }
  d += ' Z';
  return { d, nodes: nodeCount };
}

/**
 * Pure, deterministic Raster-to-Vector tracing function.
 * Works directly on RGBA Uint8ClampedArray in both Browser and Node.js tests.
 */
export function traceImageData(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  options: TraceOptions,
  outputWidth: number = width,
  outputHeight: number = height
): VectorResult {
  const startTime =
    typeof performance !== 'undefined' ? performance.now() : Date.now();

  const totalPixels = width * height;
  const opaqueMask = new Uint8Array(totalPixels);

  const cornerBg =
    options.backgroundRemoval === 'auto-corners'
      ? detectCornerBackground(data, width, height)
      : null;

  for (let i = 0; i < totalPixels; i++) {
    const p = i * 4;
    const a = data[p + 3];
    if (a < 128) continue;

    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];

    if (options.backgroundRemoval === 'white') {
      if (r > 238 && g > 238 && b > 238) continue;
    } else if (cornerBg) {
      if (colorDistSq(r, g, b, cornerBg.r, cornerBg.g, cornerBg.b) <= 34 * 34) {
        continue;
      }
    }
    opaqueMask[i] = 1;
  }

  let paletteRgb: Array<{ r: number; g: number; b: number }> = [];
  const labelMap = new Int16Array(totalPixels);
  labelMap.fill(-1);

  if (options.colorMode === 'monochrome') {
    const fgColor = { r: 15, g: 23, b: 42 };
    const bgColor = { r: 255, g: 255, b: 255 };
    const includeLightBg = options.backgroundRemoval === 'none';

    paletteRgb = includeLightBg ? [fgColor, bgColor] : [fgColor];
    for (let i = 0; i < totalPixels; i++) {
      if (!opaqueMask[i]) continue;
      const p = i * 4;
      const lum = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
      if (lum <= options.threshold) {
        labelMap[i] = 0;
      } else if (includeLightBg) {
        labelMap[i] = 1;
      }
    }
  } else if (options.colorMode === 'grayscale') {
    const levels = Math.max(2, Math.min(24, options.colorCount));
    paletteRgb = Array.from({ length: levels }, (_, idx) => {
      const v = Math.round((idx / (levels - 1)) * 255);
      return { r: v, g: v, b: v };
    });
    for (let i = 0; i < totalPixels; i++) {
      if (!opaqueMask[i]) continue;
      const p = i * 4;
      const lum = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
      const bucket = Math.min(
        levels - 1,
        Math.max(0, Math.round((lum / 255) * (levels - 1)))
      );
      labelMap[i] = bucket;
    }
  } else {
    const k = Math.max(2, Math.min(24, options.colorCount));
    paletteRgb = medianCutPalette(data, opaqueMask, k);

    if (paletteRgb.length > 0) {
      // Assign pixels to nearest palette centroid
      for (let i = 0; i < totalPixels; i++) {
        if (!opaqueMask[i]) continue;
        const p = i * 4;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];

        let bestIdx = 0;
        let bestDist = Infinity;
        for (let c = 0; c < paletteRgb.length; c++) {
          const pal = paletteRgb[c];
          const d = colorDistSq(r, g, b, pal.r, pal.g, pal.b);
          if (d < bestDist) {
            bestDist = d;
            bestIdx = c;
          }
        }
        labelMap[i] = bestIdx;
      }
    }
  }

  // Count pixels per palette color
  const counts = new Int32Array(paletteRgb.length);
  let activeOpaquePixels = 0;
  for (let i = 0; i < totalPixels; i++) {
    const lbl = labelMap[i];
    if (lbl >= 0) {
      counts[lbl]++;
      activeOpaquePixels++;
    }
  }

  // Build ordered palette swatches (largest area first)
  const indexedPalette = paletteRgb
    .map((rgb, idx) => ({
      idx,
      rgb,
      hex: rgbToHex(rgb.r, rgb.g, rgb.b),
      count: counts[idx],
    }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count);

  const palette: PaletteSwatch[] = indexedPalette.map((item) => ({
    hex: item.hex,
    r: item.rgb.r,
    g: item.rgb.g,
    b: item.rgb.b,
    pixelCount: item.count,
    percentage:
      activeOpaquePixels > 0
        ? Math.round((item.count / activeOpaquePixels) * 1000) / 10
        : 0,
  }));

  const scaleX = outputWidth / width;
  const scaleY = outputHeight / height;
  const simplifyEpsilon =
    options.optimizePaths ? 0.25 + (options.smoothing / 100) * 1.45 : 0.15;

  const layers: VectorLayer[] = [];
  let totalPaths = 0;
  let totalNodes = 0;

  const mask = new Uint8Array(totalPixels);
  for (const item of indexedPalette) {
    mask.fill(0);
    for (let i = 0; i < totalPixels; i++) {
      if (labelMap[i] === item.idx) mask[i] = 1;
    }

    if (options.speckleFilter > 0) {
      removeSmallComponents(mask, width, height, options.speckleFilter);
    }

    const contours = traceMaskContours(mask, width, height);
    if (contours.length === 0) continue;

    const pathSegments: string[] = [];
    let layerNodes = 0;

    for (const loop of contours) {
      const simplified = simplifyClosedPolygon(loop, simplifyEpsilon);
      if (simplified.length < 3) continue;
      const { d, nodes } = polygonToSvgPath(
        simplified,
        options.smoothing,
        scaleX,
        scaleY
      );
      if (d) {
        pathSegments.push(d);
        layerNodes += nodes;
      }
    }

    if (pathSegments.length > 0) {
      layers.push({
        colorHex: item.hex,
        pathData: pathSegments.join(' '),
        nodeCount: layerNodes,
        pathCount: pathSegments.length,
      });
      totalPaths += pathSegments.length;
      totalNodes += layerNodes;
    }
  }

  const svg = buildSvgFromLayers(
    layers,
    outputWidth,
    outputHeight,
    options.strokeWidth
  );

  const endTime =
    typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    svg,
    width: outputWidth,
    height: outputHeight,
    layers,
    palette,
    totalPaths,
    totalNodes,
    durationMs: Math.max(1, Math.round(endTime - startTime)),
    engineUsed: 'native',
  };
}

export function buildSvgFromLayers(
  layers: VectorLayer[],
  width: number,
  height: number,
  strokeWidth: number = 0,
  hiddenHexes?: Set<string>
): string {
  const pathElements = layers
    .filter((layer) => !hiddenHexes || !hiddenHexes.has(layer.colorHex))
    .map((layer) => {
      const strokeAttr =
        strokeWidth > 0
          ? ` stroke="${layer.colorHex}" stroke-width="${fmt(strokeWidth)}" stroke-linejoin="round"`
          : '';
      return `  <path d="${layer.pathData}" fill="${layer.colorHex}" fill-rule="evenodd"${strokeAttr} />`;
    });

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">`,
    ...pathElements,
    `</svg>`,
  ].join('\n');
}
