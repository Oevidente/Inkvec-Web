import test from 'node:test';
import assert from 'node:assert/strict';
import { traceImageData, rgbToHex, buildSvgFromLayers } from './nativeTracer';
import type { TraceOptions } from './types';

function makeSolidBuffer(
  width: number,
  height: number,
  fillFn: (x: number, y: number) => [number, number, number, number]
): Uint8ClampedArray {
  const buf = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = fillFn(x, y);
      const idx = (y * width + x) * 4;
      buf[idx] = r;
      buf[idx + 1] = g;
      buf[idx + 2] = b;
      buf[idx + 3] = a;
    }
  }
  return buf;
}

const baseOptions: TraceOptions = {
  colorMode: 'color',
  colorCount: 4,
  smoothing: 40,
  speckleFilter: 4,
  threshold: 128,
  backgroundRemoval: 'none',
  strokeWidth: 0,
  optimizePaths: true,
  mode: 'quality',
  colors: 64,
  no_background: false,
  monochrome: false,
  editability: false,
  minify: false,
  maxDim: 1024,
};

test('rgbToHex formats RGB channels with clamping', () => {
  assert.equal(rgbToHex(0, 0, 0), '#000000');
  assert.equal(rgbToHex(37, 99, 235), '#2563eb');
  assert.equal(rgbToHex(300, -5, 255), '#ff00ff');
});

test('traceImageData vectorizes a two-color square with hole cleanly', () => {
  const w = 24;
  const h = 24;
  const buf = makeSolidBuffer(w, h, (x, y) => {
    // White background with blue ring (hole in center)
    const inOuter = x >= 4 && x < 20 && y >= 4 && y < 20;
    const inHole = x >= 9 && x < 15 && y >= 9 && y < 15;
    if (inOuter && !inHole) return [37, 99, 235, 255];
    return [255, 255, 255, 255];
  });

  const result = traceImageData(buf, w, h, {
    ...baseOptions,
    backgroundRemoval: 'auto-corners',
    smoothing: 0,
  });

  assert.equal(result.width, 24);
  assert.equal(result.height, 24);
  assert.equal(result.layers.length, 1);
  assert.equal(result.layers[0].colorHex, '#2563eb');
  // Ring has outer boundary + inner hole boundary = 2 contours
  assert.equal(result.layers[0].pathCount, 2);
  assert.ok(result.svg.includes('fill-rule="evenodd"'));
  assert.ok(result.svg.includes('<svg xmlns="http://www.w3.org/2000/svg"'));
});

test('traceImageData supports monochrome threshold and speckle removal', () => {
  const w = 20;
  const h = 20;
  const buf = makeSolidBuffer(w, h, (x, y) => {
    // 1 single noise pixel at (2, 2) + large 8x8 dark block at (8..16, 8..16)
    if (x === 2 && y === 2) return [10, 10, 10, 255];
    if (x >= 8 && x < 16 && y >= 8 && y < 16) return [15, 23, 42, 255];
    return [245, 245, 245, 255];
  });

  const filtered = traceImageData(buf, w, h, {
    ...baseOptions,
    colorMode: 'monochrome',
    backgroundRemoval: 'white',
    speckleFilter: 10,
    smoothing: 50,
  });

  assert.equal(filtered.layers.length, 1);
  // Single noise pixel removed; only the 8x8 block contour remains
  assert.equal(filtered.layers[0].pathCount, 1);
  assert.ok(filtered.layers[0].pathData.includes('Q '));
});

test('buildSvgFromLayers filters hidden palette colors', () => {
  const svg = buildSvgFromLayers(
    [
      { colorHex: '#111111', pathData: 'M 0 0 L 10 0 L 10 10 Z', nodeCount: 3, pathCount: 1 },
      { colorHex: '#ff0000', pathData: 'M 2 2 L 6 2 L 6 6 Z', nodeCount: 3, pathCount: 1 },
    ],
    100,
    100,
    0,
    new Set(['#ff0000'])
  );
  assert.ok(svg.includes('#111111'));
  assert.ok(!svg.includes('#ff0000'));
});
