export interface BuiltinSample {
  id: string;
  name: string;
  subtitle: string;
  dataUrl: string;
  width: number;
  height: number;
}

function drawBauhausEmblem(ctx: CanvasRenderingContext2D, s: number): void {
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, s, s);

  // Outer geometric frame
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(s * 0.5, s * 0.5, s * 0.39, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(s * 0.5, s * 0.5, s * 0.31, 0, Math.PI * 2);
  ctx.fill();

  // Cobalt quadrant
  ctx.fillStyle = '#2563eb';
  ctx.beginPath();
  ctx.moveTo(s * 0.5, s * 0.5);
  ctx.arc(s * 0.5, s * 0.5, s * 0.27, -Math.PI * 0.5, Math.PI * 0.5);
  ctx.closePath();
  ctx.fill();

  // Vermilion triangle
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.moveTo(s * 0.27, s * 0.32);
  ctx.lineTo(s * 0.52, s * 0.5);
  ctx.lineTo(s * 0.27, s * 0.68);
  ctx.closePath();
  ctx.fill();

  // Amber circle accent
  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.arc(s * 0.58, s * 0.42, s * 0.085, 0, Math.PI * 2);
  ctx.fill();

  // Inner cutout
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(s * 0.5, s * 0.5, s * 0.055, 0, Math.PI * 2);
  ctx.fill();
}

function drawBotanicalCrest(ctx: CanvasRenderingContext2D, s: number): void {
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, s, s);

  // Warm slate ring
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.roundRect(s * 0.14, s * 0.14, s * 0.72, s * 0.72, s * 0.14);
  ctx.fill();

  ctx.fillStyle = '#f1f5f9';
  ctx.beginPath();
  ctx.roundRect(s * 0.19, s * 0.19, s * 0.62, s * 0.62, s * 0.1);
  ctx.fill();

  // Central botanical leaf
  ctx.fillStyle = '#15803d';
  ctx.beginPath();
  ctx.moveTo(s * 0.5, s * 0.24);
  ctx.bezierCurveTo(s * 0.74, s * 0.34, s * 0.74, s * 0.66, s * 0.5, s * 0.76);
  ctx.bezierCurveTo(s * 0.26, s * 0.66, s * 0.26, s * 0.34, s * 0.5, s * 0.24);
  ctx.fill();

  // Leaf vein cutout
  ctx.fillStyle = '#f1f5f9';
  ctx.beginPath();
  ctx.moveTo(s * 0.485, s * 0.32);
  ctx.lineTo(s * 0.515, s * 0.32);
  ctx.lineTo(s * 0.515, s * 0.74);
  ctx.lineTo(s * 0.485, s * 0.74);
  ctx.closePath();
  ctx.fill();

  // Side veins
  ctx.strokeStyle = '#f1f5f9';
  ctx.lineWidth = s * 0.025;
  ctx.lineCap = 'round';
  for (const [y1, y2] of [
    [0.48, 0.38],
    [0.6, 0.5],
  ]) {
    ctx.beginPath();
    ctx.moveTo(s * 0.5, s * y1);
    ctx.lineTo(s * 0.62, s * y2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(s * 0.5, s * y1);
    ctx.lineTo(s * 0.38, s * y2);
    ctx.stroke();
  }
}

function drawMonogramStamp(ctx: CanvasRenderingContext2D, s: number): void {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, s, s);

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(s * 0.5, s * 0.5, s * 0.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(s * 0.5, s * 0.5, s * 0.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(s * 0.5, s * 0.5, s * 0.31, 0, Math.PI * 2);
  ctx.fill();

  // Bold geometric V letterform
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(s * 0.31, s * 0.36);
  ctx.lineTo(s * 0.41, s * 0.36);
  ctx.lineTo(s * 0.5, s * 0.62);
  ctx.lineTo(s * 0.59, s * 0.36);
  ctx.lineTo(s * 0.69, s * 0.36);
  ctx.lineTo(s * 0.54, s * 0.7);
  ctx.lineTo(s * 0.46, s * 0.7);
  ctx.closePath();
  ctx.fill();
}

function drawIsometricPrism(ctx: CanvasRenderingContext2D, s: number): void {
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, s, s);

  const cx = s * 0.5;
  const cy = s * 0.5;
  const r = s * 0.34;
  const dx = r * Math.cos(Math.PI / 6);
  const dy = r * Math.sin(Math.PI / 6);

  // Top face
  ctx.fillStyle = '#3b82f6';
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + dx, cy - dy);
  ctx.lineTo(cx, cy);
  ctx.lineTo(cx - dx, cy - dy);
  ctx.closePath();
  ctx.fill();

  // Left face
  ctx.fillStyle = '#1d4ed8';
  ctx.beginPath();
  ctx.moveTo(cx - dx, cy - dy);
  ctx.lineTo(cx, cy);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - dx, cy + dy);
  ctx.closePath();
  ctx.fill();

  // Right face
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(cx + dx, cy - dy);
  ctx.lineTo(cx, cy);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx + dx, cy + dy);
  ctx.closePath();
  ctx.fill();

  // Center diamond cutout
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 0.45);
  ctx.lineTo(cx + dx * 0.45, cy - dy * 0.45);
  ctx.lineTo(cx, cy + dy * 0.45);
  ctx.lineTo(cx - dx * 0.45, cy - dy * 0.45);
  ctx.closePath();
  ctx.fill();
}

let cachedSamples: BuiltinSample[] | null = null;

export function getBuiltinSamples(): BuiltinSample[] {
  if (cachedSamples) return cachedSamples;
  const size = 512;

  const specs: Array<{
    id: string;
    name: string;
    subtitle: string;
    draw: (ctx: CanvasRenderingContext2D, s: number) => void;
  }> = [
    {
      id: 'emblem',
      name: 'Emblema Geométrico',
      subtitle: '5 cores · Formas nítidas',
      draw: drawBauhausEmblem,
    },
    {
      id: 'botanical',
      name: 'Folha Botânica',
      subtitle: '3 cores · Curvas orgânicas',
      draw: drawBotanicalCrest,
    },
    {
      id: 'monogram',
      name: 'Selo Monograma',
      subtitle: 'Monocromático · Alto contraste',
      draw: drawMonogramStamp,
    },
    {
      id: 'isometric',
      name: 'Prisma Isométrico',
      subtitle: '4 cores · Arestas precisas',
      draw: drawIsometricPrism,
    },
  ];

  cachedSamples = specs.map((spec) => {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      spec.draw(ctx, size);
    }
    return {
      id: spec.id,
      name: spec.name,
      subtitle: spec.subtitle,
      dataUrl: canvas.toDataURL('image/png'),
      width: size,
      height: size,
    };
  });

  return cachedSamples;
}
