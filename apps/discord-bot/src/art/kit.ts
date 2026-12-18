import { type Canvas, type SKRSContext2D, createCanvas } from '@napi-rs/canvas';

import { brushFont, displayFont, interfaceFont, monoFont } from './image-fonts.js';

/**
 * Kit visual street-art do FutHub: fundo grafite/asfalto texturizado com grafites sutis,
 * marca FutHub com coroa desenhada à mão, faixas de tinta verde-lima neon, roxo elétrico,
 * cartões escuros com borda giz desgastada e tipografia brush + condensada. Toda imagem base
 * tem 1200 × 675 (sem sidebar).
 */
export const W = 1_200;
export const H = 675;

export const INK = {
  canvas: '#0d0d10',
  raised: '#15151a',
  raised2: '#1f1f27',
  line: 'rgba(255,255,255,0.12)',
  hairline: '#2e2e38',
  white: '#ffffff',
  stage: '#f4f4f6',
  body: '#c8c8d4',
  mute: '#8b8b99',
  success: '#a8f500',
  lime: '#a8f500',
  purple: '#9333ea',
  purpleLight: '#b967ff',
  danger: '#ff3b5c',
  warning: '#ff9f1c',
  gold: '#ffd02f',
  info: '#38bdf8',
} as const;

/** Ícone vetorial centrado em (x, y), cabe num quadrado de ~20 px. */
export type Icon = (context: Ctx, x: number, y: number, color: string) => void;

type Weight = 400 | 500 | 600 | 700;
export type Ctx = SKRSContext2D;
export type Align = 'left' | 'center' | 'right';

export const brush = (size: number) => `400 ${size}px ${brushFont}`;
export const display = (size: number, weight: Weight = 600) => `${weight} ${size}px ${displayFont}`;
export const ui = (size: number, weight: Weight = 400) => `${weight} ${size}px ${interfaceFont}`;
export const mono = (size: number, weight: Weight = 500) => `${weight} ${size}px ${monoFont}`;

export function write(
  context: Ctx,
  value: string,
  x: number,
  y: number,
  font: string,
  fill: string,
  align: Align = 'left',
  tracking = 0,
): number {
  context.font = font;
  context.letterSpacing = `${tracking}px`;
  context.textAlign = align;
  context.textBaseline = 'middle';
  context.fillStyle = fill;
  context.fillText(value, x, y);
  const width = context.measureText(value).width;
  context.letterSpacing = '0px';
  return width;
}

export function crop(context: Ctx, value: string, maxWidth: number, font: string): string {
  context.font = font;
  if (context.measureText(value).width <= maxWidth) return value;
  let result = value;
  while (result.length > 1 && context.measureText(`${result}…`).width > maxWidth)
    result = result.slice(0, -1);
  return `${result.trim()}…`;
}

/** Texto que encolhe até caber, para nomes e números grandes. */
export function fit(
  context: Ctx,
  value: string,
  x: number,
  y: number,
  maxWidth: number,
  size: number,
  fill: string,
  align: Align = 'left',
  weight: Weight = 700,
): void {
  let current = size;
  context.font = display(current, weight);
  while (current > 14 && context.measureText(value).width > maxWidth) {
    current -= 2;
    context.font = display(current, weight);
  }
  write(
    context,
    crop(context, value, maxWidth, display(current, weight)),
    x,
    y,
    display(current, weight),
    fill,
    align,
  );
}

/** Texto brush/grafite que encolhe até caber; devolve a largura desenhada. */
export function fitBrush(
  context: Ctx,
  value: string,
  x: number,
  y: number,
  maxWidth: number,
  size: number,
  fill: string,
  align: Align = 'left',
): number {
  let current = size;
  context.font = brush(current);
  while (current > 16 && context.measureText(value).width > maxWidth) {
    current -= 2;
    context.font = brush(current);
  }
  const font = brush(current);
  return write(context, crop(context, value, maxWidth, font), x, y, font, fill, align);
}

