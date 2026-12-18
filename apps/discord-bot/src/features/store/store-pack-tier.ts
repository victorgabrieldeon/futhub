export type PackTier = Readonly<{
  label: string;
  /** Pack body color, same role as the Pack Studio `color`. */
  color: string;
  /** Foil/rim color, same role as the Pack Studio `accentColor`. */
  accent: string;
  /** Light reflected by the finish, same palette as the Pack Studio effects. */
  effect: string;
}>;

const foil = '#fff4c2';
const holographic = '#ff91d8';
const chrome = '#dbe7ff';

export function packTier(price: number): PackTier {
  // ponytail: Rarity stays presentation-only until PackCatalogItem exposes an explicit tier.
  if (price >= 400)
    return { label: 'MÍTICO', color: '#8b1d3d', accent: '#ff5ea8', effect: holographic };
  if (price >= 200) return { label: 'LENDÁRIO', color: '#3e3110', accent: '#ffd02f', effect: foil };
  if (price >= 100)
    return { label: 'ÉPICO', color: '#5b21b6', accent: '#c084fc', effect: holographic };
  if (price >= 50) return { label: 'RARO', color: '#1236ce', accent: '#38bdf8', effect: chrome };
  return { label: 'COMUM', color: '#1e2f0a', accent: '#a8f500', effect: foil };
}
