import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildInkvecOptions,
  formatSvgByteSize,
  formatSvgDownloadFilename,
  isSupportedRasterMimeOrExt,
  translateWorkerErrorToPtBr,
} from './inkvecWorkerClient';

test('buildInkvecOptions emits ONLY the 7 allowed Inkvec keys and clamps values', () => {
  const payload = buildInkvecOptions({
    mode: 'quality',
    colors: 64,
    no_background: true,
    monochrome: false,
    editability: true,
    minify: true,
    maxDim: 1024,
  });

  assert.deepEqual(Object.keys(payload).sort(), [
    'colors',
    'editability',
    'max_dim',
    'minify',
    'mode',
    'monochrome',
    'no_background',
  ]);
  assert.deepEqual(payload, {
    mode: 'quality',
    colors: 64,
    no_background: true,
    monochrome: false,
    editability: true,
    minify: true,
    max_dim: 1024,
  });

  const clamped = buildInkvecOptions({
    mode: 'fast',
    colors: 99999,
    no_background: false,
    monochrome: true,
    editability: false,
    minify: false,
    maxDim: 2048,
  });
  assert.equal(clamped.colors, 4096);
  assert.equal(clamped.max_dim, 2048);

  const minColors = buildInkvecOptions({
    mode: 'balanced',
    colors: -5,
    no_background: false,
    monochrome: false,
    editability: false,
    minify: false,
    maxDim: 512,
  });
  assert.equal(minColors.colors, 1);
  assert.equal(minColors.max_dim, 512);
});

test('formatSvgByteSize formats bytes and kilobytes cleanly', () => {
  assert.equal(formatSvgByteSize(null), '0 B');
  assert.equal(formatSvgByteSize('<svg></svg>'), '11 B');
  assert.equal(formatSvgByteSize('a'.repeat(2048)), '2,0 KB');
});

test('formatSvgDownloadFilename preserves original filename stem', () => {
  assert.equal(formatSvgDownloadFilename('meu-logo.png'), 'meu-logo.svg');
  assert.equal(formatSvgDownloadFilename('foto.final.webp'), 'foto.final.svg');
  assert.equal(formatSvgDownloadFilename(''), 'vetor.svg');
});

test('translateWorkerErrorToPtBr translates common worker/network failures', () => {
  const placeholderErr = translateWorkerErrorToPtBr('Substitua USUARIO e HASH');
  assert.ok(placeholderErr.includes('Motor WASM'));

  const netErr = translateWorkerErrorToPtBr('Failed to fetch');
  assert.ok(netErr.includes('Não foi possível baixar'));

  const wasmErr = translateWorkerErrorToPtBr('WebAssembly compile error');
  assert.ok(wasmErr.includes('WebAssembly'));
});

test('isSupportedRasterMimeOrExt validates PNG, JPEG, WebP, GIF, BMP, TIFF, SVG', () => {
  assert.equal(
    isSupportedRasterMimeOrExt({ type: 'image/tiff', name: 'scan.tiff' }),
    true
  );
  assert.equal(
    isSupportedRasterMimeOrExt({ type: '', name: 'logo.bmp' }),
    true
  );
  assert.equal(
    isSupportedRasterMimeOrExt({ type: 'application/pdf', name: 'doc.pdf' }),
    false
  );
});