export function alpha(hex: string, opacity: number): string {
  const value = Number.parseInt(hex.slice(1, 7), 16);
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${opacity})`;
}

export function box(context: Ctx, x: number, y: number, w: number, h: number, radius = 16): void {
  context.beginPath();
  context.roundRect(x, y, w, h, radius);
}

export function gradient(
  context: Ctx,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  stops: readonly (readonly [number, string])[],
) {
  const value = context.createLinearGradient(x0, y0, x1, y1);
  for (const [offset, color] of stops) value.addColorStop(offset, color);
  return value;
}

/** Brilho radial na cor do momento (raridade, resultado, recompensa). */
export function glow(
  context: Ctx,
  x: number,
  y: number,
  radius: number,
  color: string,
  power = 0.45,
): void {
  const value = context.createRadialGradient(x, y, 0, x, y, radius);
  value.addColorStop(0, alpha(color, power));
  value.addColorStop(0.55, alpha(color, power * 0.25));
  value.addColorStop(1, alpha(color, 0));
  context.fillStyle = value;
  context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

// ── Elementos street-art / grafite ──────────────────────────────────────────────────────

/** Coroa grafite de 3 pontas desenhada à mão, assinatura visual do FutHub. */
export function crown(
  context: Ctx,
  x: number,
  y: number,
  size: number,
  color: string = INK.lime,
  angle = -0.18,
): void {
  const w = size;
  const h = size * 0.72;
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  context.strokeStyle = color;
  context.lineWidth = Math.max(2, size * 0.11);
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.beginPath();
  context.moveTo(-w * 0.46, h * 0.34);
  context.lineTo(-w * 0.56, -h * 0.32);
  context.lineTo(-w * 0.18, h * 0.02);
  context.lineTo(0, -h * 0.48);
  context.lineTo(w * 0.18, h * 0.02);
  context.lineTo(w * 0.54, -h * 0.3);
  context.lineTo(w * 0.44, h * 0.34);
  context.closePath();
  context.stroke();
  // Traço de base extra no estilo marcador
  context.beginPath();
  context.moveTo(-w * 0.42, h * 0.52);
  context.lineTo(w * 0.42, h * 0.48);
  context.stroke();
  context.restore();
}

/** Três traços radiais de energia (estilo quadrinhos / street-art) ao lado de títulos e packs. */
export function burstLines(
  context: Ctx,
  x: number,
  y: number,
  size: number,
  color: string = INK.lime,
  side: 'left' | 'right' = 'left',
): void {
  const dir = side === 'left' ? -1 : 1;
  context.save();
  context.translate(x, y);
  context.strokeStyle = color;
  context.lineWidth = Math.max(2.6, size * 0.13);
  context.lineCap = 'round';
  const raysData: readonly (readonly [number, number, number, number])[] = [
    [0, -size * 0.34, dir * size * 0.72, -size * 0.76],
    [dir * size * 0.08, 0, dir * size * 0.95, 0],
    [0, size * 0.34, dir * size * 0.72, size * 0.76],
  ];
  for (const [x0, y0, x1, y1] of raysData) {
    context.beginPath();
    context.moveTo(x0, y0);
    context.lineTo(x1, y1);
    context.stroke();
  }
  context.restore();
}

/** Sublinhado em traço de pincel/giz levemente arqueado. */
export function chalkUnderline(
  context: Ctx,
  x: number,
  y: number,
  w: number,
  color: string = INK.lime,
): void {
  context.save();
  context.strokeStyle = color;
  context.lineCap = 'round';
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(x, y + 2);
  context.quadraticCurveTo(x + w * 0.48, y - 4, x + w, y + 1);
  context.stroke();
  context.strokeStyle = alpha(color, 0.45);
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(x + w * 0.08, y + 7);
  context.quadraticCurveTo(x + w * 0.55, y + 2, x + w * 0.92, y + 6);
  context.stroke();
  context.restore();
}

/** Faixa de pincelada grafite com bordas rasgadas e gotas de tinta. */
export function paintSwipe(
  context: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string = INK.lime,
  drips = true,
): void {
  context.save();
  context.translate(x, y);
  context.rotate(-0.022);
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(-14, 6);
  context.lineTo(w * 0.14, 1);
  context.lineTo(w * 0.48, -2);
  context.lineTo(w * 0.84, 0);
  context.lineTo(w + 18, 4);
  context.lineTo(w + 8, h * 0.28);
  context.lineTo(w + 22, h * 0.54);
  context.lineTo(w + 6, h * 0.82);
  context.lineTo(w + 12, h - 2);
  context.lineTo(w * 0.72, h + 1);
  context.lineTo(w * 0.32, h - 2);
  context.lineTo(-10, h + 2);
  context.lineTo(-4, h * 0.72);
  context.lineTo(-20, h * 0.46);
  context.lineTo(-6, h * 0.22);
  context.closePath();
  context.fill();

  // Cerdas secas extras nas pontas
  context.fillStyle = alpha(color, 0.85);
  context.fillRect(w + 14, h * 0.18, 16, 4);
  context.fillRect(w + 18, h * 0.66, 12, 3);
  context.fillRect(-26, h * 0.34, 14, 4);

  if (drips) {
    // Escorridos de spray nas extremidades sem invadir o subtítulo abaixo
    const dripList: readonly (readonly [number, number, number])[] = [
      [2, 18, 3.2],
      [11, 10, 2.2],
      [w - 8, 12, 2.8],
    ];
    for (const [dx, len, r] of dripList) {
      context.beginPath();
      context.moveTo(dx - r, h - 1);
      context.lineTo(dx + r, h - 1);
      context.lineTo(dx + r * 0.85, h + len);
      context.arc(dx, h + len, r * 0.85, 0, Math.PI);
      context.closePath();
      context.fillStyle = color;
      context.fill();
    }
    // Respingos de spray
    for (const [sx, sy, sr] of [
      [w + 34, 8, 3],
      [w + 28, h - 6, 2],
      [-24, h + 6, 2.4],
      [w * 0.62, -9, 2.2],
    ] as const) {
      context.beginPath();
      context.arc(sx, sy, sr, 0, Math.PI * 2);
      context.fillStyle = alpha(color, 0.75);
      context.fill();
    }
  }
  context.restore();
}

/** Bola de futebol rabiscada estilo quadrinhos/grafite para o fundo. */
export function sketchBall(context: Ctx, cx: number, cy: number, r: number, opacity = 0.26): void {
  context.save();
  context.globalAlpha = opacity;
  context.beginPath();
  context.arc(cx, cy, r, 0, Math.PI * 2);
  context.fillStyle = '#e4e4ec';
  context.fill();

  context.save();
  context.clip();
  // Hachura de lápis/tinta sutil dentro da bola
  context.strokeStyle = 'rgba(13,13,16,0.22)';
  context.lineWidth = 1.6;
  for (let offset = -r * 1.4; offset <= r * 1.4; offset += 9) {
    context.beginPath();
    context.moveTo(cx + offset - r * 0.5, cy - r);
    context.lineTo(cx + offset + r * 0.6, cy + r);
    context.stroke();
  }

  const pentagon = (px: number, py: number, size: number, turn: number) => {
    context.beginPath();
    for (let index = 0; index < 5; index += 1) {
      const a = turn + (index * Math.PI * 2) / 5;
      const vx = px + Math.cos(a) * size;
      const vy = py + Math.sin(a) * size;
      if (index === 0) context.moveTo(vx, vy);
      else context.lineTo(vx, vy);
    }
    context.closePath();
    context.fillStyle = '#111116';
    context.fill();
    context.strokeStyle = '#09090c';
    context.lineWidth = 2;
    context.stroke();
  };

  pentagon(cx - r * 0.05, cy + r * 0.06, r * 0.34, -Math.PI / 2 + 0.15);
  for (let index = 0; index < 5; index += 1) {
    const a = -Math.PI / 2 + 0.15 + (index * Math.PI * 2) / 5;
    const gx = cx - r * 0.05 + Math.cos(a) * r * 0.92;
    const gy = cy + r * 0.06 + Math.sin(a) * r * 0.92;
    pentagon(gx, gy, r * 0.31, a + Math.PI / 5);
    context.beginPath();
    context.moveTo(cx - r * 0.05 + Math.cos(a) * r * 0.32, cy + r * 0.06 + Math.sin(a) * r * 0.32);
    context.lineTo(cx - r * 0.05 + Math.cos(a) * r * 0.64, cy + r * 0.06 + Math.sin(a) * r * 0.64);
    context.strokeStyle = '#111116';
    context.lineWidth = 3;
    context.stroke();
  }
  context.restore();

  // Contorno externo duplo rascunhado
  context.strokeStyle = '#09090c';
  context.lineWidth = 4;
  context.beginPath();
  context.arc(cx, cy, r, 0, Math.PI * 2);
  context.stroke();
  context.strokeStyle = 'rgba(255,255,255,0.5)';
  context.lineWidth = 1.6;
  context.beginPath();
  context.arc(cx + 1.5, cy - 1, r + 2, -0.4, Math.PI * 1.15);
  context.stroke();
  context.restore();
}

/** Painel escuro estilo quadro-negro/asfalto com borda de giz rascunhada; `accent` marca o destaque. */
export function raised(
  context: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  accent?: string,
): void {
  context.save();
  // Sombra sólida deslocada de quadrinho/street-art
  box(context, x + 4, y + 5, w, h, 14);
  context.fillStyle = 'rgba(0, 0, 0, 0.48)';
  context.fill();

  if (accent) glow(context, x + w / 2, y + h / 2, Math.max(w, h) * 0.5, accent, 0.08);

  box(context, x, y, w, h, 14);
  context.fillStyle = gradient(context, x, y, x + Math.min(w, 600) * 0.4, y + h, [
    [0, accent ? alpha(accent, 0.1) : 'rgba(26, 26, 33, 0.96)'],
    [0.45, 'rgba(18, 18, 23, 0.96)'],
    [1, 'rgba(13, 13, 17, 0.98)'],
  ]);
  context.fill();

  // Marcas sutis de giz/textura nos cantos internos do painel
  context.save();
  box(context, x, y, w, h, 14);
  context.clip();
  const cornerGlow = context.createRadialGradient(x, y, 0, x, y, Math.min(w, h) * 0.6);
  cornerGlow.addColorStop(0, 'rgba(255,255,255,0.055)');
  cornerGlow.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = cornerGlow;
  context.fillRect(x, y, w, h);

  const cornerGlow2 = context.createRadialGradient(
    x + w,
    y + h,
    0,
    x + w,
    y + h,
    Math.min(w, h) * 0.55,
  );
  cornerGlow2.addColorStop(0, accent ? alpha(accent, 0.09) : 'rgba(255,255,255,0.04)');
  cornerGlow2.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = cornerGlow2;
  context.fillRect(x, y, w, h);

  // Riscos sutis de giz desgastado nos cantos internos (como na referência)
  context.strokeStyle = 'rgba(255,255,255,0.09)';
  context.lineWidth = 2;
  context.lineCap = 'round';
  for (let i = 0; i < 5; i += 1) {
    context.beginPath();
    context.moveTo(x + 6 + i * 7, y + 1);
    context.lineTo(x + 1, y + 8 + i * 7);
    context.stroke();
  }
  for (let i = 0; i < 4; i += 1) {
    context.beginPath();
    context.moveTo(x + w - 6 - i * 7, y + h - 1);
    context.lineTo(x + w - 1, y + h - 8 - i * 7);
    context.stroke();
  }
  context.restore();

  // Borda principal giz/tinta
  box(context, x, y, w, h, 14);
  context.strokeStyle = accent ? alpha(accent, 0.75) : 'rgba(255, 255, 255, 0.44)';
  context.lineWidth = accent ? 2.2 : 2;
  context.stroke();

  // Segunda passada irregular (efeito giz riscado à mão nas 4 bordas)
  context.strokeStyle = accent ? alpha(accent, 0.28) : 'rgba(255, 255, 255, 0.18)';
  context.lineWidth = 1.4;
  context.beginPath();
  context.moveTo(x + 18, y - 1.5);
  context.quadraticCurveTo(x + w * 0.5, y + 1.5, x + w - 20, y - 1.2);
  context.moveTo(x + 22, y + h + 1.5);
  context.quadraticCurveTo(x + w * 0.45, y + h - 1.4, x + w - 18, y + h + 1.2);
  context.moveTo(x - 1.3, y + 24);
  context.quadraticCurveTo(x + 1.4, y + h * 0.5, x - 1, y + h - 24);
  context.moveTo(x + w + 1.3, y + 26);
  context.quadraticCurveTo(x + w - 1.4, y + h * 0.52, x + w + 1, y + h - 22);
  context.stroke();

  // Acentos de tinta nos cantos quando o cartão tem destaque
  if (accent) {
    context.fillStyle = accent;
    context.fillRect(x + 18, y - 1.5, Math.min(54, w * 0.22), 3);
  }
  context.restore();
}

/** Raios dinâmicos de impacto atrás do destaque (walkout, subida de nível, gol). */
export function rays(
  context: Ctx,
  x: number,
  y: number,
  color: string,
  count = 14,
  length = 620,
): void {
  context.save();
  context.translate(x, y);
  for (let index = 0; index < count; index += 1) {
    context.rotate((Math.PI * 2) / count);
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(length, index % 2 === 0 ? -38 : -20);
    context.lineTo(length, index % 2 === 0 ? 38 : 20);
    context.closePath();
    context.fillStyle = alpha(color, index % 2 === 0 ? 0.12 : 0.05);
    context.fill();
  }
  context.restore();
}

/** Barra de progresso estilo Passe FutHub: trilha grafite e preenchimento vibrante. */
export function bar(
  context: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  ratio: number,
  color: string,
): void {
  box(context, x, y, w, h, h / 2);
  context.fillStyle = 'rgba(255,255,255,0.1)';
  context.fill();
  context.strokeStyle = 'rgba(255,255,255,0.08)';
  context.lineWidth = 1;
  context.stroke();
  const filled = Math.max(0, Math.min(1, ratio)) * w;
  if (filled <= 0) return;
  glow(context, x + filled, y + h / 2, h * 1.8, color, 0.4);
  box(context, x, y, Math.max(h, filled), h, h / 2);
  const start = color === INK.purple ? '#6d28d9' : alpha(color, 0.72);
  const end = color === INK.purple ? INK.purpleLight : color;
  context.fillStyle = gradient(context, x, 0, x + w, 0, [
    [0, start],
    [1, end],
  ]);
  context.fill();
}

function slash(
  context: Ctx,
  points: readonly (readonly [number, number])[],
  color: string,
  width: number,
): void {
  if (points.length < 2) return;
  context.save();
  context.strokeStyle = color;
  context.lineWidth = width;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.beginPath();
  for (const [index, [px, py]] of points.entries()) {
    if (index === 0) context.moveTo(px, py);
    else context.lineTo(px, py);
  }
  context.stroke();
  context.restore();
}

/**
 * Cenário street-art do FutHub: parede grafite escura com granulação sutil, pinceladas diagonais,
 * faixas de roxo elétrico e verde-lima nos cantos, bola rabiscada no topo e coroas de grafite.
 */
export function backdrop(context: Ctx, extra?: (context: Ctx) => void): void {
  context.fillStyle = INK.canvas;
  context.fillRect(0, 0, W, H);

  // Manchas sutis de cor street-art (lima + roxo elétrico) nos cantos
  glow(context, 160, 110, 380, INK.lime, 0.11);
  glow(context, W - 70, H - 90, 440, INK.purple, 0.16);
  glow(context, 80, H - 40, 360, INK.purple, 0.13);
  glow(context, W - 180, 70, 320, INK.lime, 0.07);

  // Marca d'água "FH" gigante em grafite bem discreta
  context.save();
  context.translate(W * 0.74, H * 0.42);
  context.rotate(-0.14);
  write(context, 'FH', 0, 0, brush(310), 'rgba(255,255,255,0.028)', 'center');
  context.restore();

  // Pinceladas brancas/cinzas estilo parede grafitada no fundo
  slash(
    context,
    [
      [-20, 128],
      [92, -16],
      [126, 62],
      [254, -18],
    ],
    'rgba(255,255,255,0.065)',
    34,
  );
  slash(
    context,
    [
      [180, 695],
      [340, 610],
      [410, 668],
      [560, 608],
    ],
    alpha(INK.purple, 0.16),
    24,
  );
  slash(
    context,
    [
      [1_020, 695],
      [1_140, 560],
      [1_220, 596],
    ],
    alpha(INK.lime, 0.14),
    26,
  );
  slash(
    context,
    [
      [1_060, 130],
      [1_220, 26],
    ],
    alpha(INK.lime, 0.14),
    18,
  );

  // Respingos e textura de parede/giz determinística (rápida e consistente)
  for (let i = 0; i < 95; i += 1) {
    const sx = (i * 173 + 41) % W;
    const sy = (i * 97 + 23) % H;
    const r = (i % 3) * 0.55 + 0.6;
    context.fillStyle =
      i % 11 === 0
        ? alpha(INK.lime, 0.14)
        : i % 13 === 0
          ? alpha(INK.purpleLight, 0.15)
          : 'rgba(255,255,255,0.045)';
    context.beginPath();
    context.arc(sx, sy, r, 0, Math.PI * 2);
    context.fill();
  }

  // Bola rabiscada entrando pelo topo direito (como na referência)
  sketchBall(context, 815, 22, 86, 0.24);

  // Coroas rabiscadas sutis nos cantos livres
  crown(context, 1_152, 628, 32, alpha(INK.lime, 0.28), 0.2);
  crown(context, 48, 636, 26, 'rgba(255,255,255,0.16)', -0.22);

  extra?.(context);

  const vignette = context.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, W * 0.78);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(0,0,0,0.48)');
  context.fillStyle = vignette;
  context.fillRect(0, 0, W, H);
}

/** Selo do canto superior direito estilo barra superior do FutHub; devolve o x onde ele começa. */
export function pill(context: Ctx, label: string, extra = 0, accent?: string): number {
  context.font = mono(12, 600);
  context.letterSpacing = '1.5px';
  const width = context.measureText(label).width + 34 + (accent ? 18 : 0) + extra;
  context.letterSpacing = '0px';
  const x = W - 34 - width;
  box(context, x, 24, width, 42, 21);
  context.fillStyle = 'rgba(20, 20, 26, 0.92)';
  context.fill();
  context.strokeStyle = accent ? alpha(accent, 0.45) : 'rgba(255,255,255,0.16)';
  context.lineWidth = 1.4;
  context.stroke();
  if (accent) {
    glow(context, x + 20, 45, 10, accent, 0.65);
    context.beginPath();
    context.arc(x + 20, 45, 4, 0, Math.PI * 2);
    context.fillStyle = accent;
    context.fill();
  }
  write(context, label, x + (accent ? 35 : 17), 46, mono(12, 600), INK.white, 'left', 1.5);
  return x;
}

/** Fundo e cabeçalho comuns. */
export function frame(
  context: Ctx,
  section: string,
  right?: string,
  accent: string = INK.lime,
  icon?: Icon,
): void {
  backdrop(context);
  masthead(context, section, right, accent, icon);
}

/** Cabeçalho street-art (sem sidebar): wordmark FutHub com coroa + badge da seção + pílula à direita. */
export function masthead(
  context: Ctx,
  section: string,
  right?: string,
  accent: string = INK.lime,
  icon?: Icon,
): void {
  // Wordmark FutHub estilizado como na referência (Fut branco + HUB verde-lima + coroa no topo)
  context.save();
  context.translate(36, 46);
  context.rotate(-0.045);
  const fut = write(context, 'Fut', 0, 0, brush(34), INK.white, 'left');
  const hub = write(context, 'HUB', fut - 2, 0, brush(34), INK.lime, 'left');
  crown(context, fut + hub - 1, -21, 17, INK.lime, 0.18);
  // Traço de marcação abaixo do HUB
  context.strokeStyle = INK.lime;
  context.lineWidth = 3;
  context.lineCap = 'round';
  context.beginPath();
  context.moveTo(fut + 2, 16);
  context.quadraticCurveTo(fut + hub * 0.5, 13, fut + hub - 2, 16);
  context.stroke();
  context.restore();

  // Pílula de seção ao lado do logo
  const tagX = 188;
  const labelText = section.toUpperCase();
  context.font = mono(12, 600);
  context.letterSpacing = '2px';
  const textW = context.measureText(labelText).width;
  context.letterSpacing = '0px';
  const tagW = textW + (icon ? 48 : 28);
  box(context, tagX, 28, tagW, 34, 17);
  context.fillStyle = 'rgba(22, 22, 28, 0.9)';
  context.fill();
  context.strokeStyle = alpha(accent, 0.4);
  context.lineWidth = 1.2;
  context.stroke();

  let cursor = tagX + 14;
  if (icon) {
    icon(context, cursor + 7, 45, accent);
    cursor += 24;
  }
  write(context, labelText, cursor, 46, mono(12, 600), INK.stage, 'left', 2);

  if (right) pill(context, right.toUpperCase(), 0, accent);
}

/** Título street-art em brush preto sobre faixa verde-lima com gotas + subtítulo abaixo; devolve o y livre seguinte. */
export function heading(context: Ctx, title: string, subtitle?: string, y = 120): number {
  const upper = title.toUpperCase();
  let size = 48;
  context.font = brush(size);
  while (size > 26 && context.measureText(upper).width > 680) {
    size -= 2;
    context.font = brush(size);
  }
  const textWidth = context.measureText(upper).width;
  const swipeW = Math.min(720, Math.max(240, textWidth + 52));
  const swipeH = 52;
  const swipeY = y - 38;

  // Coroa rabiscada em giz branco sobre a ponta direita do banner (como na referência!)
  crown(context, 42 + swipeW - 36, swipeY - 11, 26, 'rgba(255,255,255,0.84)', -0.14);

  // Faixa de tinta lima neon + texto brush preto
  paintSwipe(context, 40, swipeY, swipeW, swipeH, INK.lime, true);
  context.save();
  context.translate(64, swipeY + swipeH * 0.52);
  context.rotate(-0.022);
  write(context, upper, 0, 0, brush(size), INK.canvas, 'left');
  context.restore();

  if (subtitle) {
    const subY = y + 36;
    const subText = crop(context, subtitle.toUpperCase(), 760, brush(17));
    const subW = write(context, subText, 64, subY, brush(17), INK.body, 'left');
    chalkUnderline(context, 62, subY + 12, Math.min(subW, 420), 'rgba(255,255,255,0.22)');
  }

  return y + 58;
}

/** Rótulo mono espaçado acima de um título, como `JOGADOR` no início. */
export function eyebrow(
  context: Ctx,
  value: string,
  x: number,
  y: number,
  color: string = INK.lime,
  align: Align = 'left',
): void {
  write(context, value.toUpperCase(), x, y, mono(13, 600), color, align, 3);
}

/** Círculo translúcido atrás de um ícone. */
export function badge(context: Ctx, x: number, y: number, color: string, r = 21): void {
  context.beginPath();
  context.arc(x, y, r, 0, Math.PI * 2);
  context.fillStyle = alpha(color, 0.14);
  context.fill();
  context.strokeStyle = alpha(color, 0.42);
  context.lineWidth = 1.4;
  context.stroke();
}

/** Botão/badge estilo pill street-art (lima sólido com texto preto ou escuro com borda branca). */
export function chip(
  context: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  primary = false,
  icon?: Icon,
): void {
  box(context, x, y, w, h, 12);
  if (primary) {
    context.fillStyle = INK.lime;
    context.fill();
  } else {
    context.fillStyle = 'rgba(20, 20, 26, 0.92)';
    context.fill();
    context.strokeStyle = 'rgba(255,255,255,0.3)';
    context.lineWidth = 1.5;
    context.stroke();
  }
  const fg = primary ? INK.canvas : INK.white;
  const cy = y + h / 2;
  if (icon) {
    context.font = ui(15, 700);
    const tw = context.measureText(label.toUpperCase()).width;
    const startX = x + (w - (tw + 28)) / 2;
    icon(context, startX + 8, cy, fg);
    write(context, label.toUpperCase(), startX + 28, cy + 1, ui(15, 700), fg, 'left', 0.8);
  } else {
    write(context, label.toUpperCase(), x + w / 2, cy + 1, ui(15, 700), fg, 'center', 0.8);
  }
}

/** Bloco de estatística: ícone e rótulo, valor grande e uma linha de apoio. */
export function stat(
  context: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  value: string,
  caption?: string,
  color: string = INK.white,
  icon?: Icon,
): void {
  raised(context, x, y, w, h, color === INK.white ? undefined : color);
  let labelX = x + 22;
  if (icon) {
    const tone = color === INK.white ? INK.lime : color;
    badge(context, x + 36, y + 34, tone, 18);
    icon(context, x + 36, y + 34, tone);
    labelX = x + 64;
  }
  write(context, label.toUpperCase(), labelX, y + 35, mono(12, 600), INK.body, 'left', 2);
  fit(
    context,
    value,
    x + 22,
    y + h / 2 + (caption ? 10 : 18),
    w - 44,
    Math.min(64, h * 0.42),
    color,
  );
  if (caption)
    write(context, crop(context, caption, w - 44, ui(15)), x + 22, y + h - 24, ui(15), INK.body);
}

export function canvas(): { canvas: Canvas; context: Ctx } {
  const created = createCanvas(W, H);
  return { canvas: created, context: created.getContext('2d') };
}

export function png(target: Canvas): Buffer {
  return target.toBuffer('image/png');
}
