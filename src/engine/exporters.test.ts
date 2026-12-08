import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeScaledDimensions,
  estimateRawMemoryMb,
  extractSvgAttributes,
  parseSvgPathData,
  svgToEps,
  svgToPdf,
} from './exporters';

const SAMPLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100" width="200" height="100">
  <path d="M 10 10 L 90 10 Q 100 10 100 20 L 100 80 Z" fill="#2563eb" fill-rule="evenodd" />
  <path d="M 120 20 h 40 v 40 h -40 z" fill="#0f172a" />
</svg>`;

test('extractSvgAttributes parses viewBox and path attributes', () => {
  const doc = extractSvgAttributes(SAMPLE_SVG);
  assert.equal(doc.width, 200);
  assert.equal(doc.height, 100);
  assert.equal(doc.paths.length, 2);
  assert.equal(doc.paths[0].fill, '#2563eb');
  assert.equal(doc.paths[0].fillRule, 'evenodd');
});

test('parseSvgPathData converts H, V, and quadratic Q into absolute M/L/C/Z', () => {
  const segs = parseSvgPathData('M 10 10 Q 50 10 50 50 h 20 v -10 z');
  assert.equal(segs[0].type, 'M');
  assert.equal(segs[1].type, 'C');
  assert.equal(segs[2].type, 'L');
  assert.deepEqual(segs[2].coords, [70, 50]);
  assert.equal(segs[3].type, 'L');
  assert.deepEqual(segs[3].coords, [70, 40]);
  assert.equal(segs[4].type, 'Z');
});

test('svgToEps produces valid EPSF-3.0 PostScript vector output', () => {
  const eps = svgToEps(SAMPLE_SVG);
  assert.ok(eps.startsWith('%!PS-Adobe-3.0 EPSF-3.0'));
  assert.ok(eps.includes('%%BoundingBox: 0 0 200 100'));
  assert.ok(eps.includes('curveto'));
  assert.ok(eps.includes('eofill'));
  assert.ok(eps.trimEnd().endsWith('%%EOF'));
});

test('svgToPdf produces valid PDF 1.4 binary vector structure', () => {
  const pdfBytes = svgToPdf(SAMPLE_SVG);
  const text = new TextDecoder('latin1').decode(pdfBytes);
  assert.ok(text.startsWith('%PDF-1.4'));
  assert.ok(text.includes('/MediaBox [0 0 200 100]'));
  assert.ok(text.includes('f*'));
  assert.ok(text.includes('xref'));
  assert.ok(text.includes('startxref'));
  assert.ok(text.trimEnd().endsWith('%%EOF'));
});

test('computeScaledDimensions scales and clamps safely at 8192px cap', () => {
  const normal = computeScaledDimensions(640, 480, 4);
  assert.deepEqual(normal, { width: 2560, height: 1920, clamped: false });

  const clamped = computeScaledDimensions(3000, 1500, 4);
  assert.deepEqual(clamped, { width: 8192, height: 4096, clamped: true });
  assert.equal(estimateRawMemoryMb(1024, 1024), '4.0 MB');
});
