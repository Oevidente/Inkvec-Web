export interface ParsedSvgPath {
  d: string;
  fill: string;
  stroke: string;
  strokeWidth: number;
  fillRule: 'evenodd' | 'nonzero';
}

export interface ParsedSvgDocument {
  width: number;
  height: number;
  paths: ParsedSvgPath[];
}

export interface PathSegment {
  type: 'M' | 'L' | 'C' | 'Z';
  coords: number[];
}

function parseHexColor(color: string): [number, number, number] | null {
  const trimmed = color.trim().toLowerCase();
  if (!trimmed || trimmed === 'none' || trimmed === 'transparent') return null;

  if (trimmed.startsWith('#')) {
    const hex = trimmed.slice(1);
    if (hex.length === 3) {
      const r = parseInt(hex[0] + hex[0], 16);
      const g = parseInt(hex[1] + hex[1], 16);
      const b = parseInt(hex[2] + hex[2], 16);
      return [r / 255, g / 255, b / 255];
    }
    if (hex.length >= 6) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      return [r / 255, g / 255, b / 255];
    }
  }

  const rgbMatch = trimmed.match(/rgba?\((\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (rgbMatch) {
    return [
      Number(rgbMatch[1]) / 255,
      Number(rgbMatch[2]) / 255,
      Number(rgbMatch[3]) / 255,
    ];
  }

  if (trimmed === 'black') return [0, 0, 0];
  if (trimmed === 'white') return [1, 1, 1];
  return [0, 0, 0];
}

export function extractSvgAttributes(svgText: string): ParsedSvgDocument {
  const viewBoxMatch = svgText.match(/viewBox=["']([^"']+)["']/i);
  const widthMatch = svgText.match(/\bwidth=["']([0-9.]+)/i);
  const heightMatch = svgText.match(/\bheight=["']([0-9.]+)/i);

  let width = widthMatch ? parseFloat(widthMatch[1]) : 512;
  let height = heightMatch ? parseFloat(heightMatch[1]) : 512;

  if (viewBoxMatch) {
    const parts = viewBoxMatch[1].trim().split(/[\s,]+/).map(Number);
    if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
      width = parts[2];
      height = parts[3];
    }
  }

  const paths: ParsedSvgPath[] = [];
  const pathTagRegex = /<path\b([^>]*?)\/?>/gi;
  let match: RegExpExecArray | null;

  while ((match = pathTagRegex.exec(svgText)) !== null) {
    const attrs = match[1];
    const dMatch = attrs.match(/\bd=["']([^"']+)["']/i);
    if (!dMatch) continue;

    const fillMatch = attrs.match(/\bfill=["']([^"']+)["']/i);
    const strokeMatch = attrs.match(/\bstroke=["']([^"']+)["']/i);
    const strokeWidthMatch = attrs.match(/\bstroke-width=["']([0-9.]+)["']/i);
    const fillRuleMatch = attrs.match(/\bfill-rule=["']([^"']+)["']/i);

    paths.push({
      d: dMatch[1],
      fill: fillMatch ? fillMatch[1] : '#000000',
      stroke: strokeMatch ? strokeMatch[1] : 'none',
      strokeWidth: strokeWidthMatch ? parseFloat(strokeWidthMatch[1]) : 0,
      fillRule:
        fillRuleMatch && fillRuleMatch[1].toLowerCase() === 'evenodd'
          ? 'evenodd'
          : 'nonzero',
    });
  }

  return { width, height, paths };
}

/**
 * Converts an SVG path `d` string into absolute M, L, C, Z primitives
 * (converting Q quadratic curves to exact cubic C Beziers).
 */
export function parseSvgPathData(d: string): PathSegment[] {
  const tokens = d.match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?/g);
  if (!tokens) return [];

  const segments: PathSegment[] = [];
  let i = 0;
  let cmd = '';
  let cx = 0;
  let cy = 0;
  let startX = 0;
  let startY = 0;
  let prevCtrlX = 0;
  let prevCtrlY = 0;

  const isCmd = (t: string) => /^[a-zA-Z]$/.test(t);
  const nextNum = () => parseFloat(tokens[i++] ?? '0');

  while (i < tokens.length) {
    if (isCmd(tokens[i])) {
      cmd = tokens[i++];
    } else if (!cmd) {
      break;
    }

    const rel = cmd === cmd.toLowerCase();
    const upper = cmd.toUpperCase();

    if (upper === 'Z') {
      segments.push({ type: 'Z', coords: [] });
      cx = startX;
      cy = startY;
      cmd = '';
      continue;
    }

    if (upper === 'M') {
      const x = nextNum() + (rel ? cx : 0);
      const y = nextNum() + (rel ? cy : 0);
      cx = x;
      cy = y;
      startX = x;
      startY = y;
      segments.push({ type: 'M', coords: [x, y] });
      cmd = rel ? 'l' : 'L';
      continue;
    }

    if (upper === 'L') {
      const x = nextNum() + (rel ? cx : 0);
      const y = nextNum() + (rel ? cy : 0);
      cx = x;
      cy = y;
      segments.push({ type: 'L', coords: [x, y] });
      continue;
    }

    if (upper === 'H') {
      const x = nextNum() + (rel ? cx : 0);
      cx = x;
      segments.push({ type: 'L', coords: [cx, cy] });
      continue;
    }

    if (upper === 'V') {
      const y = nextNum() + (rel ? cy : 0);
      cy = y;
      segments.push({ type: 'L', coords: [cx, cy] });
      continue;
    }

    if (upper === 'Q') {
      const qx = nextNum() + (rel ? cx : 0);
      const qy = nextNum() + (rel ? cy : 0);
      const x = nextNum() + (rel ? cx : 0);
      const y = nextNum() + (rel ? cy : 0);

      // Elevate quadratic (cx,cy)->(qx,qy)->(x,y) to exact cubic Bezier
      const c1x = cx + (2 / 3) * (qx - cx);
      const c1y = cy + (2 / 3) * (qy - cy);
      const c2x = x + (2 / 3) * (qx - x);
      const c2y = y + (2 / 3) * (qy - y);

      segments.push({ type: 'C', coords: [c1x, c1y, c2x, c2y, x, y] });
      prevCtrlX = qx;
      prevCtrlY = qy;
      cx = x;
      cy = y;
      continue;
    }

    if (upper === 'T') {
      const qx = 2 * cx - prevCtrlX;
      const qy = 2 * cy - prevCtrlY;
      const x = nextNum() + (rel ? cx : 0);
      const y = nextNum() + (rel ? cy : 0);

      const c1x = cx + (2 / 3) * (qx - cx);
      const c1y = cy + (2 / 3) * (qy - cy);
      const c2x = x + (2 / 3) * (qx - x);
      const c2y = y + (2 / 3) * (qy - y);

      segments.push({ type: 'C', coords: [c1x, c1y, c2x, c2y, x, y] });
      prevCtrlX = qx;
      prevCtrlY = qy;
      cx = x;
      cy = y;
      continue;
    }

    if (upper === 'C') {
      const x1 = nextNum() + (rel ? cx : 0);
      const y1 = nextNum() + (rel ? cy : 0);
      const x2 = nextNum() + (rel ? cx : 0);
      const y2 = nextNum() + (rel ? cy : 0);
      const x = nextNum() + (rel ? cx : 0);
      const y = nextNum() + (rel ? cy : 0);

      segments.push({ type: 'C', coords: [x1, y1, x2, y2, x, y] });
      prevCtrlX = x2;
      prevCtrlY = y2;
      cx = x;
      cy = y;
      continue;
    }

    if (upper === 'S') {
      const x1 = 2 * cx - prevCtrlX;
      const y1 = 2 * cy - prevCtrlY;
      const x2 = nextNum() + (rel ? cx : 0);
      const y2 = nextNum() + (rel ? cy : 0);
      const x = nextNum() + (rel ? cx : 0);
      const y = nextNum() + (rel ? cy : 0);

      segments.push({ type: 'C', coords: [x1, y1, x2, y2, x, y] });
      prevCtrlX = x2;
      prevCtrlY = y2;
      cx = x;
      cy = y;
      continue;
    }

    // Fallback: advance token to avoid infinite loop on unsupported command
    i++;
  }

  return segments;
}

function fmtNum(n: number): string {
  return (Math.round(n * 1000) / 1000).toString();
}

/**
 * Generates an Encapsulated PostScript (EPSF-3.0) document from an SVG string.
 */
export function svgToEps(svgText: string): string {
  const doc = extractSvgAttributes(svgText);
  const w = Math.max(1, Math.round(doc.width));
  const h = Math.max(1, Math.round(doc.height));

  const lines: string[] = [
    '%!PS-Adobe-3.0 EPSF-3.0',
    `%%BoundingBox: 0 0 ${w} ${h}`,
    '%%Creator: VetorStudio',
    '%%LanguageLevel: 2',
    '%%Pages: 1',
    '%%EndComments',
    'gsave',
  ];

  for (const path of doc.paths) {
    const fillRgb = parseHexColor(path.fill);
    const strokeRgb = parseHexColor(path.stroke);
    if (!fillRgb && !strokeRgb) continue;

    const segments = parseSvgPathData(path.d);
    if (segments.length === 0) continue;

    const ops: string[] = ['newpath'];
    for (const seg of segments) {
      if (seg.type === 'M') {
        ops.push(`${fmtNum(seg.coords[0])} ${fmtNum(h - seg.coords[1])} moveto`);
      } else if (seg.type === 'L') {
        ops.push(`${fmtNum(seg.coords[0])} ${fmtNum(h - seg.coords[1])} lineto`);
      } else if (seg.type === 'C') {
        ops.push(
          `${fmtNum(seg.coords[0])} ${fmtNum(h - seg.coords[1])} ${fmtNum(
            seg.coords[2]
          )} ${fmtNum(h - seg.coords[3])} ${fmtNum(seg.coords[4])} ${fmtNum(
            h - seg.coords[5]
          )} curveto`
        );
      } else if (seg.type === 'Z') {
        ops.push('closepath');
      }
    }

    if (fillRgb) {
      lines.push(
        `${fmtNum(fillRgb[0])} ${fmtNum(fillRgb[1])} ${fmtNum(fillRgb[2])} setrgbcolor`
      );
      lines.push(...ops);
      lines.push(path.fillRule === 'evenodd' ? 'eofill' : 'fill');
    }

    if (strokeRgb && path.strokeWidth > 0) {
      lines.push(
        `${fmtNum(strokeRgb[0])} ${fmtNum(strokeRgb[1])} ${fmtNum(
          strokeRgb[2]
        )} setrgbcolor`
      );
      lines.push(`${fmtNum(path.strokeWidth)} setlinewidth`);
      lines.push(...ops);
      lines.push('stroke');
    }
  }

  lines.push('grestore', 'showpage', '%%EOF');
  return lines.join('\n');
}

/**
 * Generates a valid binary PDF 1.4 vector file from an SVG string (zero external deps).
 */
export function svgToPdf(svgText: string): Uint8Array {
  const doc = extractSvgAttributes(svgText);
  const w = Math.max(1, doc.width);
  const h = Math.max(1, doc.height);

  const streamOps: string[] = [];

  for (const path of doc.paths) {
    const fillRgb = parseHexColor(path.fill);
    const strokeRgb = parseHexColor(path.stroke);
    if (!fillRgb && !strokeRgb) continue;

    const segments = parseSvgPathData(path.d);
    if (segments.length === 0) continue;

    if (fillRgb) {
      streamOps.push(
        `${fmtNum(fillRgb[0])} ${fmtNum(fillRgb[1])} ${fmtNum(fillRgb[2])} rg`
      );
    }
    if (strokeRgb && path.strokeWidth > 0) {
      streamOps.push(
        `${fmtNum(strokeRgb[0])} ${fmtNum(strokeRgb[1])} ${fmtNum(
          strokeRgb[2]
        )} RG ${fmtNum(path.strokeWidth)} w`
      );
    }

    for (const seg of segments) {
      if (seg.type === 'M') {
        streamOps.push(`${fmtNum(seg.coords[0])} ${fmtNum(h - seg.coords[1])} m`);
      } else if (seg.type === 'L') {
        streamOps.push(`${fmtNum(seg.coords[0])} ${fmtNum(h - seg.coords[1])} l`);
      } else if (seg.type === 'C') {
        streamOps.push(
          `${fmtNum(seg.coords[0])} ${fmtNum(h - seg.coords[1])} ${fmtNum(
            seg.coords[2]
          )} ${fmtNum(h - seg.coords[3])} ${fmtNum(seg.coords[4])} ${fmtNum(
            h - seg.coords[5]
          )} c`
        );
      } else if (seg.type === 'Z') {
        streamOps.push('h');
      }
    }

    if (fillRgb && strokeRgb && path.strokeWidth > 0) {
      streamOps.push(path.fillRule === 'evenodd' ? 'B*' : 'B');
    } else if (fillRgb) {
      streamOps.push(path.fillRule === 'evenodd' ? 'f*' : 'f');
    } else if (strokeRgb) {
      streamOps.push('S');
    }
  }

  const contentStream = streamOps.join('\n');
  const encoder = new TextEncoder();
  const contentBytes = encoder.encode(contentStream);

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${fmtNum(w)} ${fmtNum(
      h
    )}] /Contents 4 0 R >>\nendobj\n`,
    `4 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n${contentStream}\nendstream\nendobj\n`,
  ];

  const header = '%PDF-1.4\n%\xFF\xFF\xFF\xFF\n';
  const parts: Uint8Array[] = [encoder.encode(header)];
  const offsets: number[] = [0];
  let currentOffset = parts[0].length;

  for (const obj of objects) {
    offsets.push(currentOffset);
    const bytes = encoder.encode(obj);
    parts.push(bytes);
    currentOffset += bytes.length;
  }

  const xrefOffset = currentOffset;
  const xrefLines = [
    `xref`,
    `0 ${objects.length + 1}`,
    `0000000000 65535 f `,
    ...offsets
      .slice(1)
      .map((off) => `${String(off).padStart(10, '0')} 00000 n `),
    `trailer`,
    `<< /Size ${objects.length + 1} /Root 1 0 R >>`,
    `startxref`,
    `${xrefOffset}`,
    `%%EOF`,
  ];

  parts.push(encoder.encode(xrefLines.join('\n') + '\n'));

  const totalLength = parts.reduce((acc, p) => acc + p.length, 0);
  const result = new Uint8Array(totalLength);
  let cursor = 0;
  for (const part of parts) {
    result.set(part, cursor);
    cursor += part.length;
  }
  return result;
}

export function computeScaledDimensions(
  origWidth: number,
  origHeight: number,
  scale: number,
  maxDimension: number = 8192
): { width: number; height: number; clamped: boolean } {
  const safeOrigW = Math.max(1, origWidth);
  const safeOrigH = Math.max(1, origHeight);
  let targetW = Math.round(safeOrigW * scale);
  let targetH = Math.round(safeOrigH * scale);
  let clamped = false;

  if (targetW > maxDimension || targetH > maxDimension) {
    clamped = true;
    const ratio = maxDimension / Math.max(targetW, targetH);
    targetW = Math.max(1, Math.round(targetW * ratio));
    targetH = Math.max(1, Math.round(targetH * ratio));
  }

  return { width: targetW, height: targetH, clamped };
}

export function estimateRawMemoryMb(width: number, height: number): string {
  const bytes = width * height * 4;
  const mb = bytes / (1024 * 1024);
  return mb < 1 ? `${Math.round(mb * 1024)} KB` : `${mb.toFixed(1)} MB`;
}
