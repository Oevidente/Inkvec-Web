import type { RasterExportOptions } from './types';

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error('Falha ao decodificar imagem no navegador.'));
    img.src = src;
  });
}

export function extractWorkingImageData(
  img: HTMLImageElement,
  maxTraceDimension: number = 360
): {
  data: Uint8ClampedArray;
  traceWidth: number;
  traceHeight: number;
  originalWidth: number;
  originalHeight: number;
} {
  const originalWidth = Math.max(1, img.naturalWidth || img.width || 512);
  const originalHeight = Math.max(1, img.naturalHeight || img.height || 512);

  const maxSide = Math.max(originalWidth, originalHeight);
  const scale = maxSide > maxTraceDimension ? maxTraceDimension / maxSide : 1;
  const traceWidth = Math.max(1, Math.round(originalWidth * scale));
  const traceHeight = Math.max(1, Math.round(originalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = traceWidth;
  canvas.height = traceHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Contexto 2D indisponível para processamento.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, traceWidth, traceHeight);
  const imageData = ctx.getImageData(0, 0, traceWidth, traceHeight);

  return {
    data: imageData.data,
    traceWidth,
    traceHeight,
    originalWidth,
    originalHeight,
  };
}

export async function rasterizeToBlob(
  svgMarkup: string | null,
  originalDataUrl: string,
  options: RasterExportOptions
): Promise<Blob> {
  const targetW = Math.max(1, Math.min(8192, Math.round(options.width)));
  const targetH = Math.max(1, Math.min(8192, Math.round(options.height)));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Contexto 2D indisponível para rasterização.');
  }

  // JPEG does not support alpha transparency; default to white if transparent requested
  const effectiveBg =
    options.format === 'jpeg' && options.backgroundColor === 'transparent'
      ? '#ffffff'
      : options.backgroundColor;

  if (effectiveBg !== 'transparent') {
    ctx.fillStyle = effectiveBg;
    ctx.fillRect(0, 0, targetW, targetH);
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  let srcToDraw = originalDataUrl;
  let objectUrlToRevoke: string | null = null;

  if (options.source === 'vector' && svgMarkup) {
    const svgBlob = new Blob([svgMarkup], {
      type: 'image/svg+xml;charset=utf-8',
    });
    objectUrlToRevoke = URL.createObjectURL(svgBlob);
    srcToDraw = objectUrlToRevoke;
  }

  try {
    const img = await loadImageElement(srcToDraw);
    ctx.drawImage(img, 0, 0, targetW, targetH);
  } finally {
    if (objectUrlToRevoke) {
      URL.revokeObjectURL(objectUrlToRevoke);
    }
  }

  const mimeType =
    options.format === 'png'
      ? 'image/png'
      : options.format === 'jpeg'
      ? 'image/jpeg'
      : 'image/webp';

  const quality = Math.max(0.1, Math.min(1, options.quality / 100));

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Falha ao codificar imagem rasterizada.'));
      },
      mimeType,
      options.format === 'png' ? undefined : quality
    );
  });
}

export function triggerDownload(
  content: Blob | Uint8Array | string,
  filename: string,
  mimeType: string = 'application/octet-stream'
): void {
  const blob =
    content instanceof Blob
      ? content
      : content instanceof Uint8Array
      ? new Blob([content.slice().buffer], { type: mimeType })
      : new Blob([content], { type: mimeType });

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
